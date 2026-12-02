const express = require("express");
const cors = require("cors");
const pool = require("./db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
require("dotenv").config();

const app = express();

app.use(cors({
  origin: "http://localhost:5173"
}));

app.use(express.json());
// ======================================
// LOGIN ADMINISTRATOR
// ======================================

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        status: "error",
        message: "Username dan password wajib diisi"
      });
    }

    const result = await pool.query(
      "SELECT * FROM public.admin_users WHERE username = $1",
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        status: "error",
        message: "Username atau password salah"
      });
    }

    const admin = result.rows[0];

    const passwordValid = await bcrypt.compare(
      password,
      admin.password_hash
    );

    if (!passwordValid) {
      return res.status(401).json({
        status: "error",
        message: "Username atau password salah"
      });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        username: admin.username,
        role: admin.role
      },
      process.env.JWT_SECRET,
      { expiresIn: "8h" }
    );

    res.json({
      status: "success",
      message: "Login berhasil",
      token,
      admin: {
        username: admin.username,
        display_name: admin.display_name,
        role: admin.role
      }
    });

  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server"
    });
  }
});


app.get("/api/tables", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
      ORDER BY table_name
    `);

    res.json(result.rows);
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil daftar tabel"
    });
  }
});


const allowedTables = [
  "mastertrip_ads",
  "mastertrip_ds",
  "mastertrip_mini",
  "relay_ols",
  "relay_ufr_island",
  "relay_ufr_tahapan"
];

// API untuk mengambil isi tabel
app.get("/api/data/:table", async (req, res) => {
  try {
    const table = req.params.table;

    // Memastikan tabel termasuk daftar yang diizinkan
    if (!allowedTables.includes(table)) {
      return res.status(400).json({
        status: "error",
        message: "Nama tabel tidak diizinkan"
      });
    }

    const result = await pool.query(
      `SELECT * FROM public."${table}"`
    );

    res.json({
      status: "success",
      table: table,
      total: result.rowCount,
      data: result.rows
    });

  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      message: "Gagal mengambil data tabel"
    });
  }
});

// Tes koneksi PostgreSQL
app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      status: "success",
      message: "Berhasil terhubung ke PostgreSQL",
      waktu: result.rows[0].now
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: "Gagal terhubung ke PostgreSQL"
    });
  }
});


// Mengambil dan menyatukan data dari seluruh tabel peralatan
app.get("/api/equipment", async (req, res) => {
  try {
    const tables = [
      { table: "mastertrip_mini", category: "Mastertrip Mini" },
      { table: "mastertrip_ds", category: "Mastertrip DS" },
      { table: "mastertrip_ads", category: "Mastertrip ADS" },
      { table: "relay_ufr_island", category: "Relay UFR Island" },
      { table: "relay_ufr_tahapan", category: "Relay UFR Tahapan" },
      { table: "relay_ols", category: "Relay OLS" },
    ];

    const allData = [];

    for (const item of tables) {
      const result = await pool.query(
        `SELECT * FROM public."${item.table}"`
      );

      for (const row of result.rows) {
        const get = (...keys) => {
          for (const key of keys) {
            if (row[key] !== undefined) return row[key];
          }
          return null;
        };

        allData.push({
          id: `${item.table}-${get("no", "NO")}`,
          category: item.category,
          no: get("no", "NO"),
          gi: get("gi", "GI"),
          equipment: get(
            "mastertrip",
            "sel_489",
            "UFR",
            "OLS/UFR/ISLAND"
          ),
          brand: get("merek", "MEREK"),
          type: get("type", "TYPE"),
          serial: get("no_sery", "NO SERY"),
          setting: get("setting", "SETTING"),
          targetTrafo: get("target", "Target", "Target Trafo"),
          terpasang: get("terpasang", "Terpasang"),
          scanning: get("scaning", "Scaning"),
          rekom: get("rekom", "Rekom"),
          ip: get("ip", "IP"),
          gps: get("gps", "GPS"),
          dnp3_04: get("dnp3_0_4", "dnp3(0.4)", "DNP3(0.4)"),
          dnp3_18: get("dnp3_18", "dnp3(.18)", "DNP3(.18)"),
          heartbeat: get("heartbrid", "HeartBeat", "Heartbeat"),
          wd: get("wd", "WD"),
          keterangan: get("keterangan", "KETERANGAN"),
          equipmentStatus: null,
          scanDate: null,
        });
      }
    }

    res.json({
      status: "success",
      total: allData.length,
      data: allData,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil seluruh data peralatan",
    });
  }
});

app.listen(5000, () => {
  console.log("Backend berjalan di http://localhost:5000");
});
