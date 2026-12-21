require("dotenv").config();

const express = require("express");
const cors = require("cors");
const pool = require("./db");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
console.log(">>> server.js versi baru terbaca <<<");
const app = express();

app.use(
  cors({
    origin: "http://localhost:5174",
    methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(express.json());

// ======================================
// MIDDLEWARE CEK TOKEN LOGIN
// ======================================

const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ")
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return res.status(401).json({
      status: "error",
      message: "Anda belum login.",
    });
  }

  try {
    req.user = jwt.verify(token, process.env.JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({
      status: "error",
      message: "Sesi login habis, silakan login ulang.",
    });
  }
};
// ======================================
// MIDDLEWARE CEK HAK AKSES ADMIN
// ======================================

const verifyAdmin = (req, res, next) => {
  if (req.user.role !== "admin") {
    return res.status(403).json({
      status: "error",
      message: "Akses hanya untuk Administrator.",
    });
  }

  next();
};
// ======================================
// MANAJEMEN USER - ADMIN
// ======================================

// Mengambil daftar seluruh user
app.get("/api/users", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id, username, display_name, role, created_at
      FROM public.admin_users
      ORDER BY id ASC
    `);

    res.json({
      status: "success",
      data: result.rows,
    });
  } catch (error) {
    console.error("Gagal mengambil data user:", error);

    res.status(500).json({
      status: "error",
      message: "Gagal mengambil daftar pengguna.",
    });
  }
});


// Menambahkan user baru
app.post("/api/users", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { username, password, display_name, role } = req.body;

    // Validasi input
    if (!username || !password || !display_name || !role) {
      return res.status(400).json({
        status: "error",
        message: "Semua data wajib diisi.",
      });
    }

    const allowedRoles = ["admin", "petugas", "asmen"];

    if (!allowedRoles.includes(role)) {
      return res.status(400).json({
        status: "error",
        message: "Role pengguna tidak valid.",
      });
    }

    if (password.length < 5) {
      return res.status(400).json({
        status: "error",
        message: "Password minimal 5 karakter.",
      });
    }

    // Cek username duplikat
    const existingUser = await pool.query(
      "SELECT id FROM public.admin_users WHERE username = $1",
      [username.trim()]
    );

    if (existingUser.rows.length > 0) {
      return res.status(409).json({
        status: "error",
        message: "Username sudah digunakan.",
      });
    }

    // Enkripsi password
    const passwordHash = await bcrypt.hash(password, 10);

    // Simpan user ke database
    const result = await pool.query(
      `INSERT INTO public.admin_users
       (username, password_hash, display_name, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, username, display_name, role, created_at`,
      [
        username.trim(),
        passwordHash,
        display_name.trim(),
        role,
      ]
    );

    res.status(201).json({
      status: "success",
      message: "Pengguna berhasil ditambahkan.",
      data: result.rows[0],
    });

  } catch (error) {
    console.error("Gagal menambahkan user:", error);

    res.status(500).json({
      status: "error",
      message: "Gagal menambahkan pengguna.",
    });
  }
});

// Ubah user (password boleh dikosongkan)
app.put("/api/users/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    const { username, password, display_name, role } = req.body;

    if (!username?.trim() || !display_name?.trim() ||
        !["admin", "petugas", "asmen"].includes(role)) {
      return res.status(400).json({ message: "Data tidak lengkap atau role tidak valid." });
    }
    if (password && password.length < 5) {
      return res.status(400).json({ message: "Password minimal 5 karakter." });
    }
    if (String(req.user.id) === req.params.id && role !== "admin") {
      return res.status(400).json({ message: "Tidak bisa menurunkan role akun sendiri." });
    }

    const sama = await pool.query(
      "SELECT 1 FROM public.admin_users WHERE username = $1 AND id::text <> $2",
      [username.trim(), req.params.id]
    );
    if (sama.rowCount > 0) {
      return res.status(409).json({ message: "Username sudah digunakan." });
    }

    const hash = password ? await bcrypt.hash(password, 10) : null;
    const result = await pool.query(
      `UPDATE public.admin_users
       SET username = $1, display_name = $2, role = $3,
           password_hash = COALESCE($4, password_hash)
       WHERE id = $5
       RETURNING id, username, display_name, role`,
      [username.trim(), display_name.trim(), role, hash, req.params.id]
    );
    if (result.rowCount === 0) {
      return res.status(404).json({ message: "User tidak ditemukan." });
    }
    res.json({ data: result.rows[0] });
  } catch (error) {
    console.error("Gagal mengubah user:", error);
    res.status(500).json({ message: "Gagal mengubah pengguna." });
  }
});

// Hapus user
app.delete("/api/users/:id", verifyToken, verifyAdmin, async (req, res) => {
  try {
    if (String(req.user.id) === req.params.id) {
      return res.status(400).json({ message: "Tidak bisa menghapus akun sendiri." });
    }
    await pool.query("DELETE FROM public.admin_users WHERE id = $1", [req.params.id]);
    res.json({ status: "success" });
  } catch (error) {
    console.error("Gagal menghapus user:", error);
    res.status(500).json({ message: "Gagal menghapus pengguna." });
  }
});

// ======================================
// CEK ROLE & CATAT RIWAYAT
// ======================================

const requireRole = (...allowed) => (req, res, next) => {
  if (!allowed.includes(req.user?.role)) {
    return res.status(403).json({
      status: "error",
      message: "Anda tidak memiliki akses untuk aksi ini.",
    });
  }
  next();
};

// Gagal menulis riwayat tidak membatalkan aksi utama
const writeRiwayat = async (user, aksi, item) => {
  try {
    await pool.query(
      `INSERT INTO public.riwayat
        (aksi, user_id, nama_user, role, category, gi, equipment, serial)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        aksi,
        user.id,
        user.display_name || user.username,
        user.role,
        item.category,
        item.gi,
        item.equipment,
        item.serial,
      ]
    );
  } catch (error) {
    console.error("Gagal menulis riwayat:", error);
  }
};

