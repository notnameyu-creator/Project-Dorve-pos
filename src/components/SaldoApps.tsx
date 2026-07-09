import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { AppBalance, AppMutation } from "../types";
import { Wallet, AlertCircle, History, Edit, ArrowUpRight, ArrowDownRight, RefreshCw, X, Plus } from "lucide-react";

export const SaldoApps: React.FC = () => {
  const {
    appBalances,
    appMutations,
    adjustAppBalance,
    currentUser
  } = useData();

  // Selected App for detail mutational viewer
  const [selectedAppId, setSelectedAppId] = useState<string>("");
  
  // Adjustment modal states
  const [showAdjustModal, setShowAdjustModal] = useState(false);
  const [targetApp, setTargetApp] = useState<AppBalance | null>(null);
  const [newBalance, setNewBalance] = useState<number>(0);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  // Set first app as selected by default if none
  React.useEffect(() => {
    if (appBalances.length > 0 && !selectedAppId) {
      setSelectedAppId(appBalances[0].id);
    }
  }, [appBalances, selectedAppId]);

  const handleAdjustSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetApp || !reason.trim()) {
      alert("Harap lengkapi alasan penyesuaian saldo!");
      return;
    }

    setLoading(true);
    try {
      await adjustAppBalance(targetApp.id, targetApp.name, Number(newBalance), reason);
      alert(`Saldo ${targetApp.name} berhasil diperbarui!`);
      setShowAdjustModal(false);
      setReason("");
    } catch (err) {
      console.error(err);
      alert("Gagal melakukan penyesuaian saldo!");
    } finally {
      setLoading(false);
    }
  };

  const selectedApp = appBalances.find(a => a.id === selectedAppId);
  const selectedMutations = appMutations.filter(m => m.appId === selectedAppId);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: 12 Apps Cards Grid (cols-7) */}
      <div className="lg:col-span-7 space-y-6">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Wallet className="w-6 h-6 text-amber-400" /> Saldo & Akun Aplikasi Transaksi
          </h2>
          <p className="text-xs text-gray-400">Monitoring saldo 12 aplikasi transaksional mitra BRILink dan merchant secara real-time</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 font-sans">
          {appBalances.map((app) => {
            const isLow = app.balance < 1500000;
            const isChosen = selectedAppId === app.id;
            
            return (
              <div
                key={app.id}
                onClick={() => setSelectedAppId(app.id)}
                className={`p-5 rounded-2xl border transition cursor-pointer flex flex-col justify-between relative select-none ${
                  isChosen
                    ? "bg-gray-850 border-amber-400 shadow-md shadow-amber-400/5"
                    : isLow
                    ? "bg-red-950/10 border-red-500/30 hover:border-red-500/50"
                    : "bg-gray-900 border-gray-800 hover:border-gray-700"
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className={`text-xs font-black ${isLow ? "text-red-400" : "text-gray-300"}`}>
                    {app.name}
                  </span>
                  {isLow ? (
                    <span className="text-[9px] px-2 py-0.5 bg-red-900 text-red-200 rounded-full font-bold flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" /> SALDO MINIM
                    </span>
                  ) : (
                    <span className="text-[9px] px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded-full font-bold">
                      AMAN
                    </span>
                  )}
                </div>

                <div className="mt-4">
                  <span className="text-[10px] text-gray-500 font-mono block">SALDO AKTIF</span>
                  <p className={`text-xl font-black mt-0.5 font-mono ${isLow ? "text-red-400" : "text-white"}`}>
                    {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(app.balance)}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-gray-800/80 flex justify-between items-center text-[10px] text-gray-400">
                  <span>Recon: {app.lastReconciled}</span>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setTargetApp(app);
                      setNewBalance(app.balance);
                      setShowAdjustModal(true);
                    }}
                    className="text-amber-400 hover:underline flex items-center gap-1 font-bold cursor-pointer"
                  >
                    <Edit className="w-3 h-3" /> PENYESUAIAN
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: Mutational History and Detail (cols-5) */}
      <div className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex flex-col gap-6 sticky top-6">
        {selectedApp ? (
          <div>
            <div className="border-b border-gray-800 pb-3 mb-4">
              <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">Daftar Mutasi Rekening</span>
              <h3 className="font-extrabold text-white text-lg mt-0.5">{selectedApp.name}</h3>
              <p className="text-xs text-gray-400 mt-1 font-mono">
                Saldo Saat Ini: <strong className="text-white">Rp {selectedApp.balance.toLocaleString("id-ID")}</strong>
              </p>
            </div>

            <div className="space-y-3.5 overflow-y-auto max-h-[calc(100vh-250px)] pr-1 font-sans">
              {selectedMutations.length === 0 ? (
                <div className="text-center py-16 text-gray-500 font-mono text-xs">
                  Tidak ada riwayat mutasi untuk aplikasi ini.
                </div>
              ) : (
                selectedMutations.map((mut) => (
                  <div
                    key={mut.id}
                    className="p-3 bg-gray-850/50 rounded-xl border border-gray-800 text-xs flex justify-between items-start gap-3"
                  >
                    <div className="space-y-1">
                      <p className="font-bold text-gray-200 leading-tight">{mut.description}</p>
                      <span className="text-[10px] text-gray-500 font-mono block">
                        {new Date(mut.createdAt).toLocaleString("id-ID")}
                      </span>
                    </div>

                    <div className="text-right shrink-0">
                      <span
                        className={`font-mono font-black text-xs ${
                          mut.type === "In"
                            ? "text-emerald-400"
                            : mut.type === "Out"
                            ? "text-red-400"
                            : "text-amber-400"
                        }`}
                      >
                        {mut.type === "In" ? "+" : mut.type === "Out" ? "-" : "ADJ"} Rp {mut.amount.toLocaleString("id-ID")}
                      </span>
                      <span className="text-[9px] text-gray-500 block uppercase font-mono font-bold mt-1">{mut.type}</span>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-16 text-gray-500 font-mono text-xs">
            Pilih aplikasi di sebelah kiri untuk melihat mutasi lengkap.
          </div>
        )}
      </div>

      {/* Adjust / Top Up Balance Modal */}
      {showAdjustModal && targetApp && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => {
                setShowAdjustModal(false);
                setTargetApp(null);
              }}
              className="absolute right-4 top-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-white text-lg mb-4 border-b border-gray-800 pb-3 flex items-center gap-1.5">
              <RefreshCw className="w-5 h-5 text-amber-400" />
              Penyesuaian Saldo: {targetApp.name}
            </h3>

            <form onSubmit={handleAdjustSubmit} className="space-y-4 font-sans">
              <div className="bg-gray-850 p-4 rounded-xl border border-gray-800 text-xs text-gray-400 space-y-1">
                <p>Saldo digital saat ini di sistem: <strong className="text-white font-mono">Rp {targetApp.balance.toLocaleString("id-ID")}</strong></p>
                <p className="text-[10px] text-gray-500 leading-relaxed">* Gunakan modul ini apabila terjadi Top Up manual oleh admin, pengisian deposit bank, atau rekonsiliasi selisih mutasi harian.</p>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">SALDO YANG BARU / SEBENARNYA (RP) *</label>
                <input
                  type="number"
                  required
                  value={newBalance || ""}
                  onChange={(e) => setNewBalance(Number(e.target.value))}
                  placeholder="Isi nominal saldo terbaru"
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">ALASAN PENYESUAIAN SALDO *</label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Contoh: Isi deposit bank BCA, perbaikan selisih bank mandiri..."
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowAdjustModal(false);
                    setTargetApp(null);
                  }}
                  className="flex-1 bg-gray-850 hover:bg-gray-800 text-white font-bold py-3 rounded-xl transition cursor-pointer text-center"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer text-center shadow-lg shadow-amber-400/10"
                >
                  SIMPAN SALDO BARU
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
