import { useEffect, useMemo, useState } from "react";
import "./App.css";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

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

const defaultCategories = [
  "Mastertrip Mini",
  "Mastertrip DS",
  "Mastertrip ADS",
  "Relay UFR Island",
  "Relay UFR Tahapan",
  "Relay OLS",
];

const mastertripColumns = [
  { key: "no", label: "No" },
  { key: "gi", label: "GI" },
  { key: "equipment", label: "Fungsi" },
  { key: "brand", label: "Merek" },
  { key: "type", label: "Type" },
  { key: "serial", label: "No Seri" },
  { key: "setting", label: "Skema" },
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
  { key: "status", label: "Status" },
  { key: "keterangan_kondisi", label: "Keterangan Kondisi" },
];

const relayUfrColumns = [
  { key: "no", label: "No" },
  { key: "gi", label: "GI" },
  { key: "ufr", label: "OLS/UFR/ISLAND" },
  { key: "brand", label: "Merek" },
  { key: "type", label: "Type" },
  { key: "serial", label: "No Seri" },
  { key: "setting", label: "Setting" },
  { key: "rasio_ct", label: "Rasio CT" },
  { key: "target", label: "Target" },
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
  { key: "status", label: "Status" },
  { key: "keterangan_kondisi", label: "Keterangan Kondisi" },
];

const relayOLSColumns = [
  { key: "no", label: "No" },
  { key: "gi", label: "GI" },
  { key: "olsUfrIsland", label: "OLS/UFR/ISLAND" },
  { key: "brand", label: "Merek" },
  { key: "type", label: "Type" },
  { key: "serial", label: "No Seri" },
  { key: "setting", label: "Setting" },
  { key: "bay", label: "BAY" },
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
  { key: "status", label: "Status" },
  { key: "keterangan_kondisi", label: "Keterangan Kondisi" },
];

const isRelay = (category) =>
  category?.toLowerCase().startsWith("relay");

const isRelayOLS = () => false;

let mastertripKategori = [];

const isMastertrip = (category) =>
  category?.toLowerCase().includes("mastertrip") ||
  mastertripKategori.includes(category?.toLowerCase());



// ==========================================
// ROLE DAN HAK AKSES
// ==========================================

const normalizeRole = (role) => {
  const r = String(role || "").trim().toLowerCase();
  if (!r) return "admin";
  if (r.includes("petugas")) return "petugas";
  if (r.includes("asmen") || r.includes("asisten")) return "asmen";
  if (r.includes("admin")) return "admin";
  return "asmen";
};

const roleLabels = {
  admin: "Admin",
  petugas: "Petugas",
  asmen: "Asisten Manager",
};

const rolePermissions = {
  admin: {
    add: true,
    edit: true,
    delete: true,
    clearHistory: true,
    manageCategory: true,
    menus: ["Dashboard", "Inventory", "Master Data", "Update Asset", "Report View", "History", "Settings"],
  },
  petugas: {
    add: true,
    edit: true,
    delete: false,
    clearHistory: false,
    manageCategory: false,
    menus: ["Dashboard", "Inventory", "Master Data", "Update Asset", "Report View", "History"],
  },
  asmen: {
    add: false,
    edit: false,
    delete: false,
    clearHistory: false,
    manageCategory: false,
    menus: ["Dashboard", "Inventory", "Master Data", "Report View", "History"],
  },
};

const menuIcons = {
  Dashboard: (
    <LgIcon size={19}>
      <rect x="3" y="3" width="7" height="7" rx="2" />
      <rect x="14" y="3" width="7" height="7" rx="2" />
      <rect x="3" y="14" width="7" height="7" rx="2" />
      <rect x="14" y="14" width="7" height="7" rx="2" />
    </LgIcon>
  ),
  Inventory: (
    <LgIcon size={19}>
      <path d="M21 8l-9-5-9 5 9 5 9-5z" />
      <path d="M3 8v8l9 5 9-5V8" />
      <path d="M12 13v8" />
    </LgIcon>
  ),
  "Master Data": (
    <LgIcon size={19}>
      <ellipse cx="12" cy="5" rx="8" ry="3" />
      <path d="M4 5v6c0 1.7 3.6 3 8 3s8-1.3 8-3V5" />
      <path d="M4 11v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6" />
    </LgIcon>
  ),
  "Update Asset": (
    <LgIcon size={19}>
      <path d="M20 12a8 8 0 1 1-2.3-5.7" />
      <path d="M20 4v5h-5" />
    </LgIcon>
  ),
  "Report View": (
    <LgIcon size={19}>
      <path d="M4 20V4" />
      <path d="M4 20h16" />
      <path d="M8 16v-5M12 16V8M16 16v-3" />
    </LgIcon>
  ),
  History: (
    <LgIcon size={19}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </LgIcon>
  ),
  Settings: (
    <LgIcon size={19}>
      <path d="M4 6h8.8M17.2 6H20M4 12h2.8M11.2 12H20M4 18h10.8M19.2 18H20" />
      <circle cx="15" cy="6" r="2.2" />
      <circle cx="9" cy="12" r="2.2" />
      <circle cx="17" cy="18" r="2.2" />
    </LgIcon>
  ),
};

// ==========================================
// FUNGSI BANTU
// ==========================================

// Alamat API backend
const API_URL = "http://localhost:5001/api/equipment";

// Header untuk request yang butuh login
const authHeaders = () => ({
  "Content-Type": "application/json",
  Authorization: `Bearer ${localStorage.getItem("prosis-token")}`,
});

const getSavedData = (key, fallback) => {
  try {
    const saved = localStorage.getItem(key);
    return saved ? JSON.parse(saved) : fallback;
  } catch {
    return fallback;
  }
};
const StatusBadge = ({ value }) =>
  value ? (
    <span className={`status-badge ${String(value).toLowerCase()}`}>
      {value}
    </span>
  ) : (
    "-"
  );
// Ikon garis sederhana untuk halaman login
function LgIcon({ children, size = 18 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const emptyForm = {
  category: defaultCategories[0],
  gi: "",
  equipment: "",
  brand: "",
  type: "",
  serial: "",
  status_id: "",
  keterangan_kondisi: "",
  scanDate: new Date().toISOString().slice(0, 10),

  // Mastertrip dan Relay
  ufr: "",
  olsUfrIsland: "",
  setting: "",
  rasio_ct: "",
  targetTrafo: "",
  target: "",
  bay: "",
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

const historyActions = {
  "Tambah Data": { label: "Ditambah", tone: "add" },
  "Edit Data": { label: "Diedit", tone: "edit" },
  "Hapus Data": { label: "Dihapus", tone: "delete" },
};

const fieldLabels = Object.fromEntries(
  [...mastertripColumns, ...relayUfrColumns, ...relayOLSColumns].map(
    (column) => [column.key, column.label]
  )
);

const TZ = "Asia/Jakarta";

// yyyy-mm-dd, dipakai untuk mengelompokkan per hari
const dayKey = (value) =>
  new Date(value).toLocaleDateString("sv-SE", { timeZone: TZ });

const formatDayLabel = (value) => {
  const full = new Date(value).toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: TZ,
  });

  if (dayKey(value) === dayKey(new Date())) {
    return { title: "Hari ini", sub: full };
  }
  if (dayKey(value) === dayKey(Date.now() - 86400000)) {
    return { title: "Kemarin", sub: full };
  }
  return { title: full, sub: "" };
};

const formatTime = (value) =>
  new Date(value).toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });

const parseChanges = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  try {
    return JSON.parse(value);
  } catch {
    return [];
  }
};


// ==========================================
// KOMPONEN UTAMA
// ==========================================