// ======================================
// LOGIN ADMINISTRATOR
// ======================================

app.post("/api/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        status: "error",
        message: "Username dan password wajib diisi",
      });
    }

    const result = await pool.query(
      "SELECT * FROM public.admin_users WHERE username = $1",
      [username]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        status: "error",
        message: "Username atau password salah",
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
        message: "Username atau password salah",
      });
    }

    const token = jwt.sign(
      {
        id: admin.id,
        display_name: admin.display_name,
        username: admin.username,
        role: admin.role,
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
        role: admin.role,
      },
    });
  } catch (error) {
    console.error("Login error:", error);

    res.status(500).json({
      status: "error",
      message: "Terjadi kesalahan pada server",
    });
  }
});

// ======================================
// RUTE BANTUAN (CEK TABEL & KONEKSI)
// ======================================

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
      message: "Gagal mengambil daftar tabel",
    });
  }
});

const allowedTables = [
  "mastertrip_ads",
  "mastertrip_ds",
  "mastertrip_mini",
  "relay_ols",
  "relay_ufr_island",
  "relay_ufr_tahapan",
];

app.get("/api/data/:table", async (req, res) => {
  try {
    const table = req.params.table;

    if (!allowedTables.includes(table)) {
      return res.status(400).json({
        status: "error",
        message: "Nama tabel tidak diizinkan",
      });
    }

    const result = await pool.query(`SELECT * FROM public."${table}"`);

    res.json({
      status: "success",
      table: table,
      total: result.rowCount,
      data: result.rows,
    });
  } catch (error) {
    console.error(error);

    res.status(500).json({
      status: "error",
      message: "Gagal mengambil data tabel",
    });
  }
});

app.get("/api/test-db", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      status: "success",
      message: "Berhasil terhubung ke PostgreSQL",
      waktu: result.rows[0].now,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      status: "error",
      message: "Gagal terhubung ke PostgreSQL",
    });
  }
});

// ======================================
// PETA KATEGORI -> TABEL -> NAMA KOLOM
// (sesuai struktur tabel di pgAdmin)
// ======================================

// Kolom Mastertrip (huruf kecil)
const mastertripCols = (
  equipment,
  dnp3_04 = "dnp3(0.4)",
  dnp3_18 = "dnp3(.18)"
) => ({
  no: "no",
  gi: "gi",
  equipment,
  brand: "merek",
  type: "type",
  serial: "no_sery",
  setting: "skema",
  target: "target",
  terpasang: "terpasang",
  scanning: "scaning",
  rekom: "rekom",
  ip: "ip",
  gps: "gps",
  dnp3_04,
  dnp3_18,
  heartbeat: "heartbrid",
  wd: "wd",
  status_id: "status_id",
  keterangan_kondisi: "keterangan_kondisi",
});

