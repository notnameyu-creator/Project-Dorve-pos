import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { Coins, AlertTriangle, CheckCircle, Calculator, History, Save, Info } from "lucide-react";

export const KasLaci: React.FC = () => {
  const {
    sales,
    cashflow,
    kasLaci,
    createKasLaci,
    currentUser,
    activeBranch
  } = useData();

  // Denominations state
  const [denominations, setDenominations] = useState({
    "100000": 0,
    "50000": 0,
    "20000": 0,
    "10000": 0,
    "5000": 0,
    "2000": 0,
    "1000": 0,
    "500": 0,
    "200": 0,
    "100": 0
  });

  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);

  // 1. Calculate EXPECTED cash balance in drawer
  // Formula: Modal Awal (2.500.000) + Cash Sales + Cashflow In - Cashflow Out
  const cashSalesTotal = sales.filter(s => s.paymentMethod === "Cash").reduce((acc, curr) => acc + curr.totalAmount, 0);
  const cashflowIn = cashflow.filter(cf => cf.type === "In" && cf.approvedBy).reduce((acc, curr) => acc + curr.amount, 0);
  const cashflowOut = cashflow.filter(cf => cf.type === "Out" && cf.approvedBy).reduce((acc, curr) => acc + curr.amount, 0);
  const expectedCash = 2500000 + cashSalesTotal + cashflowIn - cashflowOut;

  // 2. Calculate ACTUAL cash input by cashier
  const denominationValues = {
    "100000": 100000,
    "50000": 50000,
    "20000": 20000,
    "10000": 10000,
    "5000": 5000,
    "2000": 2000,
    "1000": 1000,
    "500": 500,
    "200": 200,
    "100": 100
  };

  const actualCash = Object.keys(denominations).reduce((acc, key) => {
    const qty = denominations[key as keyof typeof denominations] || 0;
    const val = denominationValues[key as keyof typeof denominationValues];
    return acc + qty * val;
  }, 0);

  // 3. Difference (Discrepancy)
  const discrepancy = actualCash - expectedCash;
  const hasDiscrepancy = discrepancy !== 0;

  const handleQtyChange = (key: keyof typeof denominations, val: string) => {
    const qty = Math.max(0, parseInt(val) || 0);
    setDenominations({ ...denominations, [key]: qty });
  };

  const handleSaveCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hasDiscrepancy && !reason.trim()) {
      alert("Wajib mengisi alasan selisih kas laci!");
      return;
    }

    setLoading(true);

    const record = {
      date: new Date().toISOString().split("T")[0],
      cashierId: currentUser?.id || "unknown",
      cashierName: currentUser?.name || "Kasir",
      expectedCash,
      actualCash,
      discrepancy,
      reason: hasDiscrepancy ? reason : "Cocok / Balance",
      denominations
    };

    try {
      await createKasLaci(record);
      alert("Pencatatan kas laci berhasil disimpan!");
      // Reset input quantities
      setDenominations({
        "100000": 0,
        "50000": 0,
        "20000": 0,
        "10000": 0,
        "5000": 0,
        "2000": 0,
        "1000": 0,
        "500": 0,
        "200": 0,
        "100": 0
      });
      setReason("");
    } catch (err) {
      console.error(err);
      alert("Gagal mencatat kas laci!");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Denomination Input Table (cols-7) */}
      <div className="lg:col-span-7 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex items-center gap-2 border-b border-gray-800 pb-3 mb-2">
          <Calculator className="w-5 h-5 text-amber-400" />
          <div>
            <h3 className="font-extrabold text-white text-md">Kalkulator Kas Fisik</h3>
            <p className="text-xs text-gray-400">Hitung lembar dan koin uang fisik di laci kasir</p>
          </div>
        </div>

        <form onSubmit={handleSaveCheck} className="space-y-4 font-sans">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Split denominations for easy dual-col display */}
            <div className="space-y-3">
              {(["100000", "50000", "20000", "10000", "5000"] as const).map((key) => (
                <div key={key} className="flex items-center justify-between p-3.5 bg-gray-850 border border-gray-800 rounded-xl gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[10px] bg-amber-400/10 text-amber-300 font-extrabold font-mono rounded px-2 py-1">
                      Rp {parseInt(key).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={denominations[key] || ""}
                      onChange={(e) => handleQtyChange(key, e.target.value)}
                      placeholder="0"
                      className="w-16 bg-gray-800 border border-gray-700 rounded-lg py-1.5 text-xs text-center font-bold text-white focus:outline-none focus:border-amber-400"
                    />
                    <span className="text-xs text-gray-500 font-mono">lbr</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              {(["2000", "1000", "500", "200", "100"] as const).map((key) => (
                <div key={key} className="flex items-center justify-between p-3.5 bg-gray-850 border border-gray-800 rounded-xl gap-4">
                  <div className="flex items-center gap-2.5">
                    <span className="text-[10px] bg-gray-800 border border-gray-750 text-gray-300 font-bold font-mono rounded px-2 py-1">
                      Rp {parseInt(key).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      value={denominations[key] || ""}
                      onChange={(e) => handleQtyChange(key, e.target.value)}
                      placeholder="0"
                      className="w-16 bg-gray-800 border border-gray-700 rounded-lg py-1.5 text-xs text-center font-bold text-white focus:outline-none focus:border-amber-400"
                    />
                    <span className="text-xs text-gray-500 font-mono">pcs</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* mandatory reason field if discrepancy */}
          {hasDiscrepancy && (
            <div className="bg-red-950/20 border border-red-500/30 p-4 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-red-300">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <span>Selisih Kas Terdeteksi! Mohon Berikan Penjelasan:</span>
              </div>
              <input
                type="text"
                required
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Alasan selisih (Contoh: Lupa input pengeluaran bensin, salah kembali...)"
                className="w-full bg-gray-800 border border-red-500/40 rounded-xl px-3 py-2 text-sm text-white placeholder-red-400/40 focus:outline-none focus:border-red-400 transition"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-400 hover:bg-amber-500 disabled:bg-gray-700 text-black font-extrabold py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
          >
            <Save className="w-4.5 h-4.5" />
            {loading ? "Menyimpan Catatan..." : "SIMPAN REKONSILIASI KAS LACI"}
          </button>
        </form>
      </div>

      {/* RIGHT COLUMN: Comparative Analysis & Logs (cols-5) */}
      <div className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex flex-col gap-6 sticky top-6">
        {/* Expected vs Actual cash meter */}
        <div className="space-y-4">
          <h3 className="font-extrabold text-white text-md border-b border-gray-800 pb-3">Perbandingan Kas Laci</h3>

          <div className="space-y-3.5 font-sans">
            <div className="bg-gray-850 p-4 rounded-2xl border border-gray-800">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">SALDO KAS SEHARUSNYA</span>
              <p className="text-xl font-black text-white mt-1">
                {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(expectedCash)}
              </p>
              <div className="text-[10px] text-gray-400 font-mono space-y-0.5 mt-2.5">
                <p>Modal Laci: Rp 2.500.000</p>
                <p>Penjualan Tunai: +Rp {cashSalesTotal.toLocaleString("id-ID")}</p>
                <p>Aliran Kas In/Out: +Rp {cashflowIn.toLocaleString("id-ID")} / -Rp {cashflowOut.toLocaleString("id-ID")}</p>
              </div>
            </div>

            <div className="bg-gray-850 p-4 rounded-2xl border border-gray-800">
              <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">SALDO FISIK TERHITUNG</span>
              <p className="text-xl font-black text-amber-400 mt-1">
                {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(actualCash)}
              </p>
              <p className="text-[10px] text-gray-400 mt-2">
                Terdiri dari penjumlahan lembar / koin yang Anda masukkan.
              </p>
            </div>

            {/* Mismatch indicator */}
            {hasDiscrepancy ? (
              <div className="bg-red-950/20 border border-red-500/40 p-4 rounded-2xl text-red-300">
                <span className="text-[10px] font-bold uppercase tracking-wider font-mono">SELISIH KAS (SELISIH)</span>
                <p className="text-xl font-black text-red-400 mt-1">
                  {new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(discrepancy)}
                </p>
                <p className="text-[10px] text-gray-400 mt-2 font-mono leading-relaxed">
                  {discrepancy < 0
                    ? "* Terjadi KEKURANGAN UANG FISIK di laci kasir! Alasan selisih wajib disimpan."
                    : "* Terjadi KELEBIHAN UANG FISIK di laci kasir! Alasan selisih wajib disimpan."}
                </p>
              </div>
            ) : (
              <div className="bg-emerald-950/20 border border-emerald-500/30 p-4 rounded-2xl text-emerald-400 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <p className="font-extrabold text-xs">KAS COCOK & SEIMBANG!</p>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-mono">Saldo fisik persis sama dengan pencatatan digital.</p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Historial cash discrepancies list */}
        <div>
          <h4 className="font-extrabold text-white text-xs border-t border-gray-800 pt-4 mb-3 flex items-center gap-1.5">
            <History className="w-4 h-4 text-amber-400" />
            Histori Tutup Kas Laci
          </h4>

          <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
            {kasLaci.length === 0 ? (
              <div className="text-center py-6 text-[11px] text-gray-500 font-mono">
                Belum ada histori kas laci.
              </div>
            ) : (
              kasLaci.map((rec) => (
                <div key={rec.id} className="p-3 bg-gray-850/50 rounded-xl border border-gray-800 text-xs">
                  <div className="flex justify-between font-mono font-bold text-gray-400">
                    <span>{rec.date}</span>
                    <span>Kasir: {rec.cashierName}</span>
                  </div>

                  <div className="mt-1 flex justify-between font-sans">
                    <span className="text-gray-400">Fisik: Rp {rec.actualCash.toLocaleString("id-ID")}</span>
                    <span
                      className={`font-mono font-bold ${
                        rec.discrepancy === 0 ? "text-emerald-400" : "text-red-400"
                      }`}
                    >
                      {rec.discrepancy === 0 ? "BALANCED" : `Selisih: Rp ${rec.discrepancy.toLocaleString("id-ID")}`}
                    </span>
                  </div>

                  {rec.discrepancy !== 0 && (
                    <p className="mt-1.5 text-[10px] bg-red-950/10 border border-red-500/20 px-2 py-1 rounded text-red-200 italic font-medium leading-relaxed">
                      Alasan: {rec.reason}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