function App() {
  
  // ==========================================
  // LOGIN ADMINISTRATOR
  // ==========================================

  const [admin, setAdmin] = useState(() => {
    const savedAdmin = getSavedData("prosis-admin", null);
    const expiry = Number(
      localStorage.getItem("prosis-token-expiry") || 0
    );

    if (savedAdmin && expiry > Date.now()) {
      return savedAdmin;
    }

    localStorage.removeItem("prosis-admin");
    localStorage.removeItem("prosis-token");
    localStorage.removeItem("prosis-token-expiry");

    return null;
  });

  const [loginUsername, setLoginUsername] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleLogin = async (event) => {
    event.preventDefault();

    try {
      setLoginLoading(true);
      setLoginError("");

      const response = await fetch(
        "http://localhost:5001/api/login",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            username: loginUsername,
            password: loginPassword,
          }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Login gagal.");
      }

      localStorage.setItem("prosis-token", result.token);
      localStorage.setItem(
        "prosis-admin",
        JSON.stringify(result.admin)
      );

      // Masa berlaku token mengikuti backend: 8 jam
      localStorage.setItem(
        "prosis-token-expiry",
        String(Date.now() + 8 * 60 * 60 * 1000)
      );

      setAdmin(result.admin);
      setLoginPassword("");
    } catch (error) {
      setLoginError(error.message);
    } finally {
      setLoginLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("prosis-admin");
    localStorage.removeItem("prosis-token");
    localStorage.removeItem("prosis-token-expiry");

    setAdmin(null);
    setActive("Dashboard");
    setHistory([]);
    setData([]);
    setLoginUsername("");
    setLoginPassword("");
    setLoginError("");
  };

  const userRole = normalizeRole(admin?.role);
  const can = rolePermissions[userRole];
  const visibleMenus = menuItems.filter((item) => can.menus.includes(item));
  const userName = admin?.display_name || admin?.username || "-";
  const [active, setActive] = useState(
  () => window.history.state?.page || "Dashboard"
  );

  // Halaman awal dicatat sebagai entri pertama (tanpa menambah riwayat)
  useEffect(() => {
    window.history.replaceState({ page: active }, "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Setiap pindah menu, catat ke riwayat browser
  useEffect(() => {
    if (window.history.state?.page !== active) {
      window.history.pushState({ page: active }, "");
    }
  }, [active]);

  // Tombol Back/Forward browser memindahkan menu
  useEffect(() => {
    const onPopState = (event) => {
      setActive(event.state?.page || "Dashboard");
    };

    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [settingsTab, setSettingsTab] = useState("User");
  // STATE MANAJEMEN USER
const [users, setUsers] = useState([]);
const [showUserForm, setShowUserForm] = useState(false);
const [userForm, setUserForm] = useState({
  display_name: "",
  username: "",
  password: "",
  role: "petugas",
});
const [userLoading, setUserLoading] = useState(false);
const [userMessage, setUserMessage] = useState("");
const [editingUserId, setEditingUserId] = useState(null);

  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [statusOptions, setStatusOptions] = useState([]);
  const [categories, setCategories] = useState(defaultCategories);
  const [newCategory, setNewCategory] = useState("");
  const [categoryRows, setCategoryRows] = useState([]);
  const [newJenis, setNewJenis] = useState("relay");
  mastertripKategori = categoryRows
    .filter((row) => row.jenis === "mastertrip")
  .map((row) => row.nama_kategori.toLowerCase());
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [toasts, setToasts] = useState([]);

  // Menampilkan notifikasi kecil. Pesan berisi "berhasil" -> hijau, selain itu -> merah
  const showToast = (message) => {
    const id = Date.now() + Math.random();
    const type = /berhasil/i.test(message) ? "success" : "error";

    setToasts((previous) => [...previous, { id, message, type }]);

    setTimeout(() => {
      setToasts((previous) => previous.filter((t) => t.id !== id));
    }, 3500);
  };
  // ====== MANAJEMEN USER ======
  const fetchUsers = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/users", {
        headers: authHeaders(),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message);
      setUsers(result.data);
    } catch (err) {
      showToast("Gagal mengambil daftar user: " + err.message);
    }
  };

  useEffect(() => {
    if (admin && userRole === "admin" && settingsTab === "Manajemen User") {
      fetchUsers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin, userRole, settingsTab]);

  const resetUserForm = () => {
  setEditingUserId(null);
  setUserForm({ display_name: "", username: "", password: "", role: "petugas" });
  setUserMessage("");
};

const handleAddUser = async (event) => {
  event.preventDefault();
  setUserLoading(true);
  setUserMessage("");

  try {
    const url = "http://localhost:5001/api/users";
    const response = await fetch(editingUserId ? `${url}/${editingUserId}` : url, {
      method: editingUserId ? "PUT" : "POST",
      headers: authHeaders(),
      body: JSON.stringify(userForm),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);

    await fetchUsers();
    resetUserForm();
    setShowUserForm(false);
    showToast("Data pengguna berhasil disimpan.");
  } catch (err) {
    setUserMessage(err.message);
  } finally {
    setUserLoading(false);
  }
};

const openEditUser = (user) => {
  setEditingUserId(user.id);
  setUserForm({
    display_name: user.display_name || "",
    username: user.username,
    password: "",
    role: user.role,
  });
  setUserMessage("");
  setShowUserForm(true);
};

const deleteUser = async (user) => {
  if (!(await askConfirm(`Hapus user "${user.username}"?`))) return;

  try {
    const response = await fetch(`http://localhost:5001/api/users/${user.id}`, {
      method: "DELETE",
      headers: authHeaders(),
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.message);

    setUsers((previous) => previous.filter((u) => u.id !== user.id));
    if (editingUserId === user.id) {
      resetUserForm();
      setShowUserForm(false);
    }
    showToast("Pengguna berhasil dihapus.");
  } catch (err) {
    showToast("Gagal menghapus: " + err.message);
  }
};

  const [confirmState, setConfirmState] = useState(null);

  // Pengganti window.confirm: mengembalikan Promise true/false
  const askConfirm = (message, confirmLabel = "Hapus") =>
    new Promise((resolve) => {
      setConfirmState({ message, confirmLabel, resolve });
    });

  const closeConfirm = (result) => {
    confirmState?.resolve(result);
    setConfirmState(null);
  };
  const [promptState, setPromptState] = useState(null);
  const [promptValue, setPromptValue] = useState("");

  // Pengganti window.prompt: mengembalikan teks, atau null jika dibatalkan
  const askInput = (title, defaultValue = "", confirmLabel = "Simpan") =>
    new Promise((resolve) => {
      setPromptValue(defaultValue);
      setPromptState({ title, confirmLabel, resolve });
    });

  const closePrompt = (result) => {
    promptState?.resolve(result);
    setPromptState(null);
  };

  const [history, setHistory] = useState([]);
  const [historyFilter, setHistoryFilter] = useState("Semua");
  const [historySearch, setHistorySearch] = useState("");

  const fetchHistory = async () => {
    try {
      const response = await fetch("http://localhost:5001/api/riwayat", {
        headers: authHeaders(),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengambil riwayat.");
      }

      setHistory(
      result.data.map((row) => ({
        id: row.id,
        action: row.aksi,
        user: row.nama_user,
        role:
          row.role === "admin"
            ? "Admin"
            : row.role === "petugas"
              ? "Petugas"
              : "Asisten Manager",
        category: row.category,
        gi: row.gi,
        equipment: row.equipment,
        serial: row.serial,
        time: row.waktu,
        changes: parseChanges(row.perubahan),
      }))
    );
    } catch (err) {
      console.error("Kesalahan mengambil riwayat:", err);
    }
  };

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua Kategori");
  const [selectedGI, setSelectedGI] = useState("Semua GI");
  const [selectedStatus, setSelectedStatus] = useState("Semua Status");

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);

  const [reportCategory, setReportCategory] = useState("Semua Kategori");
  const [reportGI, setReportGI] = useState("Semua GI");

  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 20;

  const [giCurrentPage, setGiCurrentPage] = useState(1);

  useEffect(() => {
    setCurrentPage(1);
  }, [
    search,
    selectedCategory,
    selectedGI,
    selectedStatus,
    reportCategory,
    reportGI,
    active,
  ]);

  // ==========================================
  // KONEKSI KE BACKEND POSTGRESQL
  // ==========================================

  useEffect(() => {
    if (!admin) {
      setLoading(true);
      return;
    }

    const fetchEquipment = async () => {
      try {
        setLoading(true);
        setError("");

        const response = await fetch(API_URL);

        if (!response.ok) {
          throw new Error("Gagal mengambil data dari server.");
        }

        const result = await response.json();

        if (result.status !== "success") {
          throw new Error("Data dari server tidak berhasil dimuat.");
        }

        setData(result.data);
      } catch (err) {
        console.error("Kesalahan mengambil data:", err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchEquipment();
  }, [admin]);

  // ==========================================
  // MENGAMBIL DAFTAR STATUS DARI POSTGRESQL
  // ==========================================

  useEffect(() => {
    if (!admin) return;

    const fetchStatus = async () => {
      try {
        const response = await fetch("http://localhost:5001/api/status");

        if (!response.ok) {
          throw new Error("Gagal mengambil daftar status.");
        }

        const result = await response.json();

        if (result.status !== "success") {
          throw new Error("Daftar status tidak berhasil dimuat.");
        }

        setStatusOptions(result.data);
      } catch (err) {
        console.error("Kesalahan mengambil status:", err);
      }
    };

    fetchStatus();
  }, [admin]);

    // ==========================================
  // MENGAMBIL DAFTAR KATEGORI DARI POSTGRESQL
  // ==========================================

  useEffect(() => {
    if (!admin) return;

    const fetchCategories = async () => {
      try {
        const response = await fetch("http://localhost:5001/api/kategori");

        if (!response.ok) {
          throw new Error("Gagal mengambil daftar kategori.");
        }

        const result = await response.json();

        if (result.status === "success" && result.data.length > 0) {
          setCategoryRows(result.data);
          setCategories(
            result.data.map((item) => {
              // Samakan dengan nama baku (abaikan huruf besar/kecil)
              const baku = defaultCategories.find(
                (name) =>
                  name.toLowerCase() ===
                  item.nama_kategori.trim().toLowerCase()
              );

              return baku || item.nama_kategori;
            })
          );
        }
      } catch (err) {
        console.error("Kesalahan mengambil kategori:", err);
      }
    };

    fetchCategories();
  }, [admin]);

  // ==========================================
  // LOCAL STORAGE UNTUK RIWAYAT
  // ==========================================

    useEffect(() => {
    if (admin) fetchHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [admin, active]);

  // ==========================================
  // DATA PERALATAN
  // ==========================================

  const equipmentData = useMemo(
  () =>
    data
      .filter((item) => categories.includes(item.category))
      .map((item) => {
        // Cocokkan status_id (angka) dengan nama status (IS/PP/OOS)
        const foundStatus = statusOptions.find(
          (status) => String(status.id_status) === String(item.status_id)
        );

        return {
          ...item,
          status: foundStatus ? foundStatus.nama_status : item.status || "",
        };
      }),
    [data, statusOptions, categories]
  );


  // Menghitung jumlah peralatan berdasarkan status
  const countStatus = (status) => {
    return equipmentData.filter(
      (item) => item.status === status
    ).length;
  };

  const giOptions = useMemo(() => {
    return [...new Set(equipmentData.map((item) => item.gi).filter(Boolean))]
      .sort();
  }, [equipmentData]);

  // Pagination khusus Daftar Gardu Induk
  const giRowsPerPage = 10;

  const giTotalPages = Math.max(
    1,
    Math.ceil(giOptions.length / giRowsPerPage)
  );

  const paginatedGIOptions = giOptions.slice(
    (giCurrentPage - 1) * giRowsPerPage,
    giCurrentPage * giRowsPerPage
  );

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

  const statusTotal =
    countStatus("IS") +
    countStatus("PP") +
    countStatus("OOS");

  const statusPercentages = {
    IS: statusTotal > 0
      ? (countStatus("IS") / statusTotal) * 100
      : 0,
    PP: statusTotal > 0
      ? (countStatus("PP") / statusTotal) * 100
      : 0,
    OOS: statusTotal > 0
      ? (countStatus("OOS") / statusTotal) * 100
      : 0,
  };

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
  // Peralatan yang perlu perhatian: OOS dulu, lalu PP
  const attentionItems = equipmentData
    .filter((item) => item.status === "OOS" || item.status === "PP")
    .sort((a, b) => (a.status === "OOS" ? -1 : 1) - (b.status === "OOS" ? -1 : 1));

  // ==========================================
  // RIWAYAT AKTIVITAS
  // ==========================================

    const addHistory = () => {
    fetchHistory();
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

    // Data dari database bisa berisi null: ubah jadi string kosong
    // supaya input form tidak error.
    const cleanItem = Object.fromEntries(
      Object.entries(item).map(([key, value]) => [key, value ?? ""])
    );

    setForm({
      ...emptyForm,
      ...cleanItem,

      // Menyesuaikan data Relay lama
      ufr: cleanItem.ufr || cleanItem.equipment || "",
      olsUfrIsland: cleanItem.olsUfrIsland || cleanItem.equipment || "",
    });

    setShowForm(true);
  };

  const handleFormChange = (event) => {
  const { name, value } = event.target;

  setForm((previous) => {
    // Jika yang diubah adalah Status
    if (name === "status_id") {
      const selectedStatus = statusOptions.find(
        (status) =>
          String(status.id_status) === String(value)
      );

      const statusName = String(
        selectedStatus?.nama_status || ""
      ).trim().toUpperCase();

      // Jika memilih IS, otomatis isi Normal
      if (statusName === "IS" || statusName === "IN SERVICE") {
        return {
          ...previous,
          status_id: value,
          keterangan_kondisi: "Normal",
        };
      }

      // Jika sebelumnya Normal karena IS,
      // lalu status diganti, kosongkan keterangannya
      return {
        ...previous,
        status_id: value,
        keterangan_kondisi:
          previous.keterangan_kondisi === "Normal"
            ? ""
            : previous.keterangan_kondisi,
      };
    }

    // Untuk input lainnya
    return {
      ...previous,
      [name]: value,
    };
  });
};

  // ==========================================
  // SIMPAN DATA KE DATABASE (TAMBAH / EDIT)
  // ==========================================

  const saveData = async (event) => {
    event.preventDefault();

    const isMastertripData = isMastertrip(form.category);
    const relayIdentifier = isRelayOLS(form.category)
      ? form.olsUfrIsland
      : form.ufr;

    if (
      !form.category ||
      !String(form.gi ?? "").trim() ||
      !String(form.serial ?? "").trim() ||
      (!isMastertripData && !String(relayIdentifier ?? "").trim())
    ) {
      showToast("Mohon lengkapi kategori, GI, dan nomor seri.");
      return;
    }

    const normalizedSerial = String(form.serial).trim().toLowerCase();

      const originalItem = editing
    ? equipmentData.find((item) => String(item.id) === String(editing))
    : null;

  const serialChanged =
    !originalItem ||
    String(originalItem.serial ?? "").trim().toLowerCase() !==
      normalizedSerial;

  const duplicate =
    serialChanged &&
    equipmentData.some(
      (item) =>
        String(item.serial ?? "").trim().toLowerCase() ===
          normalizedSerial && String(item.id) !== String(editing)
    );

    if (duplicate) {
      showToast("Nomor seri tersebut sudah terdaftar.");
      return;
    }

    // Samakan kolom "Fungsi / UFR" yang dibaca tabel
    const payload = {
      ...form,
      equipment:
        form.ufr || form.olsUfrIsland || form.equipment || "",
    };

    try {
      const response = await fetch(
        editing ? `${API_URL}/${editing}` : API_URL,
        {
          method: editing ? "PUT" : "POST",
          headers: authHeaders(),
          body: JSON.stringify(payload),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menyimpan data.");
      }

      // Pakai data (termasuk id) dari database
      const savedItem =
        result.data || { ...payload, id: editing ?? Date.now() };

      if (editing) {
        setData((previous) =>
          previous.map((item) =>
            item.id === editing ? { ...item, ...savedItem } : item
          )
        );
      } else {
        setData((previous) => [savedItem, ...previous]);
      }

      addHistory(editing ? "Edit Data" : "Tambah Data", savedItem);

      showToast(
        editing
          ? "Data peralatan berhasil diperbarui."
          : "Data peralatan berhasil ditambahkan."
      );

      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
    } catch (err) {
      console.error("Gagal menyimpan:", err);
      showToast("Gagal menyimpan data: " + err.message);
    }
  };

  // ==========================================
  // HAPUS DATA DARI DATABASE
  // ==========================================

  const deleteData = async (item) => {
    const confirmDelete = await askConfirm(
      `Apakah Anda yakin ingin menghapus peralatan ${item.serial}?`
    );

    if (!confirmDelete) return;

    try {
      const response = await fetch(`${API_URL}/${item.id}`, {
        method: "DELETE",
        headers: authHeaders(),
      });

      if (!response.ok) {
        throw new Error("Server menolak penghapusan data.");
      }

      setData((previous) =>
        previous.filter((dataItem) => dataItem.id !== item.id)
      );

      addHistory("Hapus Data", item);

      showToast("Data berhasil dihapus.");
    } catch (err) {
      console.error("Gagal menghapus:", err);
      showToast("Gagal menghapus data: " + err.message);
    }
  };

    // ==========================================
  // TAMBAH KATEGORI BARU
  // ==========================================

  const addCategory = async (event) => {
    event.preventDefault();

    const nama = newCategory.trim();

    if (!nama) {
      showToast("Nama kategori wajib diisi.");
      return;
    }

    const exists = categories.some(
      (category) => category.toLowerCase() === nama.toLowerCase()
    );

    if (exists) {
      showToast("Kategori tersebut sudah ada.");
      return;
    }

    try {
      setCategoryLoading(true);

      const response = await fetch("http://localhost:5001/api/kategori", {
        method: "POST",
        headers: authHeaders(),
        body: JSON.stringify({ nama_kategori: nama, jenis: newJenis }),
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menambah kategori.");
      }

      setCategories((previous) => [
        ...previous,
        result.data.nama_kategori,
      ]);

      setCategoryRows((previous) => [...previous, result.data]);
      setNewCategory("");
      showToast("Kategori berhasil ditambahkan.");
    } catch (err) {
      console.error("Gagal menambah kategori:", err);
      showToast("Gagal menambah kategori: " + err.message);
    } finally {
      setCategoryLoading(false);
    }
  };

    // ==========================================
  // EDIT DAN HAPUS KATEGORI
  // ==========================================

  const findCategoryRow = (category) =>
    categoryRows.find(
      (row) =>
        row.nama_kategori.trim().toLowerCase() ===
        category.trim().toLowerCase()
    );

  const editCategory = async (category) => {
    const row = findCategoryRow(category);

    if (!row) {
      showToast("Data kategori tidak ditemukan. Coba refresh halaman.");
      return;
    }

    const input = await askInput("Ubah nama kategori", category);

    if (input === null) return;

    const nama = input.trim();

    if (!nama || nama === category) return;

    const exists = categories.some(
      (item) =>
        item.toLowerCase() === nama.toLowerCase() &&
        item.toLowerCase() !== category.toLowerCase()
    );

    if (exists) {
      showToast("Kategori tersebut sudah ada.");
      return;
    }

    try {
      const response = await fetch(
        `http://localhost:5001/api/kategori/${row.id_kategori}`,
        {
          method: "PUT",
          headers: authHeaders(),
          body: JSON.stringify({ nama_kategori: nama }),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal mengubah kategori.");
      }

      const newName = result.data.nama_kategori;

      setCategories((previous) =>
        previous.map((item) => (item === category ? newName : item))
      );

      setCategoryRows((previous) =>
        previous.map((item) =>
          item.id_kategori === row.id_kategori ? result.data : item
        )
      );

      setData((previous) =>
        previous.map((item) =>
          item.category === category
            ? { ...item, category: newName }
            : item
        )
      );

      if (selectedCategory === category) setSelectedCategory(newName);
      if (reportCategory === category) setReportCategory(newName);

      showToast("Kategori berhasil diubah.");
    } catch (err) {
      console.error("Gagal mengubah kategori:", err);
      showToast("Gagal mengubah kategori: " + err.message);
    }
  };

  const deleteCategory = async (category) => {
    const row = findCategoryRow(category);

    if (!row) {
      showToast("Data kategori tidak ditemukan. Coba refresh halaman.");
      return;
    }

    const confirmDelete = await askConfirm(`Hapus kategori "${category}"?`);

    if (!confirmDelete) return;

    try {
      const response = await fetch(
        `http://localhost:5001/api/kategori/${row.id_kategori}`,
        {
          method: "DELETE",
          headers: authHeaders(),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Gagal menghapus kategori.");
      }

      setCategories((previous) =>
        previous.filter((item) => item !== category)
      );

      setCategoryRows((previous) =>
        previous.filter((item) => item.id_kategori !== row.id_kategori)
      );

      if (selectedCategory === category) {
        setSelectedCategory("Semua Kategori");
      }
      if (reportCategory === category) {
        setReportCategory("Semua Kategori");
      }

      showToast("Kategori berhasil dihapus.");
    } catch (err) {
      console.error("Gagal menghapus kategori:", err);
      showToast(err.message);
    }
  };

  // ==========================================
  // PENGATURAN KOLOM UNTUK EXPORT
  // ==========================================

  const getExportColumns = (category) => {
    if (isMastertrip(category)) {
      return mastertripColumns;
    }

    if (isRelayOLS(category)) {
      return relayOLSColumns;
    }

    if (isRelay(category)) {
      return relayUfrColumns;
    }

    // Kategori buatan admin memakai kolom lengkap seperti Relay UFR
    return relayUfrColumns;
  };

  const getExportValue = (item, key, index) => {
    if (key === "no") return index + 1;

    if (key === "equipment") {
      return item.equipment || item.ufr || "-";
    }

    if (key === "ufr") {
      return item.ufr || item.equipment || "-";
    }

    if (key === "olsUfrIsland") {
      return item.olsUfrIsland || item.equipment || item.ufr || "-";
    }

    if (key === "target") {
      return item.target || item.targetTrafo || "-";
    }

    return item[key] ?? "-";
  };

  // ==========================================
  // EXPORT EXCEL
  // ==========================================

  const exportExcel = (exportData = visibleData) => {
    if (!exportData.length) {
      showToast("Tidak ada data untuk diekspor.");
      return;
    }

    const workbook = XLSX.utils.book_new();

    // Memisahkan data berdasarkan kategori
    const groupedData = {};

    exportData.forEach((item) => {
      const category = item.category || "Kategori Lainnya";

      if (!groupedData[category]) {
        groupedData[category] = [];
      }

      groupedData[category].push(item);
    });

    Object.entries(groupedData).forEach(([category, items]) => {
      const columns = getExportColumns(category);

      const headers = columns.map((column) => column.label);

      const rows = items.map((item, index) =>
        columns.map((column) =>
          getExportValue(item, column.key, index)
        )
      );

      const worksheet = XLSX.utils.aoa_to_sheet([
        headers,
        ...rows,
      ]);

      // Mengatur lebar kolom
      worksheet["!cols"] = columns.map((column) => ({
        wch: Math.max(column.label.length + 3, 14),
      }));

      const sheetName = category
        .replace(/[\\/?*[\]:]/g, "")
        .slice(0, 31);

      XLSX.utils.book_append_sheet(
        workbook,
        worksheet,
        sheetName
      );
    });

    XLSX.writeFile(
      workbook,
      `Laporan_Peralatan_Prosis_${new Date()
        .toISOString()
        .slice(0, 10)}.xlsx`
    );
  };

  // ==========================================
  // EXPORT PDF
  // ==========================================

  const exportPDF = (exportData = visibleData) => {
    if (!exportData.length) {
      showToast("Tidak ada data untuk diekspor.");
      return;
    }

    // A3 landscape agar kolom yang banyak tetap terbaca
    const doc = new jsPDF("l", "mm", "a3");

    const groupedData = {};

    exportData.forEach((item) => {
      const category = item.category || "Kategori Lainnya";

      if (!groupedData[category]) {
        groupedData[category] = [];
      }

      groupedData[category].push(item);
    });

    const groups = Object.entries(groupedData);

    groups.forEach(([category, items], groupIndex) => {
      if (groupIndex > 0) {
        doc.addPage();
      }

      const columns = getExportColumns(category);

      doc.setFontSize(15);
      doc.text("LAPORAN DAFTAR PERALATAN", 14, 15);

      doc.setFontSize(11);
      doc.text(`Kategori: ${category}`, 14, 23);

      doc.setFontSize(8);
      doc.text(`Jumlah Data: ${items.length}`, 14, 29);

      const headers = columns.map((column) => column.label);

      const body = items.map((item, index) =>
        columns.map((column) =>
          getExportValue(item, column.key, index)
        )
      );

      autoTable(doc, {
        startY: 34,
        head: [headers],
        body: body,

        theme: "grid",

        styles: {
          fontSize: 6,
          cellPadding: 1.5,
          overflow: "linebreak",
          valign: "middle",
        },

        headStyles: {
          fillColor: [23, 43, 80],
          textColor: 255,
          fontSize: 6,
          halign: "center",
          valign: "middle",
        },

        bodyStyles: {
          halign: "center",
        },

        margin: {
          left: 10,
          right: 10,
        },

        tableWidth: "auto",
        showHead: "everyPage",
      });
    });

    doc.save(
      `Laporan_Peralatan_Prosis_${new Date()
        .toISOString()
        .slice(0, 10)}.pdf`
    );
  };

  // ==========================================
  // KOMPONEN TABEL
  // ==========================================

  const renderTable = (
    items,
    showActionsProp = true,
    categoryFilter = null
  ) => {
    const showActions = showActionsProp && (can.edit || can.delete);
    const showAllCategories = categoryFilter === "Semua Kategori";
    const allCategoryColumns = [
      { key: "no", label: "No." },
      { key: "category", label: "Kategori" },
      { key: "gi", label: "Gardu Induk" },
      { key: "equipment", label: "Fungsi / UFR" },
      { key: "brand", label: "Brand" },
      { key: "type", label: "Type" },
      { key: "serial", label: "No Seri" },
      { key: "setting", label: "Setting" },
      { key: "rasio_ct", label: "Rasio CT" },
      { key: "target", label: "Target Trafo / Target" },
      { key: "bay", label: "BAY" },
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
      { key: "status", label: "Status" },
      { key: "keterangan_kondisi", label: "Keterangan Kondisi" },
    ];

    const showMastertrip = categoryFilter
      ? isMastertrip(categoryFilter)
      : items.length > 0 &&
        items.every((item) => isMastertrip(item.category));

    const sameCategory =
      items.length > 0 &&
      items.every((item) => item.category === items[0].category);

    const relayCategory =
      categoryFilter && categoryFilter !== "Semua Kategori"
        ? categoryFilter
        : sameCategory
          ? items[0].category
          : "";

    const showRelay = !showMastertrip && relayCategory !== "";

    const relayColumns = isRelayOLS(relayCategory)
      ? relayOLSColumns
      : relayUfrColumns;

    let dbKeys =
  !showAllCategories && sameCategory && items[0].raw
    ? Object.keys(items[0].raw).filter(
        (key) => !["status_id", "nama_status"].includes(key)
      )
    : null;

  if (dbKeys?.includes("Rasio CT")) {
    dbKeys = dbKeys.filter((k) => k !== "Rasio CT");
    const posisi = dbKeys.findIndex((k) => k.toLowerCase() === "setting");
    dbKeys.splice(posisi + 1, 0, "Rasio CT");
  }

    const totalPages = Math.max(
      1,
      Math.ceil(items.length / rowsPerPage)
    );

    const pageToShow = Math.min(currentPage, totalPages);
    const startIndex = (pageToShow - 1) * rowsPerPage;

    const paginatedItems = items.slice(
      startIndex,
      startIndex + rowsPerPage
    );

    return (
      <div>
        <div className="table-container">
          <table>
            <thead>
              {dbKeys ? (
                <tr>
                  {dbKeys.map((key) => <th key={key}>{key}</th>)}
                  <th>Status</th>
                  {showActions && <th>Aksi</th>}
                </tr>
              ) : showAllCategories ? (
                <tr>
                  {allCategoryColumns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                  {showActions && <th>Aksi</th>}
                </tr>
              ) : showMastertrip ? (
                <tr>
                  {mastertripColumns.map((column) => (
                    <th key={column.key}>{column.label}</th>
                  ))}
                  {showActions && <th>Aksi</th>}
                </tr>
              ) : showRelay ? (
                <tr>
                  {relayColumns.map((column) => (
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
                  {showActions && <th>Aksi</th>}
                </tr>
              )}
            </thead>

            <tbody>
              {paginatedItems.length > 0 ? (
                paginatedItems.map((item, index) => (
                  <tr key={item.id}>
                        {dbKeys ? (
                          <>
                            {dbKeys.map((key) => <td key={key}>{item.raw?.[key] ?? "-"}</td>)}
                            <td><StatusBadge value={item.status} /></td>
                          </>
                        ) : showAllCategories ? (
                          allCategoryColumns.map((column) => {
                        let value = item[column.key];

                        if (column.key === "no") {
                          value = startIndex + index + 1;
                        } else if (column.key === "equipment") {
                          value =
                            item.equipment ||
                            item.ufr ||
                            item.olsUfrIsland;
                        } else if (column.key === "target") {
                          value = item.target || item.targetTrafo;
                        } else if (column.key === "scanDate") {
                          value = formatDate(item.scanDate);
                        }

                        return (
                          <td key={column.key}>
                            {column.key === "status" ? (
                            <StatusBadge value={item.status} />
                          ) : value !== null &&
                            value !== undefined &&
                            value !== "" ? (
                            value
                          ) : (
                            "-"
                          )}
                          </td>
                        );
                      })
                    ) : showMastertrip ? (
                      mastertripColumns.map((column) => (
                        <td key={column.key}>
                          {column.key === "no"
                          ? startIndex + index + 1
                          : column.key === "status"
                            ? <StatusBadge value={item.status} />
                            : item[column.key] || "-"}
                        </td>
                      ))
                    ) : showRelay ? (
                      relayColumns.map((column) => {
                        const value =
                          item[column.key] ??
                          (column.key === "ufr" ||
                          column.key === "olsUfrIsland"
                            ? item.equipment
                            : "");

                        return (
                          <td key={column.key}>
                            {column.key === "no"
                            ? startIndex + index + 1
                            : column.key === "status"
                              ? <StatusBadge value={item.status} />
                              : value || "-"}
                          </td>
                        );
                      })
                    ) : (
                      <>
                      <td>{startIndex + index + 1}</td>
                      <td>{item.category}</td>
                      <td>{item.gi}</td>
                      <td>{item.equipment || "-"}</td>
                      <td>{item.brand || "-"}</td>
                      <td>{item.type || "-"}</td>
                      <td>{item.serial || "-"}</td>
                      <td><StatusBadge value={item.status} /></td>
                    </>
                    )}

                    {showActions && (
                      <td>
                        <div className="inventory-actions">
                          {can.edit && (
                            <button
                              className="button secondary"
                              onClick={() => openEdit(item)}
                            >
                              Edit
                            </button>
                          )}

                          {can.delete && (
                            <button
                              className="button danger"
                              onClick={() => deleteData(item)}
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={
                      showAllCategories
                        ? allCategoryColumns.length +
                          (showActions ? 1 : 0)
                        : showMastertrip
                          ? mastertripColumns.length +
                            (showActions ? 1 : 0)
                          : showRelay
                            ? relayColumns.length +
                              (showActions ? 1 : 0)
                            : showActions
                              ? 9
                              : 8
                    }
                  >
                    <div className="empty-state">
                      <p>Belum ada data peralatan yang sesuai.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="pagination">
          <div className="pagination-info">
            Menampilkan {items.length === 0 ? 0 : startIndex + 1}
            {" - "}
            {Math.min(startIndex + rowsPerPage, items.length)}
            {" dari "}
            {items.length} data
          </div>

          <div className="pagination-buttons">
            <button
              className="page-nav"
              onClick={() =>
                setCurrentPage((prev) => Math.max(prev - 1, 1))
              }
              disabled={pageToShow === 1}
            >
              Sebelumnya
            </button>

            {Array.from(
              { length: totalPages },
              (_, index) => index + 1
            ).map((page) => (
              <button
                key={page}
                className={`page-number ${
                  pageToShow === page ? "active" : ""
                }`}
                onClick={() => setCurrentPage(page)}
              >
                {page}
              </button>
            ))}

            <button
              className="page-nav"
              onClick={() =>
                setCurrentPage((prev) =>
                  Math.min(prev + 1, totalPages)
                )
              }
              disabled={pageToShow === totalPages}
            >
              Selanjutnya
            </button>
          </div>
        </div>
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
          <div className="stat-icon purple">
            <LgIcon size={24}>
              <path d="M21 8l-9-5-9 5 9 5 9-5z" />
              <path d="M3 8v8l9 5 9-5V8" />
              <path d="M12 13v8" />
            </LgIcon>
          </div>
          <div>
            <p>Total Peralatan</p>
            <h2>{totalAssets}</h2>
            <span>Seluruh kategori</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon green">
            <LgIcon size={24}>
              <circle cx="12" cy="12" r="9" />
              <path d="M8 12.5l2.7 2.7L16 9.5" />
            </LgIcon>
          </div>
          <div>
            <p>In Service</p>
            <h2>{countStatus("IS")}</h2>
            <span>Peralatan beroperasi</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon orange">
            <LgIcon size={24}>
              <circle cx="11" cy="11" r="7" />
              <path d="M21 21l-4.3-4.3" />
            </LgIcon>
          </div>
          <div>
            <p>Perlu Pemeriksaan</p>
            <h2>{countStatus("PP")}</h2>
            <span>Status PP</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-icon red">
            <LgIcon size={24}>
              <circle cx="12" cy="12" r="9" />
              <path d="M12 8v5M12 16.5v.01" />
            </LgIcon>
          </div>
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
                      width: `${(item.total / maxCategory) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <div className="status-donut-wrap">
        <div
          className="status-donut"
          style={{
            background: `conic-gradient(
              #2ED3A0 0% ${statusPercentages.IS}%,
              #FFC107 ${statusPercentages.IS}% ${statusPercentages.IS + statusPercentages.PP}%,
              #FF6B6B ${statusPercentages.IS + statusPercentages.PP}% 100%
            )`,
          }}
        >
          <div className="status-donut-inner">
            <strong>{statusPercentages.IS.toFixed(1)}%</strong>
            <span>In Service</span>
          </div>
        </div>

        <div className="status-boxes">
        <h3 className="status-boxes-title">Status Persentase</h3>

        <div className="status-box" style={{ borderLeftColor: "#2ED3A0" }}>
          <span className="status-box-name">In Service</span>
          <strong>{statusPercentages.IS.toFixed(1)}%</strong>
          <small>{countStatus("IS")} unit</small>
        </div>

        <div className="status-box" style={{ borderLeftColor: "#FFC107" }}>
          <span className="status-box-name">Perlu Perhatian</span>
          <strong>{statusPercentages.PP.toFixed(1)}%</strong>
          <small>{countStatus("PP")} unit</small>
        </div>

        <div className="status-box" style={{ borderLeftColor: "#FF6B6B" }}>
          <span className="status-box-name">Out of Service</span>
          <strong>{statusPercentages.OOS.toFixed(1)}%</strong>
          <small>{countStatus("OOS")} unit</small>
        </div>
      </div>
      </div>
      </div>
      
      <section className="dashboard-panel">
      <div className="panel-heading">
        <div>
          <h2>Perlu Perhatian</h2>
          <p>
            {attentionItems.length} peralatan berstatus OOS atau PP.
          </p>
        </div>
      </div>

      {attentionItems.length > 0 ? (
        <div className="attention-list">
          {attentionItems.slice(0, 8).map((item) => (
            <div className="attention-item" key={item.id}>
              <StatusBadge value={item.status} />

              <div className="attention-info">
                <strong>{item.equipment || item.serial || "-"}</strong>
                <span>
                  {item.category} · {item.gi} · No Seri {item.serial}
                </span>
                {item.keterangan_kondisi && (
                  <small>{item.keterangan_kondisi}</small>
                )}
              </div>

              {can.edit && (
                <button
                  className="button secondary"
                  onClick={() => openEdit(item)}
                >
                  Edit
                </button>
              )}
            </div>
          ))}

          {attentionItems.length > 8 && (
            <button
              className="button secondary"
              onClick={() => {
                setSelectedStatus("OOS");
                setActive("Inventory");
              }}
            >
              Lihat semua di Inventory
            </button>
          )}
        </div>
      ) : (
        <p className="empty-state">Semua peralatan dalam kondisi baik.</p>
      )}
    </section>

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
              <span>
                <LgIcon size={20}>
                  <path d="M12 3l8 3v6c0 4.5-3.2 8-8 9-4.8-1-8-4.5-8-9V6z" />
                  <path d="M9 12l2.2 2.2L15.5 10" />
                </LgIcon>
              </span>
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

        {can.add && (
          <button className="button primary" onClick={openAdd}>
            + Tambah Peralatan
          </button>
        )}
      </div>

      <section className="inventory-panel">
        <div className="panel-heading">
          <div>
            <h2>Daftar Peralatan</h2>
            <p>Cari dan filter data dari seluruh kategori peralatan.</p>
          </div>

          <div className="export-buttons">
            <button onClick={() => exportExcel()}>
              Export Excel
            </button>

            <button onClick={() => exportPDF()}>
              Export PDF
            </button>
          </div>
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
            <strong>{statusTotal}</strong> data peralatan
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
                {can.manageCategory && (
        <form onSubmit={addCategory} className="category-form">
          <input
            type="text"
            value={newCategory}
            onChange={(event) => setNewCategory(event.target.value)}
            placeholder="Nama kategori baru, contoh: Relay Bay"
          />

          <select value={newJenis} onChange={(event) => setNewJenis(event.target.value)}>
            <option value="relay">Relay</option>
            <option value="mastertrip">Mastertrip</option>
          </select>

          <button
            type="submit"
            className="button primary"
            disabled={categoryLoading}
          >
            {categoryLoading ? "Menyimpan..." : "+ Tambah Kategori"}
          </button>
        </form>
      )}

        {categories.map((category, index) => (
          <div className="history-item" key={category}>
            <div>
              <strong>{index + 1}. {category}</strong>
              <p>
                {
                  equipmentData.filter(
                    (item) => item.category === category
                  ).length
                }{" "}
                data peralatan
              </p>
            </div>

                        <div className="inventory-actions">
              <button
                className="button secondary"
                onClick={() => {
                  setSelectedCategory(category);
                  setActive("Inventory");
                }}
              >
                Lihat Data
              </button>

              {can.manageCategory && !defaultCategories.includes(category) && (
                <>
                  <button
                    className="button secondary"
                    onClick={() => editCategory(category)}
                  >
                    Edit
                  </button>

                  <button
                    className="button danger"
                    onClick={() => deleteCategory(category)}
                  >
                    Hapus
                  </button>
                </>
              )}
            </div>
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
          <>
            {paginatedGIOptions.map((gi) => (
              <div className="history-item" key={gi}>
                <strong>{gi}</strong>
                <span>
                  {equipmentData.filter((item) => item.gi === gi).length}
                  {" "}peralatan
                </span>
              </div>
            ))}

            {/* Navigasi halaman GI */}
            <div className="pagination">
              <div className="pagination-info">
                Menampilkan{" "}
                {(giCurrentPage - 1) * giRowsPerPage + 1}
                {" - "}
                {Math.min(
                  giCurrentPage * giRowsPerPage,
                  giOptions.length
                )}
                {" dari "}
                {giOptions.length} Gardu Induk
              </div>

              <div className="pagination-buttons">
                <button
                  className="page-nav"
                  onClick={() =>
                    setGiCurrentPage((prev) => Math.max(prev - 1, 1))
                  }
                  disabled={giCurrentPage === 1}
                >
                  Sebelumnya
                </button>

                {Array.from(
                  { length: giTotalPages },
                  (_, index) => index + 1
                ).map((page) => (
                  <button
                    key={page}
                    className={`page-number ${
                      giCurrentPage === page ? "active" : ""
                    }`}
                    onClick={() => setGiCurrentPage(page)}
                  >
                    {page}
                  </button>
                ))}

                <button
                  className="page-nav"
                  onClick={() =>
                    setGiCurrentPage((prev) =>
                      Math.min(prev + 1, giTotalPages)
                    )
                  }
                  disabled={giCurrentPage === giTotalPages}
                >
                  Selanjutnya
                </button>
              </div>
            </div>
          </>
        ) : (
          <p className="empty-state">
            Belum ada data Gardu Induk.
          </p>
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
          onClick={() => exportExcel(reportData)}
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

    const renderHistory = () => {
    const keyword = historySearch.toLowerCase().trim();

    const filtered = history.filter((item) => {
      const tone = historyActions[item.action]?.tone;
      const matchAction = historyFilter === "Semua" || tone === historyFilter;
      const matchSearch = [item.equipment, item.gi, item.serial, item.category]
        .join(" ")
        .toLowerCase()
        .includes(keyword);
      return matchAction && matchSearch;
    });

    const groups = [];
    filtered.forEach((item) => {
      const key = dayKey(item.time);
      let group = groups[groups.length - 1];
      if (!group || group.key !== key) {
        group = { key, label: formatDayLabel(item.time), items: [] };
        groups.push(group);
      }
      group.items.push(item);
    });

    // status_id ditampilkan sebagai nama status (IS/PP/OOS)
    const displayValue = (field, value) => {
      if (value === null || value === undefined || value === "") return "-";
      if (field === "status_id") {
        const found = statusOptions.find(
          (s) => String(s.id_status) === String(value)
        );
        return found ? found.nama_status : value;
      }
      return value;
    };

    const filterOptions = [
      ["Semua", "Semua"],
      ["add", "Ditambah"],
      ["edit", "Diedit"],
      ["delete", "Dihapus"],
    ];

    return (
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

            {can.clearHistory && (
              <button
                className="history-clear"
                onClick={async () => {
                  if (
                    !(await askConfirm(
                      "Hapus seluruh riwayat aktivitas? Tindakan ini tidak bisa dibatalkan.",
                      "Hapus Riwayat"
                    ))
                  )
                    return;

                  try {
                    const response = await fetch(
                      "http://localhost:5001/api/riwayat",
                      { method: "DELETE", headers: authHeaders() }
                    );
                    if (!response.ok) throw new Error("Server menolak.");
                    setHistory([]);
                  } catch (err) {
                    showToast("Gagal menghapus riwayat: " + err.message);
                  }
                }}
              >
                Hapus Riwayat
              </button>
            )}
          </div>

          <div className="history-toolbar">
            <input
              type="search"
              aria-label="Cari riwayat"
              placeholder="Cari fungsi, GI, atau nomor seri..."
              value={historySearch}
              onChange={(event) => setHistorySearch(event.target.value)}
            />

            <div className="history-chips">
              {filterOptions.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={`history-chip ${
                  historyFilter === value ? "active" : ""
                }`}
                onClick={() => setHistoryFilter(value)}
              >
                {value !== "Semua" && <span className={`history-dot ${value}`} />}
                {label}
              </button>
            ))}
            </div>
          </div>

          {groups.length > 0 ? (
            groups.map((group) => (
              <div key={group.key}>
                <div className="history-day">
                  <h3>{group.label.title}</h3>
                  {group.label.sub && <span>{group.label.sub}</span>}
                </div>

                {group.items.map((item) => {
                  const meta = historyActions[item.action] || {
                    label: item.action,
                    tone: "edit",
                  };
                  const sameName =
                    String(item.user).toLowerCase() ===
                    String(item.role).toLowerCase();

                  return (
                    <div className="history-entry" key={item.id}>
                      <span className={`history-badge ${meta.tone}`}>
                        {meta.label}
                      </span>

                      <div className="history-body">
                        <strong>{item.equipment || item.serial || "-"}</strong>
                        <span className="history-meta">
                          {item.category} · {item.gi} · No Seri {item.serial}
                        </span>

                        {item.changes.length > 0 && (
                          <div className="history-changes">
                            {item.changes.map((change) => (
                              <div className="history-change" key={change.field}>
                                <span className="history-field">
                                  {fieldLabels[change.field] ||
                                    (change.field === "status_id"
                                      ? "Status"
                                      : change.field)}
                                </span>
                                <span className="history-from">
                                  {displayValue(change.field, change.from)}
                                </span>
                                <span aria-hidden="true">→</span>
                                <span className="history-to">
                                  {displayValue(change.field, change.to)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      <div className="history-side">
                        <strong>{formatTime(item.time)}</strong>
                        <span>
                          {sameName ? item.role : `${item.user} · ${item.role}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))
          ) : (
            <div className="empty-state">
              {history.length === 0
                ? "Belum terdapat riwayat aktivitas."
                : "Tidak ada riwayat yang cocok dengan filter."}
            </div>
          )}
        </section>
      </>
    );
  };

  // ==========================================
  // HALAMAN SETTINGS
  // ==========================================

    const renderSettings = () => {
  const settingsMenus = [
    "User",
    "Tema",
    "Database",
    "Autentikasi",
    "Sistem",
    ...(userRole === "admin" ? ["Manajemen User"] : []),
  ];

      const settingContent = {
        User: [
          { label: "Nama Pengguna", value: admin?.display_name || admin?.username || "-" },
          { label: "Username", value: admin?.username || "-" },
          { label: "Hak Akses", value: roleLabels[userRole] },
        ],
        Tema: [
          { label: "Tema Tampilan", value: "Botanical Spruce × Muted Cyan" },
          { label: "Mode Tampilan", value: "Light Mode" },
        ],
        Database: [
          { label: "Jenis Database", value: "PostgreSQL" },
          { label: "Backend API", value: error ? "Tidak terhubung" : "Terhubung" },
          { label: "Penyimpanan Data", value: "Database Server" },
        ],
        Autentikasi: [
          { label: "Status Login", value: admin ? "Aktif" : "Tidak aktif" },
          { label: "Jenis Akun", value: roleLabels[userRole] },
          { label: "Sesi Login", value: "Maksimal 8 jam" },
        ],
        Sistem: [
          { label: "Nama Aplikasi", value: "PROSIS – Asset Management System" },
          { label: "Versi Aplikasi", value: "Version 1.0.0" },
          { label: "Jumlah Kategori", value: `${categories.length} kategori peralatan` },
          { label: "Total Data Aset", value: `${totalAssets} data peralatan` },
        ],
      };

      return (
        <>
          <div className="page-heading">
            <div>
              <h1>Settings</h1>
              <p>Konfigurasi sistem dan informasi pengaturan PROSIS.</p>
            </div>
          </div>

          <section className="settings-layout">
            <div className="settings-sidebar">
              <div className="settings-brand">
                <span>ASSET MANAGEMENT</span>
                <span className="settings-brand-divider">/</span>
                <strong>PROSIS</strong>
              </div>

              <nav className="settings-nav">
                {settingsMenus.map((menu) => (
                  <button
                    key={menu}
                    type="button"
                    className={`settings-nav-item ${
                      settingsTab === menu ? "active" : ""
                    }`}
                    onClick={() => setSettingsTab(menu)}
                  >
                    {menu}
                  </button>
                ))}
              </nav>
            </div>

            <div className="settings-content">
  <div className="settings-content-heading">
    <h2>{settingsTab === "Manajemen User" ? "Manajemen User" : settingsTab}</h2>

    <p>
      {settingsTab === "User" && "Informasi akun administrator yang sedang digunakan."}
      {settingsTab === "Tema" && "Informasi tampilan visual aplikasi PROSIS."}
      {settingsTab === "Database" && "Informasi koneksi dan penyimpanan data aplikasi."}
      {settingsTab === "Autentikasi" && "Informasi keamanan dan sesi akun administrator."}
      {settingsTab === "Sistem" && "Informasi umum aplikasi dan data inventaris."}
      {settingsTab === "Manajemen User" && "Kelola akun pengguna aplikasi PROSIS."}
    </p>
  </div>

  {settingsTab === "Manajemen User" && userRole === "admin" ? (
    <div className="user-management">
      <div className="user-management-header">
        <h3>Daftar Pengguna</h3>

        <button
          className="btn-primary"
          onClick={() => {
            setShowUserForm(!showUserForm);
            resetUserForm();
          }}
        >
          {showUserForm ? "Tutup Form" : "+ Tambah User"}
        </button>
      </div>

      {showUserForm && (
        <form
          className="user-form"
          onSubmit={handleAddUser}
        >
          <div className="user-form-grid">
            <div>
              <label>Nama Lengkap</label>
              <input
                type="text"
                value={userForm.display_name}
                onChange={(e) =>
                  setUserForm({
                    ...userForm,
                    display_name: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label>Username</label>
              <input
                type="text"
                value={userForm.username}
                onChange={(e) =>
                  setUserForm({
                    ...userForm,
                    username: e.target.value,
                  })
                }
                required
              />
            </div>

            <div>
              <label>Password</label>
              <input
                type="password"
                value={userForm.password}
                onChange={(e) =>
                  setUserForm({
                    ...userForm,
                    password: e.target.value,
                  })
                }
                minLength={5}
                required={!editingUserId}
                placeholder={editingUserId ? "Kosongkan jika tidak diganti" : ""}
              />
            </div>

            <div>
              <label>Role</label>
              <select
                value={userForm.role}
                onChange={(e) =>
                  setUserForm({
                    ...userForm,
                    role: e.target.value,
                  })
                }
              >
                <option value="admin">Admin</option>
                <option value="petugas">Petugas</option>
                <option value="asmen">Asmen</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={userLoading}
          >
            {userLoading
              ? "Menyimpan..."
              : editingUserId
                ? "Simpan Perubahan"
                : "Simpan User"}
          </button>

          {userMessage && <p>{userMessage}</p>}
        </form>
      )}

      <div className="um-stats">
  {[
    ["Total Pengguna", users.length],
    ["Admin", users.filter((u) => normalizeRole(u.role) === "admin").length],
    ["Petugas", users.filter((u) => normalizeRole(u.role) === "petugas").length],
    ["Asisten Manager", users.filter((u) => normalizeRole(u.role) === "asmen").length],
  ].map(([label, jumlah]) => (
    <div className="um-stat" key={label}>
      <span>{label}</span>
      <strong>{jumlah}</strong>
    </div>
  ))}
</div>

<div className="user-table-wrapper">
  <table className="user-table">
    <colgroup>
      <col style={{ width: "70px" }} />
      <col />
      <col style={{ width: "20%" }} />
      <col style={{ width: "20%" }} />
      <col style={{ width: "200px" }} />
    </colgroup>
    <thead>
      <tr>
        <th>No</th>
        <th>Nama Lengkap</th>
        <th>Username</th>
        <th>Role</th>
        <th>Aksi</th>
      </tr>
    </thead>
    <tbody>
      {users.map((user, index) => (
        <tr key={user.id}>
          <td>{index + 1}</td>
          <td>
            <div className="um-person">
              <span className="um-avatar">
                {(user.display_name || user.username).charAt(0).toUpperCase()}
              </span>
              <strong>{user.display_name || "-"}</strong>
            </div>
          </td>
          <td>{user.username}</td>
          <td>
            <span className={`um-role ${normalizeRole(user.role)}`}>
              {roleLabels[normalizeRole(user.role)]}
            </span>
          </td>
          <td>
            <div className="inventory-actions">
              <button className="button secondary" onClick={() => openEditUser(user)}>
                Edit
              </button>
              {user.username !== admin.username && (
                <button className="button danger" onClick={() => deleteUser(user)}>
                  Hapus
                </button>
              )}
            </div>
          </td>
        </tr>
      ))}
      {users.length === 0 && (
        <tr>
          <td colSpan="5">Belum ada data pengguna.</td>
        </tr>
      )}
    </tbody>
  </table>
</div>
    </div>
  ) : settingsTab !== "Manajemen User" ? (
    <div className="settings-fields">
      {settingContent[settingsTab].map((item) => (
        <div className="settings-field" key={item.label}>
          <label>{item.label}</label>
          <div className="settings-value">{item.value}</div>
        </div>
      ))}
    </div>
  ) : null}
</div>
          </section>
        </>
      );
    };


  // ==========================================
  // TAMPILAN LOGIN JIKA BELUM MASUK
  // ==========================================

   if (!admin) {
    return (
      <div className="lg-page">
        <div className="lg-aurora lg-aurora-1" />
        <div className="lg-aurora lg-aurora-2" />
        <div className="lg-aurora lg-aurora-3" />
        <div className="lg-grid" />

        <div className="lg-shell">
          {/* ===== KIRI: BRANDING ===== */}
          <section className="lg-hero">
            <div className="lg-brand">
              <div className="lg-logo">P</div>
              <div>
                <strong>PROSIS</strong>
                <span>Asset Management System</span>
              </div>
            </div>

            <div className="lg-hero-body">
              <span className="lg-badge">
                <i />
                Sistem Proteksi Tenaga Listrik
              </span>

              <h1>
                Kelola peralatan proteksi <em>lebih terpantau</em>.
              </h1>

              <p>
                Pantau status, riwayat perubahan, dan laporan seluruh
                peralatan proteksi di setiap gardu induk dalam satu tempat.
              </p>
            </div>

            <svg
              className="lg-network"
              viewBox="0 0 520 220"
              aria-hidden="true"
            >
              {[
                "M40 150 L130 70",
                "M130 70 L230 120",
                "M230 120 L320 50",
                "M320 50 L410 110",
                "M410 110 L490 60",
                "M230 120 L340 170",
                "M340 170 L410 110",
                "M40 150 L200 190",
                "M200 190 L230 120",
              ].map((d, i) => (
                <path
                  key={d}
                  className="lg-line"
                  d={d}
                  style={{ animationDelay: `${i * 0.3}s` }}
                />
              ))}

              {[
                [40, 150],
                [130, 70],
                [230, 120],
                [320, 50],
                [410, 110],
                [490, 60],
                [200, 190],
                [340, 170],
              ].map(([x, y], i) => (
                <g key={`${x}-${y}`}>
                  <circle
                    className="lg-ring"
                    cx={x}
                    cy={y}
                    r="6"
                    style={{ animationDelay: `${i * 0.45}s` }}
                  />
                  <circle className="lg-node" cx={x} cy={y} r="4.5" />
                </g>
              ))}
            </svg>

            <div className="lg-chips">
              <div className="lg-chip">
                <b>IS · PP · OOS</b>
                <span>Status peralatan</span>
              </div>
              <div className="lg-chip">
                <b>Riwayat</b>
                <span>Setiap perubahan tercatat</span>
              </div>
              <div className="lg-chip">
                <b>Excel dan PDF</b>
                <span>Laporan siap unduh</span>
              </div>
            </div>
          </section>

          {/* ===== KANAN: FORM LOGIN ===== */}
          <section className="lg-panel">
            <div className="lg-card">
              <div className="lg-card-head">
                <span className="lg-eyebrow">SELAMAT DATANG</span>
                <h2>Masuk ke akun Anda</h2>
                <p>
                  Gunakan username dan password yang terdaftar untuk
                  melanjutkan.
                </p>
              </div>

              <form onSubmit={handleLogin}>
                <div className="lg-field">
                  <label htmlFor="login-username">Username</label>
                  <div className="lg-input">
                    <LgIcon>
                      <circle cx="12" cy="8" r="4" />
                      <path d="M4 21c0-4 3.6-7 8-7s8 3 8 7" />
                    </LgIcon>
                    <input
                      id="login-username"
                      type="text"
                      value={loginUsername}
                      onChange={(event) =>
                        setLoginUsername(event.target.value)
                      }
                      placeholder="Masukkan username"
                      autoComplete="username"
                      required
                    />
                  </div>
                </div>

                <div className="lg-field">
                  <label htmlFor="login-password">Password</label>
                  <div className="lg-input">
                    <LgIcon>
                      <rect x="4" y="11" width="16" height="10" rx="2.5" />
                      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                    </LgIcon>
                    <input
                      id="login-password"
                      type={showPassword ? "text" : "password"}
                      value={loginPassword}
                      onChange={(event) =>
                        setLoginPassword(event.target.value)
                      }
                      placeholder="Masukkan password"
                      autoComplete="current-password"
                      required
                    />
                    <button
                      type="button"
                      className="lg-eye"
                      onClick={() =>
                        setShowPassword((previous) => !previous)
                      }
                      aria-label={
                        showPassword
                          ? "Sembunyikan password"
                          : "Lihat password"
                      }
                    >
                      <LgIcon>
                        <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" />
                        <circle cx="12" cy="12" r="3" />
                        {showPassword && <path d="M3 3l18 18" />}
                      </LgIcon>
                    </button>
                  </div>
                </div>

                {loginError && (
                  <div className="lg-error" role="alert">
                    <LgIcon>
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 8v5M12 16.5v.01" />
                    </LgIcon>
                    {loginError}
                  </div>
                )}

                <button
                  type="submit"
                  className="lg-submit"
                  disabled={loginLoading}
                >
                  {loginLoading ? (
                    <>
                      <span className="lg-spinner" />
                      Memproses...
                    </>
                  ) : (
                    <>
                      Masuk ke Dashboard
                      <LgIcon>
                        <path d="M5 12h14M13 6l6 6-6 6" />
                      </LgIcon>
                    </>
                  )}
                </button>
              </form>

              <div className="lg-secure">
                <LgIcon size={15}>
                  <rect x="4" y="11" width="16" height="10" rx="2.5" />
                  <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                </LgIcon>
                Akses khusus pengguna terdaftar
              </div>

              <div className="lg-copy">
                © 2026 PROSIS Asset Management System
              </div>
            </div>
          </section>
        </div>
      </div>
    );
  }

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
          {visibleMenus.map((item) => (
            <button
              key={item}
              className={`nav-item ${
                active === item ? "active" : ""
              }`}
              onClick={() => setActive(item)}
            >
              <span className="nav-icon">{menuIcons[item]}</span>

              {item}
            </button>
          ))}
        </nav>

        <div className="sidebar-footer">
          <strong>Asset Management</strong>
          <span>Peralatan Sistem Proteksi</span>

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LgIcon size={18}>
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
            <path d="M16 17l5-5-5-5" />
            <path d="M21 12H9" />
          </LgIcon>
          Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">Pages / </span>
            <strong>{active}</strong>
          </div>

          <div className="topbar-user">
            <div className="user-avatar">
              {(admin.display_name || admin.username)
                .charAt(0)
                .toUpperCase()}
            </div>

            <div className="topbar-user-info">
              <strong>{admin.display_name || admin.username}</strong>
              <span>{roleLabels[userRole]}</span>
            </div>
          </div>
        </header>

        <div className="page-content">
          {loading ? (
            <div className="empty-state">
              Sedang mengambil data dari PostgreSQL...
            </div>
          ) : error ? (
            <div className="empty-state">
              Gagal memuat data: {error}
            </div>
          ) : (
            <>
              {active === "Dashboard" && renderDashboard()}
              {active === "Inventory" && renderInventory()}
              {active === "Master Data" && renderMasterData()}
              {active === "Update Asset" && renderUpdateAsset()}
              {active === "Report View" && renderReportView()}
              {active === "History" && renderHistory()}
              {active === "Settings" && renderSettings()}
            </>
          )}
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
                      <label>Fungsi</label>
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
                      <label>No Seri *</label>
                      <input name="serial" value={form.serial} onChange={handleFormChange} placeholder="Masukkan nomor seri" required />
                    </div>

                    <div className="form-group">
                      <label>Skema</label>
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

                  </>
                ) : (
                  <>
                    {/* FORM RELAY */}
                    <div className="form-group">
                      <label>Gardu Induk *</label>
                      <input
                        name="gi"
                        value={form.gi}
                        onChange={handleFormChange}
                        placeholder="Contoh: GI Ungaran"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>
                        {isRelayOLS(form.category)
                          ? "OLS/UFR/ISLAND"
                          : "OLS/UFR/ISLAND"}{" "}
                        *
                      </label>
                      <input
                        name={
                          isRelayOLS(form.category)
                            ? "olsUfrIsland"
                            : "ufr"
                        }
                        value={
                          isRelayOLS(form.category)
                            ? form.olsUfrIsland
                            : form.ufr
                        }
                        onChange={handleFormChange}
                        placeholder="Masukkan UFR"
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Merek</label>
                      <input name="brand" value={form.brand} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>Type</label>
                      <input name="type" value={form.type} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>No Seri *</label>
                      <input
                        name="serial"
                        value={form.serial}
                        onChange={handleFormChange}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Setting</label>
                      <input name="setting" value={form.setting} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>Rasio CT</label>
                      <input name="rasio_ct" value={form.rasio_ct} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>
                        {isRelayOLS(form.category) ? "BAY" : "Target"}
                      </label>
                      <input
                        name={isRelayOLS(form.category) ? "bay" : "target"}
                        value={
                          isRelayOLS(form.category) ? form.bay : form.target
                        }
                        onChange={handleFormChange}
                      />
                    </div>

                    <div className="form-group">
                      <label>Terpasang</label>
                      <input name="terpasang" value={form.terpasang} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>Scanning</label>
                      <input name="scanning" value={form.scanning} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>Rekom</label>
                      <input name="rekom" value={form.rekom} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>IP</label>
                      <input name="ip" value={form.ip} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>GPS</label>
                      <input name="gps" value={form.gps} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>DNP3 (0.4)</label>
                      <input name="dnp3_04" value={form.dnp3_04} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>DNP3 (.18)</label>
                      <input name="dnp3_18" value={form.dnp3_18} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>Heartbeat</label>
                      <input name="heartbeat" value={form.heartbeat} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>WD</label>
                      <input name="wd" value={form.wd} onChange={handleFormChange} />
                    </div>

                    <div className="form-group">
                      <label>Keterangan</label>
                      <textarea
                        name="keterangan"
                        value={form.keterangan}
                        onChange={handleFormChange}
                      />
                    </div>
                  </>
                )}

                {/* STATUS PERALATAN */}
                <div className="form-group">
                  <label>Status</label>
                  <select
                    name="status_id"
                    value={form.status_id}
                    onChange={handleFormChange}
                  >
                    <option value="">Pilih Status</option>
                    {statusOptions.map((status) => (
                      <option
                        key={status.id_status}
                        value={status.id_status}
                      >
                        {status.nama_status}
                      </option>
                    ))}
                  </select>
                </div>

                {/* KETERANGAN KONDISI */}
                <div className="form-group">
                  <label>Keterangan Kondisi</label>
                  <textarea
                    name="keterangan_kondisi"
                    value={form.keterangan_kondisi}
                    onChange={handleFormChange}
                    placeholder="Masukkan kondisi peralatan"
                  />
                </div>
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
      {confirmState && (
      <div
        className="modal-overlay"
        onClick={(event) => {
          if (event.target === event.currentTarget) closeConfirm(false);
        }}
      >
        <div className="confirm-dialog" role="alertdialog" aria-modal="true">
          <div className="confirm-icon">
            <LgIcon size={26}>
              <path d="M4 7h16" />
              <path d="M9 7V4h6v3" />
              <path d="M6 7l1 13h10l1-13" />
              <path d="M10 11v6M14 11v6" />
            </LgIcon>
          </div>

          <h3>Konfirmasi</h3>
          <p>{confirmState.message}</p>

          <div className="confirm-actions">
            <button
              type="button"
              className="button secondary"
              onClick={() => closeConfirm(false)}
            >
              Batal
            </button>
            <button
              type="button"
              className="button danger"
              onClick={() => closeConfirm(true)}
            >
              {confirmState.confirmLabel}
            </button>
          </div>
        </div>
      </div>
    )}
    {promptState && (
  <div
    className="modal-overlay"
    onClick={(event) => {
      if (event.target === event.currentTarget) closePrompt(null);
    }}
  >
    <form
      className="confirm-dialog prompt-dialog"
      onSubmit={(event) => {
        event.preventDefault();
        closePrompt(promptValue);
      }}
    >
      <div className="confirm-icon prompt-icon">
        <LgIcon size={26}>
          <path d="M4 20h4L19 9l-4-4L4 16v4z" />
          <path d="M13.5 6.5l4 4" />
        </LgIcon>
      </div>

      <h3>{promptState.title}</h3>

      <input
        type="text"
        autoFocus
        value={promptValue}
        onChange={(event) => setPromptValue(event.target.value)}
        onFocus={(event) => event.target.select()}
      />

      <div className="confirm-actions">
        <button
          type="button"
          className="button secondary"
          onClick={() => closePrompt(null)}
        >
          Batal
        </button>
        <button type="submit" className="button primary">
          {promptState.confirmLabel}
        </button>
      </div>
    </form>
  </div>
)}
      <div className="toast-container">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.type}`}>
            <span className="toast-icon">
              {toast.type === "success" ? "✓" : "!"}
            </span>
            {toast.message}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;