// Kolom Relay (huruf besar)
const relayCols = (equipment, target, heartbeat) => ({
  no: "NO",
  gi: "GI",
  equipment,
  brand: "MEREK",
  type: "TYPE",
  serial: "NO SERY",
  setting: "SETTING",
  rasio_ct: "Rasio CT",
  target,
  terpasang: "Terpasang",
  scanning: "Scaning",
  rekom: "Rekom",
  ip: "IP",
  gps: "GPS",
  dnp3_04: "DNP3(0.4)",
  dnp3_18: "DNP3(.18)",
  heartbeat,
  wd: "WD",
  keterangan: "KETERANGAN",
  status_id: "status_id",
  keterangan_kondisi: "keterangan_kondisi",
});

const TABLE_CONFIG = [
  {
    category: "Mastertrip Mini",
    table: "mastertrip_mini",
    kind: "mastertrip",
    cols: mastertripCols("fungsi"),
  },
  {
    category: "Mastertrip DS",
    table: "mastertrip_ds",
    kind: "mastertrip",
    cols: mastertripCols("fungsi"),
  },
  {
    category: "Mastertrip ADS",
    table: "mastertrip_ads",
    kind: "mastertrip",
    cols: mastertripCols("fungsi"),
  },
  {
    category: "Relay UFR Island",
    table: "relay_ufr_island",
    kind: "ufr",
    cols: relayCols("OLS/UFR/ISLAND", "Target", "Heartbeat"),
  },
  {
    category: "Relay UFR Tahapan",
    table: "relay_ufr_tahapan",
    kind: "ufr",
    cols: relayCols("OLS/UFR/ISLAND", "Target", "Heartbeat"),
  },
  {
    category: "Relay OLS",
    table: "relay_ols",
    kind: "ufr",
    cols: relayCols("OLS/UFR/ISLAND", "Target", "Heartbeat"),
  },
];

// Field yang disimpan (selain nomor urut)
const FIELDS = [
  "gi",
  "equipment",
  "brand",
  "type",
  "serial",
  "setting",
  "rasio_ct",
  "target",
  "terpasang",
  "scanning",
  "rekom",
  "ip",
  "gps",
  "dnp3_04",
  "dnp3_18",
  "heartbeat",
  "wd",
  "keterangan",
  "status_id",
  "keterangan_kondisi",
];

const getConfigByCategory = (category) =>
  TABLE_CONFIG.find((item) => item.category === category);

const getConfigByTable = (table) =>
  TABLE_CONFIG.find((item) => item.table === table);

// Tabel umum untuk semua kategori baru buatan admin
const GENERAL_CONFIG = {
  category: null,
  table: "peralatan_lain",
  kind: "umum",
  categoryCol: "kategori",
  cols: {
    no: "no",
    gi: "gi",
    equipment: "equipment",
    brand: "brand",
    type: "type",
    serial: "serial",
    setting: "setting",
    rasio_ct: "Rasio CT",
    target: "target",
    terpasang: "terpasang",
    scanning: "scanning",
    rekom: "rekom",
    ip: "ip",
    gps: "gps",
    dnp3_04: "dnp3_04",
    dnp3_18: "dnp3_18",
    heartbeat: "heartbeat",
    wd: "wd",
    keterangan: "keterangan",
    status_id: "status_id",
    keterangan_kondisi: "keterangan_kondisi",
  },
};

// Agar data kategori baru ikut terbaca di daftar peralatan
TABLE_CONFIG.push(GENERAL_CONFIG);

// Cari tabel tujuan: kategori bawaan dulu, lalu kategori buatan admin
// Cari tabel tujuan
const TEMPLATE = { mastertrip: "mastertrip_ds", relay: "relay_ufr_tahapan" };

const dynamicConfig = (row) => ({
  ...getConfigByTable(TEMPLATE[row.jenis] || TEMPLATE.relay),
  category: row.nama_kategori,
  table: row.nama_tabel,
});

const getDynamicConfigs = async () => {
  const result = await pool.query(
    "SELECT nama_kategori, nama_tabel, jenis FROM public.kategori WHERE nama_tabel IS NOT NULL"
  );
  return result.rows.map(dynamicConfig);
};

