
import { useEffect, useMemo, useState } from "react";
import "./App.css";

const categories = [
  "Mastertrip Mini",
  "Mastertrip DS",
  "Mastertrip ADS",
  "Relay ADS",
  "Relay UFR Tahapan",
  "Relay OLS",
];

const emptyForm = {
  gi: "",
  fungsi: "",
  brand: "",
  tipe: "",
  no_seri: "",
  setting: "",
  tanggal_terpasang: "",
  tanggal_scanning: "",
  tanggal_rekom: "",
  ip: "",
  keterangan: "",
};

const initialData = [
  {
    id: 1,
    kategori: "Mastertrip Mini",
    gi: "GI Ungaran",
    fungsi: "Mastertrip",
    brand: "Siemens",
    tipe: "7SJ",
    no_seri: "SN001",
    setting: "",
    tanggal_terpasang: "2024-01-10",
    tanggal_scanning: "2025-01-10",
    tanggal_rekom: "",
    ip: "",
    keterangan: "Kondisi baik",
  },
  {
    id: 2,
    kategori: "Relay OLS",
    gi: "GI Demak",
    fungsi: "Relay OLS",
    brand: "ABB",
    tipe: "REF615",
    no_seri: "SN002",
    setting: "80%",
    tanggal_terpasang: "2023-05-15",
    tanggal_scanning: "2025-05-15",
    tanggal_rekom: "",
    ip: "192.168.1.10",
    keterangan: "Kondisi baik",
  },
];

