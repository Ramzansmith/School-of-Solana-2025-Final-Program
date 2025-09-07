use anchor_lang::prelude::*;

declare_id!("CwH6JjjmZBBAx87hpF9GFpzXMVQVNQ2EQmykDswmE2QD");

#[program]
pub mod gofundme_new {
    use super::*;

    /// Creates a new GoFundMe campaign
    /// Each wallet can only create one campaign
    pub fn create_campaign(
        ctx: Context<CreateCampaign>,
        name: String,
        description: String,
        target_amount: u64,
    ) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        let creator = &ctx.accounts.creator;

        // Validate inputs
        require!(name.len() <= 50, ErrorCode::NameTooLong);
        require!(description.len() <= 400, ErrorCode::DescriptionTooLong);
        require!(target_amount > 0, ErrorCode::InvalidTargetAmount);

        // Initialize campaign
        campaign.creator = creator.key();
        campaign.name = name;
        campaign.description = description;
        campaign.target_amount = target_amount;
        campaign.raised_amount = 0;
        campaign.created_at = Clock::get()?.unix_timestamp;
        campaign.is_completed = false;
        campaign.bump = ctx.bumps.campaign;

        // Emit event
        emit!(CampaignCreated {
            campaign: campaign.key(),
            creator: creator.key(),
            name: campaign.name.clone(),
            target_amount,
            timestamp: campaign.created_at,
        });

        Ok(())
    }

    /// Donates SOL to a campaign
    /// Returns excess SOL if donation exceeds remaining target
    pub fn donate(ctx: Context<Donate>, amount: u64) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        let donor = &ctx.accounts.donor;

        require!(amount > 0, ErrorCode::InvalidDonationAmount);
        require!(!campaign.is_completed, ErrorCode::CampaignCompleted);

        let new_raised = campaign.raised_amount
            .checked_add(amount)
            .ok_or(ErrorCode::Overflow)?;

        let excess = if new_raised > campaign.target_amount {
            new_raised - campaign.target_amount
        } else {
            0
        };

        let donation_amount = amount - excess;
        let is_completed = donation_amount + campaign.raised_amount >= campaign.target_amount;

        // Update campaign state
        campaign.raised_amount = campaign.raised_amount + donation_amount;
        campaign.is_completed = is_completed;

        // Transfer SOL to campaign account
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: donor.to_account_info(),
                to: campaign.to_account_info(),
            },
        );
        anchor_lang::system_program::transfer(cpi_context, donation_amount)?;

        // Return excess SOL if any
        if excess > 0 {
            let return_cpi_context = CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: campaign.to_account_info(),
                    to: donor.to_account_info(),
                },
            );
            anchor_lang::system_program::transfer(return_cpi_context, excess)?;
        }

        // Emit event
        emit!(DonationReceived {
            campaign: campaign.key(),
            donor: donor.key(),
            amount: donation_amount,
            excess,
            is_completed,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    /// Withdraws funds from a completed campaign
    /// Only the creator can withdraw
    pub fn withdraw(ctx: Context<Withdraw>) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        let creator = &ctx.accounts.creator;

        require!(campaign.is_completed, ErrorCode::CampaignNotCompleted);
        require!(campaign.creator == creator.key(), ErrorCode::Unauthorized);

        let campaign_balance = campaign.to_account_info().lamports();
        require!(campaign_balance > 0, ErrorCode::NoFundsToWithdraw);

        // Transfer all funds to creator
        let campaign_info = campaign.to_account_info();
        let creator_info = creator.to_account_info();
        let system_program = ctx.accounts.system_program.to_account_info();

        let transfer_instruction = anchor_lang::system_program::Transfer {
            from: campaign_info.clone(),
            to: creator_info.clone(),
        };

        let cpi_context = CpiContext::new(system_program, transfer_instruction);
        anchor_lang::system_program::transfer(cpi_context, campaign_balance)?;

        // Emit event
        emit!(FundsWithdrawn {
            campaign: campaign.key(),
            creator: creator.key(),
            amount: campaign_balance,
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }

    /// Updates campaign details (only creator can update)
    pub fn update_campaign(
        ctx: Context<UpdateCampaign>,
        name: String,
        description: String,
    ) -> Result<()> {
        let campaign = &mut ctx.accounts.campaign;
        let creator = &ctx.accounts.creator;

        require!(campaign.creator == creator.key(), ErrorCode::Unauthorized);
        require!(!campaign.is_completed, ErrorCode::CampaignCompleted);
        require!(name.len() <= 50, ErrorCode::NameTooLong);
        require!(description.len() <= 400, ErrorCode::DescriptionTooLong);

        campaign.name = name;
        campaign.description = description;

        // Emit event
        emit!(CampaignUpdated {
            campaign: campaign.key(),
            creator: creator.key(),
            timestamp: Clock::get()?.unix_timestamp,
        });

        Ok(())
    }
}

#[derive(Accounts)]
#[instruction(name: String, description: String, target_amount: u64)]
pub struct CreateCampaign<'info> {
    #[account(
        init,
        payer = creator,
        space = 8 + 32 + 4 + 50 + 4 + 400 + 8 + 8 + 8 + 1 + 1,
        seeds = [b"campaign", creator.key().as_ref()],
        bump
    )]
    pub campaign: Account<'info, Campaign>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Donate<'info> {
    #[account(mut)]
    pub campaign: Account<'info, Campaign>,
    #[account(mut)]
    pub donor: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub campaign: Account<'info, Campaign>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateCampaign<'info> {
    #[account(mut)]
    pub campaign: Account<'info, Campaign>,
    pub creator: Signer<'info>,
}

#[account]
pub struct Campaign {
    pub creator: Pubkey,
    pub name: String,
    pub description: String,
    pub target_amount: u64,
    pub raised_amount: u64,
    pub created_at: i64,
    pub is_completed: bool,
    pub bump: u8,
}

#[event]
pub struct CampaignCreated {
    pub campaign: Pubkey,
    pub creator: Pubkey,
    pub name: String,
    pub target_amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct DonationReceived {
    pub campaign: Pubkey,
    pub donor: Pubkey,
    pub amount: u64,
    pub excess: u64,
    pub is_completed: bool,
    pub timestamp: i64,
}

#[event]
pub struct FundsWithdrawn {
    pub campaign: Pubkey,
    pub creator: Pubkey,
    pub amount: u64,
    pub timestamp: i64,
}

#[event]
pub struct CampaignUpdated {
    pub campaign: Pubkey,
    pub creator: Pubkey,
    pub timestamp: i64,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Campaign name is too long. Maximum 50 characters allowed.")]
    NameTooLong,
    #[msg("Campaign description is too long. Maximum 400 characters allowed.")]
    DescriptionTooLong,
    #[msg("Invalid target amount. Must be greater than 0.")]
    InvalidTargetAmount,
    #[msg("Invalid donation amount. Must be greater than 0.")]
    InvalidDonationAmount,
    #[msg("Campaign is already completed.")]
    CampaignCompleted,
    #[msg("Campaign is not completed yet.")]
    CampaignNotCompleted,
    #[msg("Unauthorized access.")]
    Unauthorized,
    #[msg("No funds available to withdraw.")]
    NoFundsToWithdraw,
    #[msg("Arithmetic overflow.")]
    Overflow,
}