const findConfigByTable = async (table) =>
  getConfigByTable(table) ||
  (await getDynamicConfigs()).find((c) => c.table === table);

const resolveConfig = async (category) => {
  const fixed = getConfigByCategory(category);
  if (fixed) return fixed;

  const result = await pool.query(
    `SELECT nama_kategori, nama_tabel, jenis FROM public.kategori
     WHERE LOWER(nama_kategori) = LOWER($1)`,
    [String(category || "").trim()]
  );
  const row = result.rows[0];
  if (!row) return null;
  return row.nama_tabel ? dynamicConfig(row) : GENERAL_CONFIG;
};

// id dari frontend berbentuk "nama_tabel-no"
const parseId = (id) => {
  const index = String(id).indexOf("-");
  if (index <= 0) return null;

  return {
    table: id.slice(0, index),
    no: id.slice(index + 1),
  };
};

// Teks kosong disimpan sebagai NULL
const toValue = (value) => {
  if (value === undefined || value === null) return null;
  const text = String(value).trim();
  return text === "" ? null : text;
};

// Mengambil nilai dari form sesuai jenis tabel
const extractValues = (config, body) => {
  let equipment;
  let target;

  if (config.kind === "ols") {
    equipment = body.olsUfrIsland || body.ufr || body.equipment;
    target = body.bay;
  } else if (config.kind === "umum") {
    equipment = body.ufr || body.equipment || body.olsUfrIsland;
    target = body.target || body.targetTrafo || body.bay;
  } else if (config.kind === "ufr") {
    equipment = body.ufr || body.equipment || body.olsUfrIsland;
    target = body.target;
  } else {
    equipment = body.ufr || body.equipment || body.olsUfrIsland;
    target = body.targetTrafo;
  }

  return {
    gi: toValue(body.gi),
    equipment: toValue(equipment),
    brand: toValue(body.brand),
    type: toValue(body.type),
    serial: toValue(body.serial),
    setting: toValue(body.setting),
    rasio_ct: toValue(body.rasio_ct),
    target: toValue(target),
    terpasang: toValue(body.terpasang),
    scanning: toValue(body.scanning),
    rekom: toValue(body.rekom),
    ip: toValue(body.ip),
    gps: toValue(body.gps),
    dnp3_04: toValue(body.dnp3_04),
    dnp3_18: toValue(body.dnp3_18),
    heartbeat: toValue(body.heartbeat),
    wd: toValue(body.wd),
    keterangan: toValue(body.keterangan),
    status_id: toValue(body.status_id),
    keterangan_kondisi: toValue(body.keterangan_kondisi),
  };
};

// Mengubah baris database menjadi bentuk yang dibaca frontend
const mapRow = (config, row) => {
  const col = (field) => row[config.cols[field]] ?? null;
  const no = col("no");
  const equipment = col("equipment");
  const target = col("target");

  return {
    id: `${config.table}-${no}`,
    category: config.categoryCol
      ? row[config.categoryCol]
      : config.category,
    no,
    gi: col("gi"),
    equipment,
    ufr: equipment,
    olsUfrIsland: equipment,
    brand: col("brand"),
    type: col("type"),
    serial: col("serial"),
    setting: col("setting"),
    rasio_ct: col("rasio_ct"),
    target,
    targetTrafo: target,
    bay: config.kind === "ols" ? target : null,
    terpasang: col("terpasang"),
    scanning: col("scanning"),
    rekom: col("rekom"),
    ip: col("ip"),
    gps: col("gps"),
    dnp3_04: col("dnp3_04"),
    dnp3_18: col("dnp3_18"),
    heartbeat: col("heartbeat"),
    wd: col("wd"),
    keterangan: col("keterangan"),
    status_id: row.status_id ?? "",
    status: row.nama_status ?? "",
    keterangan_kondisi: row.keterangan_kondisi ?? "",
    equipmentStatus: null,
    scanDate: null,
     raw: row, // baris asli dari database
  };
};

// Nomor urut berikutnya untuk tabel (tabel tidak punya kolom id)
const getNextNo = async (db, config) => {
  const noCol = config.cols.no;

  const result = await db.query(`
    SELECT COALESCE(
      MAX(
        CASE WHEN "${noCol}"::text ~ '^[0-9]+$'
          THEN ("${noCol}"::text)::bigint
        END
      ), 0
    ) + 1 AS next
    FROM public."${config.table}"
  `);

  return String(result.rows[0].next);
};

