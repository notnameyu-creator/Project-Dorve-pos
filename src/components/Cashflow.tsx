import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { Cashflow, UserRole } from "../types";
import {
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
  Camera,
  CheckCircle,
  Plus,
  Search,
  Filter,
  CheckCircle2,
  Calendar,
  DollarSign,
  X
} from "lucide-react";

export const CashflowComp: React.FC = () => {
  const {
    cashflow,
    createCashflow,
    currentUser,
    activeBranch,
    updateProduct // using generic DB updates or Context actions
  } = useData();

  // Form states
  const [showAddModal, setShowAddModal] = useState(false);
  const [type, setType] = useState<"In" | "Out">("Out");
  const [amount, setAmount] = useState<number>(0);
  const [category, setCategory] = useState("Operasional");
  const [notes, setNotes] = useState("");
  const [photoProof, setPhotoProof] = useState<string>("");

  // Filters
  const [searchQuery, setSearchQuery] = useState("");
  const [filterType, setFilterType] = useState<string>("all");

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoProof(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!amount || !category || !notes) {
      alert("Harap isi semua kolom wajib!");
      return;
    }

    const payload = {
      type,
      amount: Number(amount),
      category,
      notes,
      photoProof: photoProof || undefined,
      approvedBy: (currentUser?.role === UserRole.SUPER_ADMIN || currentUser?.role === UserRole.OWNER || currentUser?.role === UserRole.ADMIN) 
        ? currentUser.name 
        : undefined // Needs approval if standard cashier
    };

    try {
      await createCashflow(payload);
      alert("Aliran kas berhasil dicatat!");
      setShowAddModal(false);
      resetForm();
    } catch (err) {
      console.error(err);
      alert("Gagal mencatat aliran kas!");
    }
  };

  const resetForm = () => {
    setAmount(0);
    setCategory("Operasional");
    setNotes("");
    setPhotoProof("");
    setType("Out");
  };

  const handleApprove = async (id: string) => {
    try {
      const { db } = await import("../lib/firebase");
      const { doc, updateDoc } = await import("firebase/firestore");
      await updateDoc(doc(db, "cashflow", id), { approvedBy: currentUser?.name || "Admin" });
      alert("Catatan kas berhasil disetujui!");
    } catch (err) {
      console.error(err);
      alert("Gagal menyetujui aliran kas!");
    }
  };

  // Filter list
  const filteredCashflow = cashflow.filter((cf) => {
    const matchSearch =
      cf.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      cf.notes.toLowerCase().includes(searchQuery.toLowerCase());
    const matchType = filterType === "all" ? true : cf.type === filterType;
    return matchSearch && matchType;
  });

  // KPI Calculations
  const totalIn = cashflow.filter(cf => cf.type === "In" && cf.approvedBy).reduce((acc, curr) => acc + curr.amount, 0);
  const totalOut = cashflow.filter(cf => cf.type === "Out" && cf.approvedBy).reduce((acc, curr) => acc + curr.amount, 0);
  const netCashflow = totalIn - totalOut;

  const categoriesIn = ["Setor Modal", "Pendapatan Lain", "Sisa Kas Kemarin", "Lain-lain"];
  const categoriesOut = ["Operasional", "Beli Suku Cadang", "Sewa Tempat", "Listrik & Internet", "Gaji Karyawan", "Lain-lain"];

  const canApprove =
    currentUser?.role === UserRole.SUPER_ADMIN ||
    currentUser?.role === UserRole.OWNER ||
    currentUser?.role === UserRole.ADMIN ||
    currentUser?.role === UserRole.KEPALA_CABANG;

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-amber-400" /> Aliran Kas Uang Masuk & Keluar
          </h2>
          <p className="text-xs text-gray-400">Pencatatan kas operasional toko, pembelian sparepart, pengeluaran darurat, beserta approval admin</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="bg-amber-400 hover:bg-amber-500 text-black font-extrabold px-5 py-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer self-start md:self-auto shadow-lg shadow-amber-400/10"
        >
          <Plus className="w-5 h-5" /> CATAT ALIRAN KAS
        </button>
      </div>

      {/* KPI Cards section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 font-sans">
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center text-xs text-gray-400 font-bold uppercase tracking-wider font-mono">
            <span>Uang Masuk (Disetujui)</span>
            <span className="p-2 bg-emerald-500/10 text-emerald-400 rounded-lg"><ArrowUpRight className="w-4 h-4" /></span>
          </div>
          <p className="text-xl font-black text-white mt-3">
            {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(totalIn)}
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center text-xs text-gray-400 font-bold uppercase tracking-wider font-mono">
            <span>Uang Keluar (Disetujui)</span>
            <span className="p-2 bg-red-500/10 text-red-400 rounded-lg"><ArrowDownRight className="w-4 h-4" /></span>
          </div>
          <p className="text-xl font-black text-white mt-3">
            {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(totalOut)}
          </p>
        </div>

        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm">
          <div className="flex justify-between items-center text-xs text-gray-400 font-bold uppercase tracking-wider font-mono">
            <span>Arus Kas Bersih (Net)</span>
            <span className={`p-2 rounded-lg ${netCashflow >= 0 ? "bg-emerald-500/10 text-emerald-400" : "bg-red-500/10 text-red-400"}`}><DollarSign className="w-4 h-4" /></span>
          </div>
          <p className={`text-xl font-black mt-3 ${netCashflow >= 0 ? "text-emerald-400" : "text-red-400"}`}>
            {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(netCashflow)}
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3 font-sans">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
          <input
            type="text"
            placeholder="Cari berdasarkan kategori atau keterangan pengeluaran..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400 transition"
          />
        </div>

        <div className="w-full md:w-48">
          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none"
          >
            <option value="all">Semua Jenis Kas</option>
            <option value="In">Uang Masuk (In)</option>
            <option value="Out">Uang Keluar (Out)</option>
          </select>
        </div>
      </div>

      {/* Cashflow List Grid */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs font-sans text-gray-300">
            <thead>
              <tr className="bg-gray-850 border-b border-gray-800 text-gray-400 font-bold uppercase text-[9px] tracking-wider">
                <th className="py-4.5 px-5">TANGGAL & WAKTU</th>
                <th className="py-4.5 px-5">ALIRAN</th>
                <th className="py-4.5 px-5">KATEGORI</th>
                <th className="py-4.5 px-5">KETERANGAN</th>
                <th className="py-4.5 px-5 text-right">NOMINAL</th>
                <th className="py-4.5 px-5">BUKTI FOTO</th>
                <th className="py-4.5 px-5">APPROVAL</th>
                <th className="py-4.5 px-5">AKSI</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800 font-medium">
              {filteredCashflow.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-gray-500 font-mono">
                    Belum ada riwayat aliran kas masuk atau keluar.
                  </td>
                </tr>
              ) : (
                filteredCashflow.map((cf) => (
                  <tr key={cf.id} className="hover:bg-gray-850/30 transition">
                    <td className="py-4 px-5 text-gray-400 font-mono">
                      {new Date(cf.createdAt).toLocaleString("id-ID")}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`px-2 py-0.5 rounded-full font-bold uppercase text-[8px] tracking-wider ${
                          cf.type === "In"
                            ? "bg-emerald-400/10 text-emerald-400 border border-emerald-400/20"
                            : "bg-red-400/10 text-red-400 border border-red-400/20"
                        }`}
                      >
                        {cf.type}
                      </span>
                    </td>
                    <td className="py-4 px-5 font-bold text-gray-200">
                      {cf.category}
                    </td>
                    <td className="py-4 px-5 max-w-[200px] truncate" title={cf.notes}>
                      {cf.notes}
                    </td>
                    <td className={`py-4 px-5 text-right font-black ${cf.type === "In" ? "text-emerald-400" : "text-red-400"}`}>
                      {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(cf.amount)}
                    </td>
                    <td className="py-4 px-5">
                      {cf.photoProof ? (
                        <a
                          href={cf.photoProof}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-amber-400 hover:underline flex items-center gap-1 text-[10px]"
                        >
                          <Camera className="w-3.5 h-3.5" /> Lihat Bukti
                        </a>
                      ) : (
                        <span className="text-gray-600 italic">No Photo</span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      {cf.approvedBy ? (
                        <span className="text-emerald-400 font-bold flex items-center gap-1 text-[10px]">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {cf.approvedBy}
                        </span>
                      ) : (
                        <span className="text-amber-500 font-bold flex items-center gap-1 text-[10px] animate-pulse">
                          MENUNGGU APPROVAL
                        </span>
                      )}
                    </td>
                    <td className="py-4 px-5">
                      {!cf.approvedBy && canApprove ? (
                        <button
                          onClick={() => handleApprove(cf.id)}
                          className="px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 text-black font-extrabold rounded-lg text-[9px] transition cursor-pointer shadow"
                        >
                          SETUJUI
                        </button>
                      ) : (
                        <span className="text-gray-500">-</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Aliran Kas Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-white text-lg mb-4 border-b border-gray-800 pb-3 flex items-center gap-1.5">
              <Plus className="w-5 h-5 text-amber-400" /> Catat Kas Aliran Toko
            </h3>

            <form onSubmit={handleSubmit} className="space-y-4 font-sans">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">JENIS ARUS KAS</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setType("In");
                      setCategory("Setor Modal");
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                      type === "In"
                        ? "bg-emerald-400 border-emerald-400 text-black shadow-md shadow-emerald-400/10"
                        : "bg-gray-800 border-gray-700 text-gray-400 hover:text-white"
                    }`}
                  >
                    UANG MASUK (IN)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setType("Out");
                      setCategory("Operasional");
                    }}
                    className={`py-2 rounded-xl text-xs font-bold border transition cursor-pointer text-center ${
                      type === "Out"
                        ? "bg-red-400 border-red-400 text-black shadow-md shadow-red-400/10"
                        : "bg-gray-800 border-gray-700 text-gray-400 hover:text-white"
                    }`}
                  >
                    UANG KELUAR (OUT)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NOMINAL (RP) *</label>
                  <input
                    type="number"
                    required
                    value={amount || ""}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                    placeholder="0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">KATEGORI *</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    {type === "In"
                      ? categoriesIn.map((c, i) => (
                          <option key={i} value={c}>{c}</option>
                        ))
                      : categoriesOut.map((c, i) => (
                          <option key={i} value={c}>{c}</option>
                        ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">KETERANGAN / NOTES *</label>
                <textarea
                  required
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Keterangan pengeluaran / pendapatan..."
                  rows={2}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none resize-none"
                />
              </div>

              <div className="space-y-1 bg-gray-850 p-3 rounded-xl border border-gray-800">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono block mb-1">
                  <Camera className="inline w-3.5 h-3.5 text-amber-400 mr-1" /> UPLOAD FOTO BUKTI (NOTA / KWITANSI)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="text-xs text-gray-400 cursor-pointer"
                />
                {photoProof && (
                  <div className="mt-2 text-center">
                    <img
                      src={photoProof}
                      alt="Proof"
                      className="inline-block max-h-24 rounded border border-gray-700 object-cover"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl shadow-lg transition text-center"
              >
                SIMPAN ALIRAN KAS
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
