use anchor_lang::prelude::*;

declare_id!("13zYYesHeHABP7yv48i3L5V3aiEnuNU3csDE3YHQe81J");

#[program]
pub mod gofundme_program {
    use super::*;

    pub fn create_go_fund_me(
        ctx: Context<CreateGoFundMe>,
        name: String,
        description: String,
        target_amount: u64,
    ) -> Result<()> {
        require!(name.len() <= 50, ErrorCode::NameTooLong);
        require!(description.len() <= 400, ErrorCode::DescriptionTooLong);
        require!(target_amount > 0, ErrorCode::InvalidTargetAmount);

        let go_fund_me = &mut ctx.accounts.go_fund_me;
        go_fund_me.creator = ctx.accounts.creator.key();
        go_fund_me.name = name;
        go_fund_me.description = description;
        go_fund_me.target_amount = target_amount;
        go_fund_me.raised_amount = 0;
        go_fund_me.created_at = Clock::get()?.unix_timestamp;
        go_fund_me.is_completed = false;
        go_fund_me.bump = ctx.bumps.go_fund_me;

        Ok(())
    }

    pub fn donate(ctx: Context<Donate>, amount: u64) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidDonationAmount);
        
        let go_fund_me = &mut ctx.accounts.go_fund_me;
        require!(!go_fund_me.is_completed, ErrorCode::CampaignCompleted);

        let new_raised = go_fund_me.raised_amount + amount;
        if new_raised > go_fund_me.target_amount {
            let excess = new_raised - go_fund_me.target_amount;
            go_fund_me.raised_amount = go_fund_me.target_amount;
            go_fund_me.is_completed = true;
            
            // Transfer only the needed amount to vault
            let needed_amount = amount - excess;
            let cpi_context = CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.donor.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                },
            );
            anchor_lang::system_program::transfer(cpi_context, needed_amount)?;
        } else {
            go_fund_me.raised_amount = new_raised;
            if go_fund_me.raised_amount == go_fund_me.target_amount {
                go_fund_me.is_completed = true;
            }
            
            // Transfer full amount to vault
            let cpi_context = CpiContext::new(
                ctx.accounts.system_program.to_account_info(),
                anchor_lang::system_program::Transfer {
                    from: ctx.accounts.donor.to_account_info(),
                    to: ctx.accounts.vault.to_account_info(),
                },
            );
            anchor_lang::system_program::transfer(cpi_context, amount)?;
        }

        Ok(())
    }

    pub fn withdraw(ctx: Context<Withdraw>) -> Result<()> {
        let go_fund_me = &mut ctx.accounts.go_fund_me;
        require!(go_fund_me.is_completed, ErrorCode::CampaignNotCompleted);
        require!(go_fund_me.raised_amount > 0, ErrorCode::NoFundsToWithdraw);

        let amount = go_fund_me.raised_amount;
        go_fund_me.raised_amount = 0;

        // Transfer SOL from vault to creator
        let cpi_context = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            anchor_lang::system_program::Transfer {
                from: ctx.accounts.vault.to_account_info(),
                to: ctx.accounts.creator.to_account_info(),
            },
        );
        anchor_lang::system_program::transfer(cpi_context, amount)?;

        Ok(())
    }

    pub fn update_go_fund_me(
        ctx: Context<UpdateGoFundMe>,
        name: String,
        description: String,
    ) -> Result<()> {
        require!(name.len() <= 50, ErrorCode::NameTooLong);
        require!(description.len() <= 400, ErrorCode::DescriptionTooLong);
        
        let go_fund_me = &mut ctx.accounts.go_fund_me;
        require!(!go_fund_me.is_completed, ErrorCode::CampaignCompleted);

        go_fund_me.name = name;
        go_fund_me.description = description;

        Ok(())
    }
}

#[derive(Accounts)]
pub struct CreateGoFundMe<'info> {
    #[account(
        init,
        payer = creator,
        space = 8 + 32 + 4 + 50 + 4 + 400 + 8 + 8 + 8 + 1 + 1,
        seeds = [b"go_fund_me", creator.key().as_ref()],
        bump
    )]
    pub go_fund_me: Account<'info, GoFundMe>,
    #[account(
        init,
        payer = creator,
        space = 8 + 32,
        seeds = [b"vault", creator.key().as_ref()],
        bump
    )]
    pub vault: SystemAccount<'info>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Donate<'info> {
    #[account(mut)]
    pub go_fund_me: Account<'info, GoFundMe>,
    #[account(mut)]
    pub vault: SystemAccount<'info>,
    #[account(mut)]
    pub donor: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct Withdraw<'info> {
    #[account(mut)]
    pub go_fund_me: Account<'info, GoFundMe>,
    #[account(mut)]
    pub vault: SystemAccount<'info>,
    #[account(mut)]
    pub creator: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct UpdateGoFundMe<'info> {
    #[account(mut, has_one = creator)]
    pub go_fund_me: Account<'info, GoFundMe>,
    pub creator: Signer<'info>,
}

#[account]
pub struct GoFundMe {
    pub creator: Pubkey,
    pub name: String,
    pub description: String,
    pub target_amount: u64,
    pub raised_amount: u64,
    pub created_at: i64,
    pub is_completed: bool,
    pub bump: u8,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Name is too long. Maximum 50 characters allowed.")]
    NameTooLong,
    #[msg("Description is too long. Maximum 400 characters allowed.")]
    DescriptionTooLong,
    #[msg("Invalid target amount. Must be greater than 0.")]
    InvalidTargetAmount,
    #[msg("Invalid donation amount. Must be greater than 0.")]
    InvalidDonationAmount,
    #[msg("Campaign is already completed.")]
    CampaignCompleted,
    #[msg("Campaign is not completed yet.")]
    CampaignNotCompleted,
    #[msg("No funds available to withdraw.")]
    NoFundsToWithdraw,
}