const countRows = async (db, config, no) => {
  const result = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM public."${config.table}"
     WHERE "${config.cols.no}"::text = $1`,
    [no]
  );

  return result.rows[0].total;
};

const insertRow = async (db, config, body) => {
  const no = await getNextNo(db, config);
  const values = extractValues(config, body);

  const fields = FIELDS.filter((f) => config.cols[f]);
  const columns = [config.cols.no, ...fields.map((f) => config.cols[f])];
  const params = [no, ...fields.map((f) => values[f])];

  if (config.categoryCol) {
    columns.push(config.categoryCol);
    params.push(toValue(body.category));
  }

  const columnSql = columns.map((c) => `"${c}"`).join(", ");
  const placeholderSql = params.map((_, i) => `$${i + 1}`).join(", ");

  const result = await db.query(
    `INSERT INTO public."${config.table}" (${columnSql})
     VALUES (${placeholderSql})
     RETURNING *`,
    params
  );

  return mapRow(config, result.rows[0]);
};

const updateRow = async (db, config, no, body) => {
  const values = extractValues(config, body);

  const fields = FIELDS.filter((f) => config.cols[f]);
  let setSql = fields.map((f, i) => `"${config.cols[f]}" = $${i + 1}`).join(", ");
  const params = [...fields.map((f) => values[f]), no];

  if (config.categoryCol) {
    params.push(toValue(body.category));
    setSql += `, "${config.categoryCol}" = $${params.length}`;
  }

  const result = await db.query(
    `UPDATE public."${config.table}"
     SET ${setSql}
     WHERE "${config.cols.no}"::text = $${fields.length + 1}
     RETURNING *`,
    params
  );

  return mapRow(config, result.rows[0]);
};

const deleteRow = async (db, config, no) => {
  await db.query(
    `DELETE FROM public."${config.table}"
     WHERE "${config.cols.no}"::text = $1`,
    [no]
  );
};

// ======================================
// AMBIL DAFTAR STATUS PERALATAN
// ======================================

app.get("/api/status", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id_status, nama_status
      FROM public.status_peralatan
      ORDER BY id_status
    `);

    res.json({
      status: "success",
      data: result.rows,
    });
  } catch (error) {
    console.error("Gagal mengambil daftar status:", error);

    res.status(500).json({
      status: "error",
      message: "Gagal mengambil daftar status peralatan",
    });
  }
});

// ======================================
// AMBIL SEMUA DATA PERALATAN
// ======================================

