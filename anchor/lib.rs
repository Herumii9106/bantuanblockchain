use anchor_lang::prelude::*;

declare_id!("HAzzcKkVaGsT2eccvDd4MhBpAPKcTVVjs1b3sg1E9SWk"); // diganti otomatis saat build di Solana Playground

// Status penyaluran
const DIAJUKAN: u8 = 1;
const DISETUJUI: u8 = 2;
const DICAIRKAN: u8 = 3;
const DITERIMA: u8 = 4;
const DIBATALKAN: u8 = 5;

#[program]
pub mod bantuan_trace {
    use super::*;

    // Dipanggil sekali: wallet pemanggil menjadi Admin.
    pub fn init_config(ctx: Context<InitConfig>) -> Result<()> {
        ctx.accounts.config.admin = ctx.accounts.admin.key();
        Ok(())
    }

    // Admin mendaftarkan wallet penyalur (membuat akun PDA ["penyalur", wallet]).
    pub fn tambah_penyalur(_ctx: Context<TambahPenyalur>, _penyalur_key: Pubkey) -> Result<()> {
        Ok(())
    }

    // Admin menghapus wallet penyalur (menutup akun PDA).
    pub fn hapus_penyalur(_ctx: Context<HapusPenyalur>, _penyalur_key: Pubkey) -> Result<()> {
        Ok(())
    }

    // Penyalur mencatat pengajuan bantuan. `kode` = SHA-256(kode anonim, mis. "BT-001"),
    // `data_hash` = SHA-256(data catatan + dokumen + salt). Tidak ada data pribadi on-chain.
    pub fn ajukan(
        ctx: Context<Ajukan>,
        kode: [u8; 32],
        data_hash: [u8; 32],
        penerima: Pubkey,
    ) -> Result<()> {
        let now = Clock::get()?.unix_timestamp;
        let pelaku = ctx.accounts.penyalur.key();
        let b = &mut ctx.accounts.bantuan;
        b.penerima = penerima;
        b.penyalur = pelaku;
        b.data_hash = data_hash;
        b.status = DIAJUKAN;
        b.dibuat = now;
        b.diperbarui = now;
        emit!(StatusBerubah { kode, status: DIAJUKAN, pelaku, waktu: now });
        Ok(())
    }

    pub fn setujui(ctx: Context<UbahStatus>, kode: [u8; 32]) -> Result<()> {
        let pelaku = ctx.accounts.penyalur.key();
        pindah_status(&mut ctx.accounts.bantuan, kode, DIAJUKAN, DISETUJUI, pelaku)
    }

    pub fn cairkan(ctx: Context<UbahStatus>, kode: [u8; 32]) -> Result<()> {
        let pelaku = ctx.accounts.penyalur.key();
        pindah_status(&mut ctx.accounts.bantuan, kode, DISETUJUI, DICAIRKAN, pelaku)
    }

    // Boleh dibatalkan selama belum diterima.
    pub fn batalkan(ctx: Context<UbahStatus>, kode: [u8; 32]) -> Result<()> {
        let pelaku = ctx.accounts.penyalur.key();
        let b = &mut ctx.accounts.bantuan;
        require!(
            b.status >= DIAJUKAN && b.status <= DICAIRKAN,
            BantuanError::StatusTidakSesuai
        );
        let now = Clock::get()?.unix_timestamp;
        b.status = DIBATALKAN;
        b.diperbarui = now;
        emit!(StatusBerubah { kode, status: DIBATALKAN, pelaku, waktu: now });
        Ok(())
    }

    // Penerima menandatangani konfirmasi terima dengan wallet-nya sendiri.
    pub fn konfirmasi_terima(ctx: Context<KonfirmasiTerima>, kode: [u8; 32]) -> Result<()> {
        let pelaku = ctx.accounts.penerima.key();
        pindah_status(&mut ctx.accounts.bantuan, kode, DICAIRKAN, DITERIMA, pelaku)
    }
}

