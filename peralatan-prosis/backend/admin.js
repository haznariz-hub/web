
const readline = require("readline");
const bcrypt = require("bcryptjs");
const pool = require("./db");

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout
});

async function buatAdmin() {
  try {
    rl.question("Masukkan username Administrator: ", async (username) => {
      rl.question("Masukkan nama Administrator: ", async (displayName) => {
        rl.question("Masukkan password Administrator: ", async (password) => {
          try {
            if (!username.trim() || !displayName.trim() || !password) {
              console.log("Semua data wajib diisi.");
              return;
            }

            const passwordHash = await bcrypt.hash(password, 12);

            await pool.query(
              `INSERT INTO public.admin_users
               (username, password_hash, display_name, role)
               VALUES ($1, $2, $3, $4)`,
              [username.trim(), passwordHash, displayName.trim(), "Administrator"]
            );

            console.log("\nAkun Administrator berhasil dibuat!");
          } catch (error) {
            console.error("\nGagal membuat akun:", error.message);
          } finally {
            rl.close();
            await pool.end();
          }
        });
      });
    });
  } catch (error) {
    console.error(error);
    rl.close();
    await pool.end();
  }
}

buatAdmin();