app.get("/api/equipment", async (req, res) => {
  try {
    const allData = [];

    for (const config of [...TABLE_CONFIG, ...(await getDynamicConfigs())]) {
      const noCol = config.cols.no;

      const result = await pool.query(`
      SELECT
        peralatan.*,
        status.nama_status
      FROM public."${config.table}" AS peralatan
      LEFT JOIN public.status_peralatan AS status
        ON peralatan.status_id = status.id_status
      ORDER BY
        CASE WHEN peralatan."${noCol}"::text ~ '^[0-9]+$'
          THEN (peralatan."${noCol}"::text)::bigint
        END NULLS LAST,
        peralatan."${noCol}"::text
    `);

      for (const row of result.rows) {
        allData.push(mapRow(config, row));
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

// ======================================
// TAMBAH PERALATAN (admin & petugas)
// ======================================

app.post(
  "/api/equipment",
  verifyToken,
  requireRole("admin", "petugas"),
  async (req, res) => {
    try {
      const config = await resolveConfig(req.body.category);

      if (!config) {
        return res.status(400).json({
          status: "error",
          message: "Kategori peralatan tidak dikenal.",
        });
      }

      if (!toValue(req.body.gi) || !toValue(req.body.serial)) {
        return res.status(400).json({
          status: "error",
          message: "GI dan nomor seri wajib diisi.",
        });
      }

      const saved = await insertRow(pool, config, req.body);
      await writeRiwayat(req.user, "Tambah Data", saved);

      res.status(201).json({
        status: "success",
        message: "Data peralatan berhasil ditambahkan.",
        data: saved,
      });
    } catch (error) {
      console.error("Gagal menambah data:", error);
      res.status(500).json({
        status: "error",
        message: "Gagal menyimpan ke database: " + error.message,
      });
    }
  }
);

// ======================================
// EDIT PERALATAN (admin & petugas)
// ======================================

app.put(
  "/api/equipment/:id",
  verifyToken,
  requireRole("admin", "petugas"),
  async (req, res) => {
    const parsed = parseId(req.params.id);
    const oldConfig = parsed && (await findConfigByTable(parsed.table)); getConfigByTable(parsed.table);

    if (!oldConfig) {
      return res.status(400).json({
        status: "error",
        message: "ID peralatan tidak valid.",
      });
    }

    if (!toValue(req.body.gi) || !toValue(req.body.serial)) {
      return res.status(400).json({
        status: "error",
        message: "GI dan nomor seri wajib diisi.",
      });
    }

  /// Jika kategori diubah, data dipindah ke tabel kategori baru
  const newConfig =
  (await resolveConfig(req.body.category)) || oldConfig;

    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const total = await countRows(client, oldConfig, parsed.no);

      if (total === 0) {
        await client.query("ROLLBACK");
        return res.status(404).json({
          status: "error",
          message: "Data peralatan tidak ditemukan.",
        });
      }

      if (total > 1) {
        await client.query("ROLLBACK");
        return res.status(409).json({
          status: "error",
          message:
            "Ada lebih dari satu baris dengan nomor yang sama di tabel. Rapikan nomor urut di database terlebih dahulu.",
        });
      }

      let saved;

      if (newConfig.table === oldConfig.table) {
        saved = await updateRow(client, oldConfig, parsed.no, req.body);
      } else {
        saved = await insertRow(client, newConfig, req.body);
        await deleteRow(client, oldConfig, parsed.no);
      }

      await client.query("COMMIT");
      await writeRiwayat(req.user, "Edit Data", saved);

      res.json({
        status: "success",
        message: "Data peralatan berhasil diperbarui.",
        data: saved,
      });
    } catch (error) {
      await client.query("ROLLBACK");
      console.error("Gagal mengubah data:", error);
      res.status(500).json({
        status: "error",
        message: "Gagal memperbarui database: " + error.message,
      });
    } finally {
      client.release();
    }
  }
);

// ======================================
// HAPUS PERALATAN (admin saja)
// ======================================

app.delete(
  "/api/equipment/:id",
  verifyToken,
  requireRole("admin"),
  async (req, res) => {
    const parsed = parseId(req.params.id);
    const config = parsed && (await findConfigByTable(parsed.table)); getConfigByTable(parsed.table);

    if (!config) {
      return res.status(400).json({
        status: "error",
        message: "ID peralatan tidak valid.",
      });
    }

    try {
      const total = await countRows(pool, config, parsed.no);

      if (total === 0) {
        return res.status(404).json({
          status: "error",
          message: "Data peralatan tidak ditemukan.",
        });
      }

      if (total > 1) {
        return res.status(409).json({
          status: "error",
          message:
            "Ada lebih dari satu baris dengan nomor yang sama di tabel. Rapikan nomor urut di database terlebih dahulu.",
        });
      }

      // Ambil data dulu supaya bisa dicatat di riwayat
      const before = await pool.query(
        `SELECT * FROM public."${config.table}"
         WHERE "${config.cols.no}"::text = $1`,
        [parsed.no]
      );
      const info = mapRow(config, before.rows[0]);

      await deleteRow(pool, config, parsed.no);
      await writeRiwayat(req.user, "Hapus Data", info);

      res.json({
        status: "success",
        message: "Data peralatan berhasil dihapus.",
      });
    } catch (error) {
      console.error("Gagal menghapus data:", error);
      res.status(500).json({
        status: "error",
        message: "Gagal menghapus dari database: " + error.message,
      });
    }
  }
);

// ======================================
// RIWAYAT AKTIVITAS
// ======================================

app.get("/api/riwayat", verifyToken, async (req, res) => {
  try {
      const result = await pool.query(`
      SELECT id, aksi, nama_user, role, category, gi, equipment, serial,
      to_char(waktu, 'YYYY-MM-DD"T"HH24:MI:SS"Z"') AS waktu
      FROM public.riwayat
      ORDER BY riwayat.waktu DESC, id DESC
      LIMIT 500
    `);

    res.json({ status: "success", data: result.rows });
  } catch (error) {
    console.error("Gagal mengambil riwayat:", error);
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil riwayat aktivitas",
    });
  }
});

app.delete(
  "/api/riwayat",
  verifyToken,
  requireRole("admin"),
  async (req, res) => {
    try {
      await pool.query("DELETE FROM public.riwayat");
      res.json({ status: "success", message: "Riwayat dihapus." });
    } catch (error) {
      console.error("Gagal menghapus riwayat:", error);
      res.status(500).json({
        status: "error",
        message: "Gagal menghapus riwayat",
      });
    }
  }
);
// ======================================
// AMBIL DAFTAR KATEGORI
// ======================================

app.get("/api/kategori", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT id_kategori, nama_kategori, jenis
      FROM public.kategori
      ORDER BY id_kategori
    `);

    res.json({
      status: "success",
      data: result.rows,
    });
  } catch (error) {
    console.error("Gagal mengambil kategori:", error);
    res.status(500).json({
      status: "error",
      message: "Gagal mengambil daftar kategori.",
    });
  }
});

// ======================================
// TAMBAH KATEGORI BARU
// ======================================

app.post("/api/kategori", verifyToken, requireRole("admin"), async (req, res) => {
  const nama = String(req.body.nama_kategori || "").trim();
  const jenis = req.body.jenis === "mastertrip" ? "mastertrip" : "relay";
  const tabel = nama.toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 50);

  if (!tabel) {
    return res.status(400).json({ status: "error", message: "Nama kategori wajib diisi." });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      `INSERT INTO public.kategori (nama_kategori, nama_tabel, jenis)
       VALUES ($1, $2, $3) RETURNING id_kategori, nama_kategori, jenis`,
      [nama, tabel, jenis]
    );
    await client.query(
      `CREATE TABLE public."${tabel}" (LIKE public."${TEMPLATE[jenis]}" INCLUDING ALL)`
    );
    await client.query("COMMIT");
    res.status(201).json({ status: "success", data: result.rows[0] });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Gagal menambah kategori:", error);
    res.status(500).json({
      status: "error",
      message: "Gagal menambah kategori: " + error.message,
    });
  } finally {
    client.release();
  }
});

// ======================================
// UBAH NAMA KATEGORI (hanya kategori buatan admin)
// ======================================

const isBuiltInCategory = (name) =>
  TABLE_CONFIG.some(
    (item) =>
      item.category &&
      item.category.toLowerCase() === String(name || "").trim().toLowerCase()
  );

app.put(
  "/api/kategori/:id",
  verifyToken,
  requireRole("admin"),
  async (req, res) => {
  const nama = String(req.body.nama_kategori || "").trim();

  if (!nama) {
    return res.status(400).json({
      status: "error",
      message: "Nama kategori wajib diisi.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const old = await client.query(
      "SELECT nama_kategori FROM public.kategori WHERE id_kategori = $1",
      [req.params.id]
    );

    if (old.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        status: "error",
        message: "Kategori tidak ditemukan.",
      });
    }

    const oldName = old.rows[0].nama_kategori;

    if (isBuiltInCategory(oldName)) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        status: "error",
        message: "Kategori bawaan tidak dapat diubah.",
      });
    }

    if (isBuiltInCategory(nama)) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        status: "error",
        message: "Nama tersebut sudah dipakai kategori bawaan.",
      });
    }

    const result = await client.query(
      `UPDATE public.kategori
       SET nama_kategori = $1
       WHERE id_kategori = $2
       RETURNING id_kategori, nama_kategori, jenis`,
      [nama, req.params.id]
    );

    // Data peralatan di kategori ini ikut berganti nama
    await client.query(
      "UPDATE public.peralatan_lain SET kategori = $1 WHERE kategori = $2",
      [nama, oldName]
    );

    await client.query("COMMIT");

    res.json({
      status: "success",
      message: "Kategori berhasil diubah.",
      data: result.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    if (error.code === "23505") {
      return res.status(409).json({
        status: "error",
        message: "Kategori tersebut sudah ada.",
      });
    }

    console.error("Gagal mengubah kategori:", error);
    res.status(500).json({
      status: "error",
      message: "Gagal mengubah kategori.",
    });
  } finally {
    client.release();
  }
});

// ======================================
// HAPUS KATEGORI (hanya kategori buatan admin, tanpa data)
// ======================================

  app.delete("/api/kategori/:id", verifyToken, requireRole("admin"), async (req, res) => {
  const client = await pool.connect();
  const tolak = async (kode, message) => {
    await client.query("ROLLBACK");
    res.status(kode).json({ status: "error", message });
  };

  try {
    await client.query("BEGIN");
    const found = await client.query(
      "SELECT nama_kategori, nama_tabel FROM public.kategori WHERE id_kategori = $1",
      [req.params.id]
    );
    const row = found.rows[0];
    if (!row) return await tolak(404, "Kategori tidak ditemukan.");
    if (isBuiltInCategory(row.nama_kategori)) {
      return await tolak(403, "Kategori bawaan tidak dapat dihapus.");
    }

    const used = row.nama_tabel
      ? await client.query(`SELECT COUNT(*)::int AS total FROM public."${row.nama_tabel}"`)
      : await client.query(
          "SELECT COUNT(*)::int AS total FROM public.peralatan_lain WHERE kategori = $1",
          [row.nama_kategori]
        );
    if (used.rows[0].total > 0) {
      return await tolak(409, "Kategori masih memiliki data peralatan.");
    }

    if (row.nama_tabel) await client.query(`DROP TABLE public."${row.nama_tabel}"`);
    await client.query("DELETE FROM public.kategori WHERE id_kategori = $1", [req.params.id]);
    await client.query("COMMIT");
    res.json({ status: "success", message: "Kategori berhasil dihapus." });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Gagal menghapus kategori:", error);
    res.status(500).json({ status: "error", message: "Gagal menghapus kategori." });
  } finally {
    client.release();
  }
});

// ======================================
// BERSIHKAN RIWAYAT LEBIH DARI 30 HARI
// ======================================

const bersihkanRiwayatLama = async () => {
  console.log("Menjalankan pembersihan riwayat...");
  try {
    const result = await pool.query(
      "DELETE FROM public.riwayat WHERE waktu < NOW() - INTERVAL '30 days'"
    );

    console.log(`Pembersihan riwayat: ${result.rowCount} baris dihapus`);
  } catch (error) {
    console.error("Gagal membersihkan riwayat lama:", error);
  }
};

bersihkanRiwayatLama();
setInterval(bersihkanRiwayatLama, 24 * 60 * 60 * 1000);

app.listen(5001, () => {
  console.log("Backend berjalan di http://localhost:5001");
});

// ======================================
// DASHBOARD - RINGKASAN STATUS PERALATAN
// ======================================

app.get("/api/dashboard/status-summary", async (req, res) => {
  try {
    // Mengambil seluruh konfigurasi tabel inventaris
    const dynamicConfigs = await getDynamicConfigs();

    // Menghindari tabel yang terhitung dua kali
    const configs = [
      ...new Map(
        [...TABLE_CONFIG, ...dynamicConfigs].map((item) => [
          item.table,
          item,
        ])
      ).values(),
    ];

    let total = 0;
    let totalIS = 0;
    let totalPP = 0;
    let totalOOS = 0;

    // Menghitung jumlah peralatan berdasarkan status
    for (const config of configs) {
      const result = await pool.query(`
        SELECT
          COUNT(*)::int AS total,
          COUNT(*) FILTER (WHERE status_id = 1)::int AS is_count,
          COUNT(*) FILTER (WHERE status_id = 2)::int AS pp_count,
          COUNT(*) FILTER (WHERE status_id = 3)::int AS oos_count
        FROM public."${config.table}"
      `);

      total += result.rows[0].total;
      totalIS += result.rows[0].is_count;
      totalPP += result.rows[0].pp_count;
      totalOOS += result.rows[0].oos_count;
    }

    // Menghitung persentase berdasarkan total seluruh peralatan
    const percentage = (jumlah) =>
      total > 0
        ? Number(((jumlah / total) * 100).toFixed(2))
        : 0;

    res.json({
      status: "success",
      data: {
        total,
        IS: {
          jumlah: totalIS,
          persentase: percentage(totalIS),
        },
        PP: {
          jumlah: totalPP,
          persentase: percentage(totalPP),
        },
        OOS: {
          jumlah: totalOOS,
          persentase: percentage(totalOOS),
        },
      },
    });
  } catch (error) {
    console.error("Gagal menghitung ringkasan status:", error);

    res.status(500).json({
      status: "error",
      message: "Gagal menghitung persentase status peralatan.",
    });
  }
});