fn pindah_status(
    b: &mut Bantuan,
    kode: [u8; 32],
    dari: u8,
    ke: u8,
    pelaku: Pubkey,
) -> Result<()> {
    require!(b.status == dari, BantuanError::StatusTidakSesuai);
    let now = Clock::get()?.unix_timestamp;
    b.status = ke;
    b.diperbarui = now;
    emit!(StatusBerubah { kode, status: ke, pelaku, waktu: now });
    Ok(())
}

#[account]
pub struct Config {
    pub admin: Pubkey,
}

#[account]
pub struct PenyalurTerdaftar {}

#[account]
pub struct Bantuan {
    pub penerima: Pubkey,
    pub penyalur: Pubkey,
    pub data_hash: [u8; 32],
    pub status: u8,
    pub dibuat: i64,
    pub diperbarui: i64,
}

#[derive(Accounts)]
pub struct InitConfig<'info> {
    #[account(init, payer = admin, space = 8 + 32, seeds = [b"config"], bump)]
    pub config: Account<'info, Config>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(penyalur_key: Pubkey)]
pub struct TambahPenyalur<'info> {
    #[account(seeds = [b"config"], bump, has_one = admin)]
    pub config: Account<'info, Config>,
    #[account(init, payer = admin, space = 8, seeds = [b"penyalur", penyalur_key.as_ref()], bump)]
    pub penyalur_akun: Account<'info, PenyalurTerdaftar>,
    #[account(mut)]
    pub admin: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(penyalur_key: Pubkey)]
pub struct HapusPenyalur<'info> {
    #[account(seeds = [b"config"], bump, has_one = admin)]
    pub config: Account<'info, Config>,
    #[account(mut, close = admin, seeds = [b"penyalur", penyalur_key.as_ref()], bump)]
    pub penyalur_akun: Account<'info, PenyalurTerdaftar>,
    #[account(mut)]
    pub admin: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(kode: [u8; 32])]
pub struct Ajukan<'info> {
    #[account(
        init,
        payer = penyalur,
        space = 8 + 32 + 32 + 32 + 1 + 8 + 8,
        seeds = [b"bantuan", kode.as_ref()],
        bump
    )]
    pub bantuan: Account<'info, Bantuan>,
    // hanya ada jika wallet ini terdaftar sebagai penyalur
    #[account(seeds = [b"penyalur", penyalur.key().as_ref()], bump)]
    pub penyalur_akun: Account<'info, PenyalurTerdaftar>,
    #[account(mut)]
    pub penyalur: Signer<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(kode: [u8; 32])]
pub struct UbahStatus<'info> {
    #[account(
        mut,
        seeds = [b"bantuan", kode.as_ref()],
        bump,
        constraint = bantuan.penyalur == penyalur.key() @ BantuanError::BukanPenyalurCatatan
    )]
    pub bantuan: Account<'info, Bantuan>,
    #[account(seeds = [b"penyalur", penyalur.key().as_ref()], bump)]
    pub penyalur_akun: Account<'info, PenyalurTerdaftar>,
    pub penyalur: Signer<'info>,
}

#[derive(Accounts)]
#[instruction(kode: [u8; 32])]
pub struct KonfirmasiTerima<'info> {
    #[account(
        mut,
        seeds = [b"bantuan", kode.as_ref()],
        bump,
        constraint = bantuan.penerima == penerima.key() @ BantuanError::BukanPenerima
    )]
    pub bantuan: Account<'info, Bantuan>,
    pub penerima: Signer<'info>,
}

#[event]
pub struct StatusBerubah {
    pub kode: [u8; 32],
    pub status: u8,
    pub pelaku: Pubkey,
    pub waktu: i64,
}

#[error_code]
pub enum BantuanError {
    #[msg("Status penyaluran tidak sesuai")]
    StatusTidakSesuai,
    #[msg("Wallet bukan penerima catatan ini")]
    BukanPenerima,
    #[msg("Wallet bukan penyalur yang membuat catatan ini")]
    BukanPenyalurCatatan,
}