function App() {
  const [data, setData] = useState(() => {
    try {
      const saved = localStorage.getItem("peralatan_prosis_data");
      return saved ? JSON.parse(saved) : initialData;
    } catch {
      return initialData;
    }
  });

  const [history, setHistory] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("peralatan_prosis_history")) || [];
    } catch {
      return [];
    }
  });

  const [page, setPage] = useState("Dashboard");
  const [selectedCategory, setSelectedCategory] = useState("Mastertrip Mini");
  const [search, setSearch] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);

  useEffect(() => {
    localStorage.setItem("peralatan_prosis_data", JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem("peralatan_prosis_history", JSON.stringify(history));
  }, [history]);

  const addHistory = (activity, detail) => {
    setHistory((previous) => [
      {
        id: Date.now(),
        activity,
        detail,
        time: new Date().toLocaleString("id-ID"),
      },
      ...previous,
    ]);
  };

  const openAddForm = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowForm(true);
  };

  const openEditForm = (item) => {
    setEditingId(item.id);
    setForm({ ...emptyForm, ...item });
    setShowForm(true);
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!form.gi.trim() || !form.brand.trim() || !form.tipe.trim()) {
      alert("GI, Brand, dan Tipe wajib diisi.");
      return;
    }

    if (editingId) {
      setData((previous) =>
        previous.map((item) =>
          item.id === editingId
            ? { ...item, ...form, kategori: selectedCategory }
            : item
        )
      );
      addHistory("Edit data", `${form.brand} - ${form.tipe} (${selectedCategory})`);
    } else {
      const newItem = {
        ...form,
        id: Date.now(),
        kategori: selectedCategory,
      };
      setData((previous) => [...previous, newItem]);
      addHistory("Tambah data", `${form.brand} - ${form.tipe} (${selectedCategory})`);
    }

    setShowForm(false);
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleDelete = (item) => {
    const confirmed = window.confirm(
      `Yakin ingin menghapus ${item.brand} - ${item.tipe}?`
    );

    if (!confirmed) return;

    setData((previous) => previous.filter((row) => row.id !== item.id));
    addHistory("Hapus data", `${item.brand} - ${item.tipe} (${item.kategori})`);
  };

  const categoryData = useMemo(
    () => data.filter((item) => item.kategori === selectedCategory),
    [data, selectedCategory]
  );

  const filteredData = useMemo(() => {
    const source = page === "Report View" ? data : categoryData;
    const keyword = search.toLowerCase();

    return source.filter((item) =>
      [
        item.kategori,
        item.gi,
        item.fungsi,
        item.brand,
        item.tipe,
        item.no_seri,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword)
    );
  }, [data, categoryData, page, search]);

  const exportCSV = () => {
    const headers = [
      "Kategori",
      "GI",
      "Fungsi",
      "Brand",
      "Tipe",
      "No Seri",
      "Setting",
      "Tanggal Terpasang",
      "Tanggal Scanning",
      "Tanggal Rekom",
      "IP",
      "Keterangan",
    ];

    const rows = filteredData.map((item) => [
      item.kategori,
      item.gi,
      item.fungsi,
      item.brand,
      item.tipe,
      item.no_seri,
      item.setting,
      item.tanggal_terpasang,
      item.tanggal_scanning,
      item.tanggal_rekom,
      item.ip,
      item.keterangan,
    ]);

    const csv = [headers, ...rows]
      .map((row) =>
        row.map((value) => `"${String(value || "").replaceAll('"', '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "laporan_peralatan_prosis.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const totalByCategory = (category) =>
    data.filter((item) => item.kategori === category).length;

  const renderTable = (rows) => (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>No.</th>
            {page === "Report View" && <th>Kategori</th>}
            <th>GI</th>
            <th>Brand</th>
            <th>Tipe</th>
            <th>No. Seri</th>
            <th>Tanggal Terpasang</th>
            <th>Keterangan</th>
            <th>Aksi</th>
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={page === "Report View" ? 9 : 8} className="empty">
                Belum ada data yang tersedia.
              </td>
            </tr>
          ) : (
            rows.map((item, index) => (
              <tr key={item.id}>
                <td>{index + 1}</td>
                {page === "Report View" && <td>{item.kategori}</td>}
                <td>{item.gi}</td>
                <td>{item.brand}</td>
                <td>{item.tipe}</td>
                <td>{item.no_seri || "-"}</td>
                <td>{item.tanggal_terpasang || "-"}</td>
                <td>{item.keterangan || "-"}</td>
                <td>
                  <div className="actions">
                    <button className="edit-btn" onClick={() => {
                      setSelectedCategory(item.kategori);
                      openEditForm(item);
                    }}>Edit</button>
                    <button className="delete-btn" onClick={() => handleDelete(item)}>
                      Hapus
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="app">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">P</div>
          <div>
            <h2>PERALATAN PROSIS</h2>
            <span>Asset Management</span>
          </div>
        </div>

        <div className="nav-label">MENU UTAMA</div>
        <button
          className={`nav-item ${page === "Dashboard" ? "active" : ""}`}
          onClick={() => {
            setPage("Dashboard");
            setSearch("");
          }}
        >
          <span>▦</span> Dashboard
        </button>

        <div className="nav-label">DATA PERALATAN</div>
        {categories.map((category) => (
          <button
            key={category}
            className={`nav-item ${
              page === "Kategori" && selectedCategory === category ? "active" : ""
            }`}
            onClick={() => {
              setSelectedCategory(category);
              setPage("Kategori");
              setSearch("");
            }}
          >
            <span>▤</span> {category}
          </button>
        ))}

        <div className="nav-label">PENGELOLAAN</div>
        <button
          className={`nav-item ${page === "Report View" ? "active" : ""}`}
          onClick={() => {
            setPage("Report View");
            setSearch("");
          }}
        >
          <span>▧</span> Report View
        </button>
        <button
          className={`nav-item ${page === "History Log" ? "active" : ""}`}
          onClick={() => setPage("History Log")}
        >
          <span>◷</span> History Log
        </button>

        <div className="sidebar-footer">
          <span className="status-dot"></span>
          Mode Demo – Data Lokal
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div>
            <div className="breadcrumb">Peralatan Prosis / {page}</div>
            <h1>{page === "Kategori" ? selectedCategory : page}</h1>
          </div>
          <div className="profile">
            <div className="avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <span>Pengelola Data</span>
            </div>
          </div>
        </header>

        <section className="content">
          {page === "Dashboard" && (
            <>
              <div className="welcome">
                <div>
                  <h2>Selamat Datang di Peralatan Prosis</h2>
                  <p>
                    Sistem pengelolaan data peralatan proteksi dan Defense Scheme.
                  </p>
                </div>
                <div className="welcome-icon">⌂</div>
              </div>

              <div className="stats-grid">
                <div className="stat-card">
                  <span>Total Peralatan</span>
                  <strong>{data.length}</strong>
                  <small>Seluruh kategori</small>
                </div>
                <div className="stat-card">
                  <span>Kategori Peralatan</span>
                  <strong>{categories.length}</strong>
                  <small>Jenis data terdaftar</small>
                </div>
                <div className="stat-card">
                  <span>Aktivitas</span>
                  <strong>{history.length}</strong>
                  <small>Riwayat perubahan</small>
                </div>
              </div>

              <div className="section-heading">
                <div>
                  <h3>Data Peralatan</h3>
                  <p>Ringkasan jumlah data berdasarkan kategori.</p>
                </div>
              </div>

              <div className="category-grid">
                {categories.map((category, index) => (
                  <button
                    className="category-card"
                    key={category}
                    onClick={() => {
                      setSelectedCategory(category);
                      setPage("Kategori");
                      setSearch("");
                    }}
                  >
                    <div className="category-symbol">{index + 1}</div>
                    <div>
                      <strong>{category}</strong>
                      <span>{totalByCategory(category)} data peralatan</span>
                    </div>
                    <b>→</b>
                  </button>
                ))}
              </div>

              <div className="section-heading">
                <div>
                  <h3>Data Terbaru</h3>
                  <p>Data peralatan yang tersimpan.</p>
                </div>
                <button className="text-btn" onClick={() => setPage("Report View")}>
                  Lihat semua →
                </button>
              </div>
              {renderTable(data.slice(-5).reverse())}
            </>
          )}

          {page === "Kategori" && (
            <>
              <div className="section-heading">
                <div>
                  <h3>Daftar {selectedCategory}</h3>
                  <p>Kelola informasi peralatan pada kategori ini.</p>
                </div>
                <button className="primary-btn" onClick={openAddForm}>
                  + Tambah Data
                </button>
              </div>
              <div className="toolbar">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari GI, brand, tipe, atau nomor seri..."
                />
                <span>{filteredData.length} data ditemukan</span>
              </div>
              {renderTable(filteredData)}
            </>
          )}

          {page === "Report View" && (
            <>
              <div className="section-heading">
                <div>
                  <h3>Laporan Seluruh Peralatan</h3>
                  <p>Lihat dan cari data dari seluruh kategori peralatan.</p>
                </div>
                <button className="primary-btn" onClick={exportCSV}>
                  ↓ Export CSV
                </button>
              </div>
              <div className="toolbar">
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Cari kategori, GI, brand, tipe..."
                />
                <span>{filteredData.length} data ditemukan</span>
              </div>
              {renderTable(filteredData)}
            </>
          )}

          {page === "History Log" && (
            <>
              <div className="section-heading">
                <div>
                  <h3>Riwayat Aktivitas</h3>
                  <p>Catatan penambahan, perubahan, dan penghapusan data.</p>
                </div>
              </div>
              <div className="history-list">
                {history.length === 0 ? (
                  <div className="empty">Belum ada aktivitas.</div>
                ) : (
                  history.map((item) => (
                    <div className="history-item" key={item.id}>
                      <div className="history-dot"></div>
                      <div>
                        <strong>{item.activity}</strong>
                        <p>{item.detail}</p>
                        <span>{item.time}</span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </section>
      </main>

      {showForm && (
        <div className="modal-backdrop" onClick={() => setShowForm(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>{editingId ? "Edit Data Peralatan" : "Tambah Data Peralatan"}</h2>
                <p>Kategori: {selectedCategory}</p>
              </div>
              <button className="close-btn" onClick={() => setShowForm(false)}>
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <div className="form-grid">
                <label>
                  Gardu Induk (GI) *
                  <input
                    value={form.gi}
                    onChange={(e) => setForm({ ...form, gi: e.target.value })}
                    placeholder="Contoh: GI Ungaran"
                    required
                  />
                </label>
                <label>
                  Fungsi Peralatan
                  <input
                    value={form.fungsi}
                    onChange={(e) => setForm({ ...form, fungsi: e.target.value })}
                    placeholder="Masukkan fungsi"
                  />
                </label>
                <label>
                  Brand *
                  <input
                    value={form.brand}
                    onChange={(e) => setForm({ ...form, brand: e.target.value })}
                    placeholder="Contoh: Siemens"
                    required
                  />
                </label>
                <label>
                  Tipe *
                  <input
                    value={form.tipe}
                    onChange={(e) => setForm({ ...form, tipe: e.target.value })}
                    placeholder="Masukkan tipe"
                    required
                  />
                </label>
                <label>
                  Nomor Seri
                  <input
                    value={form.no_seri}
                    onChange={(e) => setForm({ ...form, no_seri: e.target.value })}
                    placeholder="Masukkan nomor seri"
                  />
                </label>
                <label>
                  Setting
                  <input
                    value={form.setting}
                    onChange={(e) => setForm({ ...form, setting: e.target.value })}
                    placeholder="Masukkan setting"
                  />
                </label>
                <label>
                  Tanggal Terpasang
                  <input
                    type="date"
                    value={form.tanggal_terpasang}
                    onChange={(e) => setForm({ ...form, tanggal_terpasang: e.target.value })}
                  />
                </label>
                <label>
                  Tanggal Scanning
                  <input
                    type="date"
                    value={form.tanggal_scanning}
                    onChange={(e) => setForm({ ...form, tanggal_scanning: e.target.value })}
                  />
                </label>
                <label>
                  Tanggal Rekomendasi
                  <input
                    type="date"
                    value={form.tanggal_rekom}
                    onChange={(e) => setForm({ ...form, tanggal_rekom: e.target.value })}
                  />
                </label>
                <label>
                  IP Peralatan
                  <input
                    value={form.ip}
                    onChange={(e) => setForm({ ...form, ip: e.target.value })}
                    placeholder="Contoh: 192.168.1.10"
                  />
                </label>
                <label className="full-width">
                  Keterangan
                  <textarea
                    value={form.keterangan}
                    onChange={(e) => setForm({ ...form, keterangan: e.target.value })}
                    placeholder="Tambahkan keterangan..."
                  />
                </label>
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </button>
                <button type="submit" className="primary-btn">
                  {editingId ? "Simpan Perubahan" : "Simpan Data"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
