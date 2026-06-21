# Leonardo Account Loader Chrome Extension

Ekstensi ini hanya untuk membuka akun Leonardo dari JSON akun yang sudah jadi.

Tidak ada fitur capture token, refresh bearer, atau kirim ke VPS.

## Cara Pakai

1. Buka Chrome lalu masuk ke `chrome://extensions/`.
2. Aktifkan `Developer mode`.
3. Klik `Load unpacked`.
4. Pilih folder `chrome_extension_leonardo_loader`.
5. Klik icon ekstensi `Leonardo Account Loader`.
6. Klik `Import JSON Akun`.
7. Pilih file JSON dari folder `auth_accounts`.
8. Klik `Buka` pada akun yang mau dipakai.

Ekstensi akan membersihkan cookies Leonardo lama di browser itu, memasang cookies/storage dari akun terpilih, lalu membuka:

`https://app.leonardo.ai/`

## File Yang Didukung

- Satu file akun dari `auth_accounts/email@mozmail.com.json`
- File registry `leonardo_accounts.json`
- Array JSON berisi banyak akun

## Catatan

Jika halaman Leonardo masih belum login, coba klik `Buka` lagi pada akun yang sama. Beberapa session bisa kedaluwarsa jika cookies akun sudah tidak valid.
