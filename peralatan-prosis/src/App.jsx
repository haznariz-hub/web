
import { useEffect, useMemo, useState } from "react";
import "./App.css";

// ==========================================
// DATA MASTER
// ==========================================

const menuItems = [
  "Dashboard",
  "Inventory",
  "Master Data",
  "Update Asset",
  "Report View",
  "History",
  "Settings",
];


const categories = [
  "Mastertrip Mini",
  "Mastertrip DS",
  "Mastertrip ADS",
  "Relay ADS",
  "Relay UFR Tahapan",
  "Relay OLS",
];


const mastertripColumns = [
  { key: "no", label: "No" },
  { key: "gi", label: "GI" },
  { key: "ufr", label: "UFR" },
  { key: "brand", label: "Merek" },
  { key: "type", label: "Type" },
  { key: "serial", label: "No Seri" },
  { key: "setting", label: "Setting" },
  { key: "targetTrafo", label: "Target Trafo" },
  { key: "terpasang", label: "Terpasang" },
  { key: "scanning", label: "Scanning" },
  { key: "rekom", label: "Rekom" },
  { key: "ip", label: "IP" },
  { key: "gps", label: "GPS" },
  { key: "dnp3_04", label: "DNP3 (0.4)" },
  { key: "dnp3_18", label: "DNP3 (.18)" },
  { key: "heartbeat", label: "Heartbeat" },
  { key: "wd", label: "WD" },
  { key: "keterangan", label: "Keterangan" },
];

const isMastertrip = (category) =>
  category?.toLowerCase().includes("mastertrip");


const initialData = [
  {
    id: 1,
    category: "Mastertrip ADS",
    gi: "GI Ungaran",
    equipment: "Mastertrip",
    brand: "Siemens",
    type: "7PA30",
    serial: "MT-001",
    status: "IS",
    scanDate: "2026-11-20",
  },
  {
    id: 2,
    category: "Relay ADS",
    gi: "GI Krapyak",
    equipment: "Relay ADS",
    brand: "Schneider",
    type: "P123",
    serial: "ADS-002",
    status: "IS",
    scanDate: "2026-11-22",
  },
  {
    id: 3,
    category: "Relay UFR Tahapan",
    gi: "GI Srondol",
    equipment: "Relay UFR",
    brand: "Siemens",
    type: "7RW80",
    serial: "UFR-003",
    status: "PP",
    scanDate: "2026-11-18",
  },
  {
    id: 4,
    category: "Relay OLS",
    gi: "GI Kudus",
    equipment: "Relay OLS",
    brand: "ABB",
    type: "REL650",
    serial: "OLS-004",
    status: "OOS",
    scanDate: "2026-11-15",
  },
];

// ==========================================
// FUNGSI BANTU
// ==========================================

const getSavedData = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};


const emptyForm = {
  category: categories[0],
  gi: "",
  equipment: "",
  brand: "",
  type: "",
  serial: "",
  status: "IS",
  scanDate: new Date().toISOString().slice(0, 10),

  // Kolom khusus Mastertrip
  ufr: "",
  setting: "",
  targetTrafo: "",
  terpasang: "",
  scanning: "",
  rekom: "",
  ip: "",
  gps: "",
  dnp3_04: "",
  dnp3_18: "",
  heartbeat: "",
  wd: "",
  keterangan: "",
};

