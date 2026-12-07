const bcrypt = require("bcryptjs");
const pool = require("./db");

async function jalankan() {
  try {
    const akun = [
      { username: "petugas", nama: "Petugas", password: "petugas", role: "petugas" },
      { username: "asmen", nama: "Asisten Manager", password: "asmen", role: "asmen" },
    ];

    for (const a of akun) {
      const hash = await bcrypt.hash(a.password, 12);

      // Coba perbarui dulu
      const update = await pool.query(
        `UPDATE public.admin_users
         SET password_hash = $1, display_name = $2, role = $3
         WHERE username = $4`,
        [hash, a.nama, a.role, a.username]
      );

      // Kalau belum ada, buat baru
      if (update.rowCount === 0) {
        await pool.query(
          `INSERT INTO public.admin_users
           (username, password_hash, display_name, role)
           VALUES ($1, $2, $3, $4)`,
          [a.username, hash, a.nama, a.role]
        );
        console.log(a.username, "dibuat baru");
      } else {
        console.log(a.username, "password diperbarui");
      }
    }
  } catch (error) {
    console.error("Gagal:", error.message);
  } finally {
    await pool.end();
  }
}

jalankan();