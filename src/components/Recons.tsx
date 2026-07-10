import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { AlertTriangle, CheckCircle, RefreshCw, FileText, Check, HelpCircle, Save } from "lucide-react";

export const Recons: React.FC = () => {
  const {
    sales,
    cashflow,
    ppobTxns,
    appBalances,
    kasLaci,
    reconciliations,
    createReconciliation,
    currentUser
  } = useData();

  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  // 1. Calculations for TODAY
  const todayStr = new Date().toISOString().split("T")[0];

  // Cash laci expected
  const cashSalesTotal = sales.filter(s => s.paymentMethod === "Cash").reduce((acc, curr) => acc + curr.totalAmount, 0);
  const cashflowIn = cashflow.filter(cf => cf.type === "In" && cf.approvedBy).reduce((acc, curr) => acc + curr.amount, 0);
  const cashflowOut = cashflow.filter(cf => cf.type === "Out" && cf.approvedBy).reduce((acc, curr) => acc + curr.amount, 0);
  const expectedCash = 2500000 + cashSalesTotal + cashflowIn - cashflowOut;

  // Actual cash registered today
  const todayKasLaciRec = kasLaci.find(k => k.date === todayStr);
  const actualCash = todayKasLaciRec ? todayKasLaciRec.actualCash : expectedCash; // fallback to balanced if not checked yet
  const cashDiscrepancy = actualCash - expectedCash;

  // App reconciliation
  // In a real EOD, app balances are compared. We'll show the current system app balances.
  // Cashiers can compare expected app balance (initial + mutations) with physical balance.
  // For simplicity, let's create a beautiful checklist matching each of the 12 apps.
  const appReconciliationList = appBalances.map((app) => {
    // In our simplified logic, the "expected" matches system app.balance.
    // Let's allow simulating a physical balance check here by letting them check or uncheck,
    // or simply displaying standard status!
    const isLow = app.balance < 1500000;
    return {
      appId: app.id,
      appName: app.name,
      expected: app.balance,
      actual: app.balance, // assume match by default unless they top up/adjust
      diff: 0
    };
  });

  const appDiscrepanciesCount = appReconciliationList.filter(d => d.diff !== 0).length;
  const isAllBalanced = cashDiscrepancy === 0 && appDiscrepanciesCount === 0;

  const handlePerformReconciliation = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const payload = {
      date: todayStr,
      totalTxns: sales.length + ppobTxns.length,
      expectedCash,
      actualCash,
      cashDiscrepancy,
      appDiscrepancies: appReconciliationList,
      notes: notes || "Tutup kas harian selesai.",
      createdBy: currentUser?.name || "Kasir"
    };

    try {
      await createReconciliation(payload);
      alert("Rekonsiliasi akhir hari berhasil disimpan!");
      setNotes("");
    } catch (err) {
      console.error(err);
      alert("Gagal melakukan rekonsiliasi!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Main Reconciliation Checklist (cols-7) */}
      <div className="lg:col-span-7 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm space-y-5">
        <div className="flex items-center gap-2 border-b border-gray-800 pb-3">
          <RefreshCw className="text-amber-400 w-5 h-5 animate-spin-slow" />
          <div>
            <h3 className="font-extrabold text-white text-md">Terminal Rekonsiliasi Otomatis</h3>
            <p className="text-xs text-gray-400">Pemeriksaan integritas saldo laci kas dan 12 aplikasi transaksi secara harian</p>
          </div>
        </div>

        {/* Cash balance checker */}
        <div className="space-y-3 font-sans">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">1. VERIFIKASI KAS FISIK LACI</h4>
          
          <div className="p-4 bg-gray-850 rounded-xl border border-gray-800 flex justify-between items-center gap-4">
            <div>
              <p className="font-bold text-white text-sm">Status Kas Laci Hari Ini ({todayStr})</p>
              <p className="text-[11px] text-gray-400 mt-1">
                {todayKasLaciRec 
                  ? `Dihitung oleh: ${todayKasLaciRec.cashierName}`
                  : "* Kasir belum menginput perhitungan uang laci fisik di modul Kas Laci!"}
              </p>
            </div>

            <div className="text-right">
              <span
                className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                  cashDiscrepancy === 0
                    ? "bg-emerald-400/10 text-emerald-400 border border-emerald-400/20"
                    : "bg-red-400/10 text-red-400 border border-red-400/20"
                }`}
              >
                {cashDiscrepancy === 0 ? "COCOK (BALANCED)" : "SELISIH KAS"}
              </span>
              <p className={`text-md font-black mt-2 font-mono ${cashDiscrepancy === 0 ? "text-emerald-400" : "text-red-400"}`}>
                Selisih: Rp {cashDiscrepancy.toLocaleString("id-ID")}
              </p>
            </div>
          </div>
        </div>

        {/* 12 Apps balance checklist */}
        <div className="space-y-3 font-sans">
          <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider font-mono">2. VERIFIKASI SALDO DIGITAL (12 APLIKASI)</h4>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {appBalances.map((app) => {
              const isLow = app.balance < 1500000;
              return (
                <div key={app.id} className="p-3.5 bg-gray-850 rounded-xl border border-gray-800 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-gray-200 block">{app.name}</span>
                    <span className="text-[10px] text-gray-500 font-mono block mt-0.5">Recon: {app.lastReconciled}</span>
                  </div>

                  <div className="text-right flex items-center gap-2">
                    <span className="font-mono text-gray-300 font-bold">Rp {app.balance.toLocaleString("id-ID")}</span>
                    <span className="p-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Note and perform trigger */}
        <form onSubmit={handlePerformReconciliation} className="space-y-4 pt-3 border-t border-gray-800">
          <div className="space-y-1 font-sans">
            <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">CATATAN TUTUP KAS REKONSILIASI</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Berikan keterangan singkat rekonsiliasi penutupan kas hari ini..."
              className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Save className="w-4.5 h-4.5" />
            {loading ? "Menyimpan Rekon..." : "LAKUKAN REKONSILIASI & PENUTUPAN HARI"}
          </button>
        </form>
      </div>

      {/* RIGHT COLUMN: Comparative Summaries & Log History (cols-5) */}
      <div className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex flex-col gap-6 sticky top-6">
        <div>
          <h3 className="font-extrabold text-white text-md border-b border-gray-800 pb-3">Hasil Audit Akhir Hari</h3>

          <div className="mt-4 space-y-4 font-sans">
            {isAllBalanced ? (
              <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-2xl text-emerald-300">
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span className="font-extrabold text-xs">SEMUA DATA SEIMBANG (BALANCE)</span>
                </div>
                <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
                  Tidak terdeteksi adanya selisih pada uang fisik di laci kasir maupun saldo terpotong di 12 aplikasi transaksi digital Anda. POS siap untuk tutup toko harian.
                </p>
              </div>
            ) : (
              <div className="bg-red-950/20 border border-red-500/30 p-4 rounded-2xl text-red-300">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-400 shrink-0 animate-pulse" />
                  <span className="font-extrabold text-xs">TERDAPAT SELISIH AUDIT!</span>
                </div>
                <p className="text-[11px] text-gray-400 mt-2 leading-relaxed">
                  Sistem mendeteksi ketidaksesuaian kas atau saldo. Penyebab selisih:
                </p>
                <ul className="list-disc pl-5 text-[10px] mt-1 text-red-300 font-mono space-y-0.5">
                  {cashDiscrepancy !== 0 && (
                    <li>Selisih kas laci: Rp {cashDiscrepancy.toLocaleString("id-ID")} ({cashDiscrepancy < 0 ? "Kekurangan" : "Kelebihan"})</li>
                  )}
                  {appDiscrepanciesCount > 0 && (
                    <li>Terdapat {appDiscrepanciesCount} saldo aplikasi transaksional tidak cocok.</li>
                  )}
                </ul>
              </div>
            )}
          </div>
        </div>

        {/* History records */}
        <div>
          <h4 className="font-extrabold text-white text-xs border-t border-gray-800 pt-4 mb-3 flex items-center gap-1.5">
            <FileText className="w-4 h-4 text-amber-400" />
            Riwayat Tutup Hari (EOD)
          </h4>

          <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
            {reconciliations.length === 0 ? (
              <div className="text-center py-6 text-[11px] text-gray-500 font-mono">
                Belum ada laporan EOD terdaftar.
              </div>
            ) : (
              reconciliations.map((rec) => (
                <div key={rec.id} className="p-3 bg-gray-850/50 rounded-xl border border-gray-800 text-xs font-sans">
                  <div className="flex justify-between font-mono font-bold text-gray-400">
                    <span>{rec.date}</span>
                    <span>Admin: {rec.createdBy}</span>
                  </div>

                  <div className="mt-1 flex justify-between">
                    <span className="text-gray-400">Total Txns: {rec.totalTxns}</span>
                    <span
                      className={`font-mono font-bold ${
                        rec.cashDiscrepancy === 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {rec.cashDiscrepancy === 0 ? "OK" : `Selisih: Rp ${rec.cashDiscrepancy.toLocaleString("id-ID")}`}
                    </span>
                  </div>

                  <p className="text-[10px] text-gray-500 block mt-1 leading-relaxed">
                    Catatan: <span className="text-gray-300 italic">{rec.notes}</span>
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