const formatDate = (date) => {
  if (!date) return "-";

  return new Date(date + "T00:00:00").toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

// ==========================================
// KOMPONEN UTAMA
// ==========================================

function App() {
  const [active, setActive] = useState("Dashboard");

  const [data, setData] = useState(() =>
    getSavedData("prosis-data", initialData)
  );

  const [history, setHistory] = useState(() =>
    getSavedData("prosis-history", [])
  );

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua Kategori");
  const [selectedGI, setSelectedGI] = useState("Semua GI");
  const [selectedStatus, setSelectedStatus] = useState("Semua Status");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [reportCategory, setReportCategory] = useState("Semua Kategori");
  const [reportGI, setReportGI] = useState("Semua GI");

  // ==========================================
  // LOCAL STORAGE
  // ==========================================

  useEffect(() => {
    localStorage.setItem("prosis-data", JSON.stringify(data));
  }, [data]);

  useEffect(() => {
    localStorage.setItem("prosis-history", JSON.stringify(history));
  }, [history]);

  // ==========================================
  // DATA PERALATAN
  // ==========================================

  const equipmentData = useMemo(
    () => data.filter((item) => categories.includes(item.category)),
    [data]
  );

  const giOptions = useMemo(() => {
    return [...new Set(equipmentData.map((item) => item.gi).filter(Boolean))]
      .sort();
  }, [equipmentData]);

  const visibleData = useMemo(() => {
    const keyword = search.toLowerCase().trim();

    return equipmentData.filter((item) => {
      const matchSearch = [
        item.gi,
        item.equipment,
        item.brand,
        item.type,
        item.serial,
        item.category,
      ]
        .join(" ")
        .toLowerCase()
        .includes(keyword);

      const matchCategory =
        selectedCategory === "Semua Kategori" ||
        item.category === selectedCategory;

      const matchGI =
        selectedGI === "Semua GI" || item.gi === selectedGI;

      const matchStatus =
        selectedStatus === "Semua Status" ||
        item.status === selectedStatus;

      return matchSearch && matchCategory && matchGI && matchStatus;
    });
  }, [
    equipmentData,
    search,
    selectedCategory,
    selectedGI,
    selectedStatus,
  ]);

  const reportData = equipmentData.filter((item) => {
    const matchCategory =
      reportCategory === "Semua Kategori" ||
      item.category === reportCategory;

    const matchGI =
      reportGI === "Semua GI" || item.gi === reportGI;

    return matchCategory && matchGI;
  });

  // ==========================================
  // DASHBOARD
  // ==========================================

  const totalAssets = equipmentData.length;

  const countStatus = (status) =>
    equipmentData.filter((item) => item.status === status).length;

  const inServicePercentage =
    totalAssets > 0
      ? Math.round((countStatus("IS") / totalAssets) * 100)
      : 0;

  const categoryCounts = categories.map((category) => ({
    name: category,
    total: equipmentData.filter(
      (item) => item.category === category
    ).length,
  }));

  const maxCategory = Math.max(
    ...categoryCounts.map((item) => item.total),
    1
  );

  // ==========================================
  // RIWAYAT AKTIVITAS
  // ==========================================

  const addHistory = (action, item) => {
    const newHistory = {
      id: Date.now() + Math.random(),
      action,
      category: item.category,
      gi: item.gi,
      equipment: item.equipment,
      serial: item.serial,
      date: new Date().toLocaleString("id-ID"),
    };

    setHistory((previous) => [newHistory, ...previous]);
  };

  // ==========================================
  // FORM TAMBAH DAN EDIT
  // ==========================================

  const openAdd = () => {
    setEditing(null);

    setForm({
      ...emptyForm,
      category:
        selectedCategory !== "Semua Kategori"
          ? selectedCategory
          : categories[0],
    });

    setShowForm(true);
  };

  
  const openEdit = (item) => {
    setEditing(item.id);

    setForm({
      ...emptyForm,
      ...item,
    });

    setShowForm(true);
  };


  const handleFormChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const saveData = (event) => {
    event.preventDefault();

    const isMastertripData = isMastertrip(form.category);

    if (
      !form.category ||
      !form.gi.trim() ||
      !form.serial.trim() ||
      (!isMastertripData && !form.equipment.trim())
    ) {
      alert("Mohon lengkapi kategori, GI, dan nomor seri.");
      return;
    }

    const normalizedSerial = form.serial.trim().toLowerCase();

    const duplicate = equipmentData.some(
      (item) =>
        item.serial.trim().toLowerCase() === normalizedSerial &&
        item.id !== editing
    );

    if (duplicate) {
      alert("Nomor seri tersebut sudah terdaftar.");
      return;
    }

    if (editing) {
      const oldItem = equipmentData.find((item) => item.id === editing);

      setData((previous) =>
        previous.map((item) =>
          item.id === editing
            ? { ...item, ...form }
            : item
        )
      );

      addHistory("Edit Data", form);

      alert("Data peralatan berhasil diperbarui.");
    } else {
      const newItem = {
        id: Date.now(),
        ...form,
      };

      setData((previous) => [newItem, ...previous]);

      addHistory("Tambah Data", newItem);

      alert("Data peralatan berhasil ditambahkan.");
    }

    setShowForm(false);
    setEditing(null);
    setForm(emptyForm);
  };

  // ==========================================
  // HAPUS DATA
  // ==========================================

  const deleteData = (item) => {
    const confirmDelete = window.confirm(
      `Apakah Anda yakin ingin menghapus peralatan ${item.serial}?`
    );

    if (!confirmDelete) return;

    setData((previous) =>
      previous.filter((dataItem) => dataItem.id !== item.id)
    );

    addHistory("Hapus Data", item);

    alert("Data berhasil dihapus.");
  };

  // ==========================================
  // EXPORT CSV
  // ==========================================

  const exportCSV = (exportData = visibleData) => {
    if (!exportData.length) {
      alert("Tidak ada data untuk diekspor.");
      return;
    }

    const headers = [
      "Kategori",
      "Gardu Induk",
      "Fungsi Peralatan",
      "Brand",
      "Type",
      "Serial Number",
      "Status",
      "Tanggal Scan",
    ];

    const rows = exportData.map((item) => [
      item.category,
      item.gi,
      item.equipment,
      item.brand,
      item.type,
      item.serial,
      item.status,
      item.scanDate,
    ]);

    const csvContent = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map((value) => `"${String(value ?? "").replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob(["\uFEFF" + csvContent], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = `Laporan_Peralatan_Prosis_${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;

    link.click();

    URL.revokeObjectURL(url);
  };

  // ==========================================
  // KOMPONEN TABEL
  // ==========================================

    
    const renderTable = (
      items,
      showActions = true,
      categoryFilter = null
    ) => {
      const showMastertrip = categoryFilter
        ? isMastertrip(categoryFilter)
        : items.length > 0 && items.every((item) =>
            isMastertrip(item.category)
          );

      return (
        <div className="table-container">
          <table>
            <thead>
              {showMastertrip ? (
                <tr>
                  {mastertripColumns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                  {showActions && <th>Aksi</th>}
                </tr>
              ) : (
                <tr>
                  <th>No.</th>
                  <th>Kategori</th>
                  <th>Gardu Induk</th>
                  <th>Fungsi Peralatan</th>
                  <th>Brand</th>
                  <th>Type</th>
                  <th>Serial Number</th>
                  <th>Status</th>
                  <th>Tanggal Scan</th>
                  {showActions && <th>Aksi</th>}
                </tr>
              )}
            </thead>

            <tbody>
              {items.length > 0 ? (
                items.map((item, index) => (
                  <tr key={item.id}>
                    {showMastertrip ? (
                      <>
                        {mastertripColumns.map((column) => (
                          <td key={column.key}>
                            {column.key === "no"
                              ? index + 1
                              : item[column.key] || "-"}
                          </td>
                        ))}
                      </>
                    ) : (
                      <>
                        <td>{index + 1}</td>
                        <td>{item.category}</td>
                        <td>{item.gi}</td>
                        <td>{item.equipment || "-"}</td>
                        <td>{item.brand || "-"}</td>
                        <td>{item.type || "-"}</td>
                        <td>{item.serial || "-"}</td>
                        <td>
                          <span
                            className={`status-badge ${String(
                              item.status || ""
                            ).toLowerCase()}`}
                          >
                            {item.status || "-"}
                          </span>
                        </td>
                        <td>{formatDate(item.scanDate)}</td>
                      </>
                    )}

                    {showActions && (
                      <td>
                        <div className="inventory-actions">
                          <button
                            className="button secondary"
                            onClick={() => openEdit(item)}
                          >
                            Edit
                          </button>

                          <button
                            className="button danger"
                            onClick={() => deleteData(item)}
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={
                    showMastertrip
                      ? mastertripColumns.length + (showActions ? 1 : 0)
                      : showActions ? 10 : 9
                  }>
                    <div className="empty-state">
                      <p>Belum ada data peralatan yang sesuai.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      );
    };

  // ==========================================
  // HALAMAN DASHBOARD
  // ==========================================

  const renderDashboard = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Dashboard</h1>
          <p>Ringkasan data peralatan sistem proteksi.</p>
        </div>
      </div>

      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-icon purple">▦</div>
          <div>
            <p>Total Peralatan</p>
            <h2>{totalAssets}</h2>
            <span>Seluruh kategori</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">✓</div>
          <div>
            <p>In Service</p>
            <h2>{countStatus("IS")}</h2>
            <span>Peralatan beroperasi</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">◷</div>
          <div>
            <p>Perlu Pemeriksaan</p>
            <h2>{countStatus("PP")}</h2>
            <span>Status PP</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">!</div>
          <div>
            <p>Out of Service</p>
            <h2>{countStatus("OOS")}</h2>
            <span>Peralatan tidak beroperasi</span>
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Distribusi Kategori</h2>
              <p>Jumlah peralatan berdasarkan kategori.</p>
            </div>
          </div>

          <div className="category-chart">
            {categoryCounts.map((item) => (
              <div className="chart-row" key={item.name}>
                <div className="chart-label">
                  <span>{item.name}</span>
                  <strong>{item.total}</strong>
                </div>

                <div className="chart-track">
                  <div
                    className="chart-bar"
                    style={{
                      width: `${
                        (item.total / maxCategory) * 100
                      }%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="dashboard-panel">
          <div className="panel-heading">
            <div>
              <h2>Status Peralatan</h2>
              <p>Persentase peralatan In Service.</p>
            </div>
          </div>

          <div className="service-percentage">
            <div className="percentage-circle">
              <strong>{inServicePercentage}%</strong>
              <span>In Service</span>
            </div>
          </div>

          <div className="status-summary">
            <p>IS <strong>{countStatus("IS")}</strong></p>
            <p>PP <strong>{countStatus("PP")}</strong></p>
            <p>OOS <strong>{countStatus("OOS")}</strong></p>
          </div>
        </section>
      </div>

      <section className="dashboard-panel">
        <div className="panel-heading">
          <div>
            <h2>Akses Kategori Peralatan</h2>
            <p>Pilih kategori untuk melihat data inventaris.</p>
          </div>
        </div>

        <div className="module-grid">
          {categories.map((category) => (
            <button
              className="module-card"
              key={category}
              onClick={() => {
                setSelectedCategory(category);
                setActive("Inventory");
              }}
            >
              <span>▦</span>
              <strong>{category}</strong>
              <small>
                {
                  equipmentData.filter(
                    (item) => item.category === category
                  ).length
                }{" "}
                peralatan
              </small>
            </button>
          ))}
        </div>
      </section>
    </>
  );

  // ==========================================
  // HALAMAN INVENTORY
  // ==========================================

  const renderInventory = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Inventory</h1>
          <p>Pengelolaan seluruh data inventaris peralatan Prosis.</p>
        </div>

        <button className="button primary" onClick={openAdd}>
          + Tambah Peralatan
        </button>
      </div>

      <section className="inventory-panel">
        <div className="panel-heading">
          <div>
            <h2>Daftar Peralatan</h2>
            <p>Cari dan filter data dari seluruh kategori peralatan.</p>
          </div>

          <button
            className="button secondary"
            onClick={() => exportCSV(visibleData)}
          >
            Export CSV
          </button>
        </div>

        <div className="inventory-filter-grid">
          <div className="inventory-field">
            <label>PENCARIAN</label>
            <input
              type="text"
              placeholder="Cari GI, fungsi, brand, type, atau serial..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="inventory-field">
            <label>KATEGORI</label>
            <select
              value={selectedCategory}
              onChange={(event) =>
                setSelectedCategory(event.target.value)
              }
            >
              <option>Semua Kategori</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="inventory-field">
            <label>GARDU INDUK</label>
            <select
              value={selectedGI}
              onChange={(event) => setSelectedGI(event.target.value)}
            >
              <option>Semua GI</option>
              {giOptions.map((gi) => (
                <option key={gi}>{gi}</option>
              ))}
            </select>
          </div>

          <div className="inventory-field">
            <label>STATUS</label>
            <select
              value={selectedStatus}
              onChange={(event) =>
                setSelectedStatus(event.target.value)
              }
            >
              <option>Semua Status</option>
              <option value="IS">IS</option>
              <option value="PP">PP</option>
              <option value="OOS">OOS</option>
            </select>
          </div>
        </div>

        <div className="inventory-result">
          <span>
            Menampilkan <strong>{visibleData.length}</strong> dari{" "}
            <strong>{totalAssets}</strong> data peralatan
          </span>

          <button
            className="button secondary"
            onClick={() => {
              setSearch("");
              setSelectedCategory("Semua Kategori");
              setSelectedGI("Semua GI");
              setSelectedStatus("Semua Status");
            }}
          >
            Reset Filter
          </button>
        </div>

        {renderTable(visibleData, true, selectedCategory)}
      </section>
    </>
  );

  // ==========================================
  // HALAMAN MASTER DATA
  // ==========================================

  const renderMasterData = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Master Data</h1>
          <p>Informasi kategori dan referensi peralatan Prosis.</p>
        </div>
      </div>

      <section className="master-data-panel">
        <div className="panel-heading">
          <div>
            <h2>Master Kategori Peralatan</h2>
            <p>Daftar kategori yang digunakan dalam sistem.</p>
          </div>
        </div>

        {categories.map((category, index) => (
          <div className="history-item" key={category}>
            <div>
              <strong>{index + 1}. {category}</strong>
              <p>
                {equipmentData.filter(
                  (item) => item.category === category
                ).length}{" "}
                data peralatan
              </p>
            </div>

            <button
              className="button secondary"
              onClick={() => {
                setSelectedCategory(category);
                setActive("Inventory");
              }}
            >
              Lihat Data
            </button>
          </div>
        ))}
      </section>

      <section className="master-data-panel">
        <div className="panel-heading">
          <div>
            <h2>Daftar Gardu Induk</h2>
            <p>GI yang sudah tercatat pada inventaris.</p>
          </div>
        </div>

        {giOptions.length > 0 ? (
          giOptions.map((gi) => (
            <div className="history-item" key={gi}>
              <strong>{gi}</strong>
              <span>
                {equipmentData.filter((item) => item.gi === gi).length}{" "}
                peralatan
              </span>
            </div>
          ))
        ) : (
          <p className="empty-state">Belum ada data Gardu Induk.</p>
        )}
      </section>
    </>
  );

  // ==========================================
  // HALAMAN UPDATE ASSET
  // ==========================================

  const renderUpdateAsset = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Update Asset</h1>
          <p>Perbarui informasi dan status peralatan yang terdaftar.</p>
        </div>
      </div>

      <section className="inventory-panel">
        <div className="panel-heading">
          <div>
            <h2>Daftar Update Peralatan</h2>
            <p>Pilih peralatan untuk mengubah informasi aset.</p>
          </div>
        </div>

        {renderTable(equipmentData, true)}
      </section>
    </>
  );

  // ==========================================
  // HALAMAN REPORT VIEW
  // ==========================================

  const renderReportView = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Report View</h1>
          <p>Rekapitulasi dan laporan data peralatan Prosis.</p>
        </div>

        <button
          className="button primary"
          onClick={() => exportCSV(reportData)}
        >
          Export Laporan
        </button>
      </div>

      <section className="inventory-panel">
        <div className="panel-heading">
          <div>
            <h2>Filter Laporan</h2>
            <p>Atur kategori dan Gardu Induk yang ingin ditampilkan.</p>
          </div>
        </div>

        <div className="inventory-filter-grid">
          <div className="inventory-field">
            <label>KATEGORI</label>
            <select
              value={reportCategory}
              onChange={(event) =>
                setReportCategory(event.target.value)
              }
            >
              <option>Semua Kategori</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </div>

          <div className="inventory-field">
            <label>GARDU INDUK</label>
            <select
              value={reportGI}
              onChange={(event) => setReportGI(event.target.value)}
            >
              <option>Semua GI</option>
              {giOptions.map((gi) => (
                <option key={gi}>{gi}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="inventory-result">
          <span>
            Total data laporan: <strong>{reportData.length}</strong>
          </span>

          <button
            className="button secondary"
            onClick={() => {
              setReportCategory("Semua Kategori");
              setReportGI("Semua GI");
            }}
          >
            Reset Filter
          </button>
        </div>

        {renderTable(reportData, false, reportCategory)}
      </section>
    </>
  );

  // ==========================================
  // HALAMAN HISTORY
  // ==========================================

  const renderHistory = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>History</h1>
          <p>Riwayat aktivitas perubahan data peralatan.</p>
        </div>
      </div>

      <section className="history-panel">
        <div className="panel-heading">
          <div>
            <h2>Riwayat Aktivitas</h2>
            <p>Daftar penambahan, perubahan, dan penghapusan data.</p>
          </div>

          <button
            className="button danger"
            onClick={() => {
              if (
                window.confirm("Hapus seluruh riwayat aktivitas?")
              ) {
                setHistory([]);
              }
            }}
          >
            Hapus Riwayat
          </button>
        </div>

        {history.length > 0 ? (
          history.map((item) => (
            <div className="history-item" key={item.id}>
              <div>
                <strong>{item.action}</strong>
                <p>
                  {item.category} - {item.gi} - {item.serial}
                </p>
                <small>{item.date}</small>
              </div>

              <span>{item.equipment}</span>
            </div>
          ))
        ) : (
          <div className="empty-state">
            Belum terdapat riwayat aktivitas.
          </div>
        )}
      </section>
    </>
  );

  // ==========================================
  // HALAMAN SETTINGS
  // ==========================================

  const renderSettings = () => (
    <>
      <div className="page-heading">
        <div>
          <h1>Settings</h1>
          <p>Informasi dan pengaturan aplikasi.</p>
        </div>
      </div>

      <section className="settings-panel">
        <div className="panel-heading">
          <div>
            <h2>Informasi Sistem</h2>
            <p>Informasi aplikasi pengelolaan peralatan Prosis.</p>
          </div>
        </div>

        <div className="settings-item">
          <strong>Nama Aplikasi</strong>
          <p>Asset Management System - Peralatan Prosis</p>
        </div>

        <div className="settings-item">
          <strong>Versi Aplikasi</strong>
          <p>Version 1.0.0</p>
        </div>

        <div className="settings-item">
          <strong>Jumlah Kategori</strong>
          <p>{categories.length} kategori peralatan</p>
        </div>

        <div className="settings-item">
          <strong>Total Data</strong>
          <p>{totalAssets} data peralatan tersimpan</p>
        </div>

        <div className="settings-item">
          <strong>Penyimpanan</strong>
          <p>
            Saat ini menggunakan Local Storage pada browser.
            Integrasi PostgreSQL belum diaktifkan.
          </p>
        </div>

        <div className="settings-item">
          <strong>Reset Data Demo</strong>
          <p>
            Mengembalikan data ke kondisi awal dan menghapus
            perubahan yang tersimpan.
          </p>

          <button
            className="button danger"
            onClick={() => {
              if (
                window.confirm(
                  "Yakin ingin mengembalikan seluruh data ke data awal?"
                )
              ) {
                setData(initialData);
                setHistory([]);
                setSearch("");
                setSelectedCategory("Semua Kategori");
                setSelectedGI("Semua GI");
                setSelectedStatus("Semua Status");
              }
            }}
          >
            Reset Data
          </button>
        </div>
      </section>
    </>
  );

  // ==========================================
  // TAMPILAN UTAMA
  // ==========================================

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">P</div>

          <div>
            <h2>PROSIS</h2>
            <span>Asset Management</span>
          </div>
        </div>

        <div className="sidebar-label">MENU UTAMA</div>

        <nav className="sidebar-nav">
          {menuItems.map((item, index) => (
            <button
              key={item}
              className={`nav-item ${
                active === item ? "active" : ""
              }`}
              onClick={() => setActive(item)}
            >
              <span className="nav-icon">
                {["▦", "▤", "▧", "↻", "▥", "◷", "⚙"][index]}
              </span>

              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <strong>Asset Management</strong>
          <span>Peralatan Sistem Proteksi</span>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Pages / </span>
            <strong>{active}</strong>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">A</div>
            <div>
              <strong>Administrator</strong>
              <span>System Admin</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          {active === "Dashboard" && renderDashboard()}
          {active === "Inventory" && renderInventory()}
          {active === "Master Data" && renderMasterData()}
          {active === "Update Asset" && renderUpdateAsset()}
          {active === "Report View" && renderReportView()}
          {active === "History" && renderHistory()}
          {active === "Settings" && renderSettings()}
        </div>
      </main>

      {/* ======================================
          MODAL FORM TAMBAH DAN EDIT
      ====================================== */}

    
      {showForm && (
        <div
          className="modal-overlay"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setShowForm(false);
            }
          }}
        >
          <div className="modal">
            <div className="modal-header">
              <div>
                <h2>
                  {editing ? "Edit Data Peralatan" : "Tambah Peralatan"}
                </h2>
                <p>Lengkapi informasi peralatan di bawah ini.</p>
              </div>

              <button
                className="close-button"
                type="button"
                onClick={() => setShowForm(false)}
              >
                ×
              </button>
            </div>

            <form onSubmit={saveData}>
              <div className="form-grid">

                {/* KATEGORI */}
                <div className="form-group">
                  <label>Kategori Peralatan *</label>
                  <select
                    name="category"
                    value={form.category}
                    onChange={handleFormChange}
                    required
                  >
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>

                {/* FORM MASTERTRIP */}
                {isMastertrip(form.category) ? (
                  <>
                    <div className="form-group">
                      <label>GI *</label>
                      <input name="gi" value={form.gi} onChange={handleFormChange} placeholder="Contoh: GI Ungaran" required />
                    </div>

                    <div className="form-group">
                      <label>UFR</label>
                      <input name="ufr" value={form.ufr} onChange={handleFormChange} placeholder="Masukkan UFR" />
                    </div>

                    <div className="form-group">
                      <label>Merek</label>
                      <input name="brand" value={form.brand} onChange={handleFormChange} placeholder="Masukkan merek" />
                    </div>

                    <div className="form-group">
                      <label>Type</label>
                      <input name="type" value={form.type} onChange={handleFormChange} placeholder="Masukkan type" />
                    </div>

                    <div className="form-group">
                      <label>No Seri</label>
                      <input name="serial" value={form.serial} onChange={handleFormChange} placeholder="Masukkan nomor seri" />
                    </div>

                    <div className="form-group">
                      <label>Setting</label>
                      <input name="setting" value={form.setting} onChange={handleFormChange} placeholder="Masukkan setting" />
                    </div>

                    <div className="form-group">
                      <label>Target Trafo</label>
                      <input name="targetTrafo" value={form.targetTrafo} onChange={handleFormChange} placeholder="Masukkan target trafo" />
                    </div>

                    <div className="form-group">
                      <label>Terpasang</label>
                      <input name="terpasang" value={form.terpasang} onChange={handleFormChange} placeholder="Masukkan data terpasang" />
                    </div>

                    <div className="form-group">
                      <label>Scanning</label>
                      <input name="scanning" value={form.scanning} onChange={handleFormChange} placeholder="Masukkan scanning" />
                    </div>

                    <div className="form-group">
                      <label>Rekom</label>
                      <input name="rekom" value={form.rekom} onChange={handleFormChange} placeholder="Masukkan rekomendasi" />
                    </div>

                    <div className="form-group">
                      <label>IP</label>
                      <input name="ip" value={form.ip} onChange={handleFormChange} placeholder="Masukkan IP Address" />
                    </div>

                    <div className="form-group">
                      <label>GPS</label>
                      <input name="gps" value={form.gps} onChange={handleFormChange} placeholder="Masukkan GPS" />
                    </div>

                    <div className="form-group">
                      <label>DNP3 (0.4)</label>
                      <input name="dnp3_04" value={form.dnp3_04} onChange={handleFormChange} placeholder="Masukkan DNP3 (0.4)" />
                    </div>

                    <div className="form-group">
                      <label>DNP3 (.18)</label>
                      <input name="dnp3_18" value={form.dnp3_18} onChange={handleFormChange} placeholder="Masukkan DNP3 (.18)" />
                    </div>

                    <div className="form-group">
                      <label>Heartbeat</label>
                      <input name="heartbeat" value={form.heartbeat} onChange={handleFormChange} placeholder="Masukkan Heartbeat" />
                    </div>

                    <div className="form-group">
                      <label>WD</label>
                      <input name="wd" value={form.wd} onChange={handleFormChange} placeholder="Masukkan WD" />
                    </div>

                    <div className="form-group">
                      <label>Keterangan</label>
                      <textarea name="keterangan" value={form.keterangan} onChange={handleFormChange} placeholder="Masukkan keterangan" />
                    </div>
                  </>
                ) : (
                  <>
                    {/* FORM RELAY */}
                    <div className="form-group">
                      <label>Gardu Induk *</label>
                      <input name="gi" value={form.gi} onChange={handleFormChange} placeholder="Contoh: GI Ungaran" required />
                    </div>

                    <div className="form-group">
                      <label>Fungsi Peralatan *</label>
                      <input name="equipment" value={form.equipment} onChange={handleFormChange} placeholder="Masukkan fungsi peralatan" required />
                    </div>

                    <div className="form-group">
                      <label>Merek</label>
                      <input name="brand" value={form.brand} onChange={handleFormChange} placeholder="Masukkan merek" />
                    </div>

                    <div className="form-group">
                      <label>Type</label>
                      <input name="type" value={form.type} onChange={handleFormChange} placeholder="Masukkan type peralatan" />
                    </div>

                    <div className="form-group">
                      <label>Serial Number *</label>
                      <input
                      name="serial"
                      value={form.serial}
                      onChange={handleFormChange}
                      placeholder="Masukkan nomor seri"
                      required
                    />
                    </div>

                    <div className="form-group">
                      <label>Status</label>
                      <select name="status" value={form.status} onChange={handleFormChange}>
                        <option value="IS">IS</option>
                        <option value="PP">PP</option>
                        <option value="OOS">OOS</option>
                      </select>
                    </div>

                    <div className="form-group">
                      <label>Tanggal Scan</label>
                      <input type="date" name="scanDate" value={form.scanDate} onChange={handleFormChange} />
                    </div>
                  </>
                )}
              </div>

              <div className="modal-actions">
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setShowForm(false)}
                >
                  Batal
                </button>

                <button type="submit" className="button primary">
                  {editing ? "Simpan Perubahan" : "Simpan Data"}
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
