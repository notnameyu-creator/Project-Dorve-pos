import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { PpobTxn } from "../types";
import {
  Send,
  PhoneCall,
  Search,
  Wifi,
  Tv,
  Zap,
  DollarSign,
  Heart,
  FileSpreadsheet,
  AlertCircle,
  CheckCircle,
  Printer,
  X,
  CreditCard,
  Plus
} from "lucide-react";

export const Ppob: React.FC = () => {
  const {
    ppobTxns,
    appBalances,
    createPpob,
    currentUser,
    activeBranch
  } = useData();

  // Selected quick service button
  const [activeType, setActiveType] = useState<string>("Transfer Bank");

  // Form states
  const [customerName, setCustomerName] = useState("");
  const [targetNumber, setTargetNumber] = useState("");
  const [provider, setProvider] = useState("");
  const [amount, setAmount] = useState<number>(0);
  const [adminFee, setAdminFee] = useState<number>(3000); // default typical indonesian admin fee
  const [profit, setProfit] = useState<number>(2000); // default share of profit
  const [appUsedId, setAppUsedId] = useState("");
  const [notes, setNotes] = useState("");

  // Receipt modal state
  const [completedPpob, setCompletedPpob] = useState<PpobTxn | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  const ppobServices = [
    { name: "Transfer Bank", icon: Send, defaultProvider: "BRI", fee: 5000, prof: 3000 },
    { name: "Tarik Tunai", icon: DollarSign, defaultProvider: "BRILink", fee: 5000, prof: 3500 },
    { name: "Setor Tunai", icon: DollarSign, defaultProvider: "BRI", fee: 3000, prof: 2000 },
    { name: "Top Up DANA", icon: CreditCard, defaultProvider: "DANA", fee: 2000, prof: 1500 },
    { name: "Top Up OVO", icon: CreditCard, defaultProvider: "OVO", fee: 2000, prof: 1500 },
    { name: "Top Up GoPay", icon: CreditCard, defaultProvider: "GoPay", fee: 2000, prof: 1500 },
    { name: "Top Up ShopeePay", icon: CreditCard, defaultProvider: "ShopeePay", fee: 2000, prof: 1500 },
    { name: "Pulsa", icon: PhoneCall, defaultProvider: "Telkomsel", fee: 2000, prof: 1800 },
    { name: "Paket Data", icon: Wifi, defaultProvider: "Telkomsel", fee: 2000, prof: 2000 },
    { name: "Token PLN", icon: Zap, defaultProvider: "PLN", fee: 3000, prof: 2500 },
    { name: "Pembayaran BPJS", icon: Heart, defaultProvider: "BPJS Kesehatan", fee: 2500, prof: 2000 },
    { name: "Pembayaran PDAM", icon: FileSpreadsheet, defaultProvider: "PAM Jaya", fee: 2500, prof: 2000 },
    { name: "Pembayaran Internet", icon: Wifi, defaultProvider: "Indihome", fee: 3000, prof: 2500 },
    { name: "Multifinance / Cicilan", icon: FileSpreadsheet, defaultProvider: "FIF Group", fee: 3500, prof: 3000 }
  ];

  const handleServiceSelect = (service: typeof ppobServices[0]) => {
    setActiveType(service.name);
    setProvider(service.defaultProvider);
    setAdminFee(service.fee);
    setProfit(service.prof);
  };

  // Keep state for standard provider on select change
  React.useEffect(() => {
    // Select first app that corresponds by default or just pick first available
    if (appBalances.length > 0 && !appUsedId) {
      setAppUsedId(appBalances[0].id);
    }
  }, [appBalances, appUsedId]);

  const handleSubmitTxn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !targetNumber || !provider || !amount || !appUsedId) {
      alert("Harap lengkapi seluruh isian transaksi!");
      return;
    }

    const selectedApp = appBalances.find(a => a.id === appUsedId);
    if (!selectedApp) return;

    // Check balance for withdrawal (subtracting balance happens for standard Transfer/Topup, so we verify we have enough)
    const isWithdrawal = activeType.toLowerCase().includes("tarik");
    if (!isWithdrawal && selectedApp.balance < amount) {
      alert(`Saldo aplikasi ${selectedApp.name} tidak cukup! Saldo saat ini: Rp ${selectedApp.balance.toLocaleString("id-ID")}`);
      return;
    }

    const payload = {
      customerName,
      targetNumber,
      type: activeType,
      provider,
      amount: Number(amount),
      adminFee: Number(adminFee),
      profit: Number(profit),
      appUsedId,
      notes,
      cashierName: currentUser?.name || "Kasir"
    };

    try {
      const res = await createPpob(payload);
      setCompletedPpob(res);
      // Reset forms
      setCustomerName("");
      setTargetNumber("");
      setAmount(0);
      setNotes("");
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan saat menyimpan transaksi PPOB!");
    }
  };

  const handlePrintReceipt = (txn: PpobTxn) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const usedApp = appBalances.find(a => a.id === txn.appUsedId)?.name || "BRILink";
    const formattedAmount = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(txn.amount);
    const formattedAdmin = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(txn.adminFee);
    const formattedTotal = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(txn.amount + txn.adminFee);

    printWindow.document.write(`
      <html>
        <head>
          <title>Struk Transaksi - ${txn.txnNumber}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; font-size: 11px; margin: 10px; color: #000; width: 280px; }
            .center { text-align: center; }
            .header { border-bottom: 1px dashed #000; padding-bottom: 5px; margin-bottom: 10px; }
            .title { font-weight: bold; font-size: 13px; margin: 0; }
            .row { display: flex; justify-content: space-between; margin-bottom: 5px; }
            .divider { border-bottom: 1px dashed #000; margin: 10px 0; }
            .footer { text-align: center; margin-top: 25px; font-size: 9px; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="header center">
            <h2 class="title">DORVE MULTIPAYMENT</h2>
            <p style="margin: 3px 0;">${activeBranch?.name || "Dorve POS"}</p>
            <p style="margin: 3px 0;">Layanan: BRILink & PPOB</p>
            <p style="margin: 3px 0; font-size:9px;">${new Date(txn.createdAt).toLocaleString("id-ID")}</p>
          </div>
          
          <div class="row"><div>No. Reff:</div><div>${txn.txnNumber}</div></div>
          <div class="row"><div>Pelanggan:</div><div>${txn.customerName}</div></div>
          <div class="row"><div>No. Tujuan:</div><div>${txn.targetNumber}</div></div>
          <div class="row"><div>Layanan:</div><div>${txn.type}</div></div>
          <div class="row"><div>Provider:</div><div>${txn.provider}</div></div>
          <div class="row"><div>Melalui:</div><div>${usedApp}</div></div>
          
          <div class="divider"></div>
          
          <div class="row"><div>Nominal:</div><div>${formattedAmount}</div></div>
          <div class="row"><div>Biaya Admin:</div><div>${formattedAdmin}</div></div>
          <div class="row" style="font-weight: bold;"><div>TOTAL BAYAR:</div><div>${formattedTotal}</div></div>

          <div class="divider"></div>

          <div class="row"><div>Status:</div><div style="font-weight:bold;">BERHASIL</div></div>
          <div class="row"><div>Kasir:</div><div>${txn.cashierName}</div></div>

          <div class="footer">
            <p>Terima Kasih Atas Pembayaran Anda</p>
            <p>Simpan Struk Ini Sebagai Bukti Pembayaran Sah</p>
            <p>Dorve POS</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const filteredTxns = ppobTxns.filter((txn) => {
    return (
      txn.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      txn.targetNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      txn.txnNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      txn.type.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT PANEL: Selection Grid & PPOB Form (cols-7) */}
      <div className="lg:col-span-7 space-y-5">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Zap className="w-6 h-6 text-amber-400" /> Modul PPOB & BRILink
          </h2>
          <p className="text-xs text-gray-400">Pencatatan transaksi perbankan, tarik tunai, token listrik, pulsa, dan tagihan multinasional</p>
        </div>

        {/* Quick Selection Buttons */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4">
          <label className="text-[10px] text-amber-400 font-bold tracking-wider font-mono block mb-3">PILIH LAYANAN PPOB</label>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 max-h-56 overflow-y-auto pr-1">
            {ppobServices.map((service, idx) => {
              const IconComponent = service.icon;
              return (
                <button
                  key={idx}
                  onClick={() => handleServiceSelect(service)}
                  type="button"
                  className={`p-3 rounded-xl border flex flex-col items-center justify-center text-center transition cursor-pointer select-none ${
                    activeType === service.name
                      ? "bg-amber-400 border-amber-400 text-black shadow-md shadow-amber-400/10"
                      : "bg-gray-850 border-gray-800 text-gray-400 hover:text-white hover:border-gray-750"
                  }`}
                >
                  <IconComponent className="w-4.5 h-4.5 mb-1.5" />
                  <span className="text-[10px] font-extrabold leading-tight">{service.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Transaction Input Form */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5">
          <h3 className="font-extrabold text-white text-md border-b border-gray-800 pb-3 mb-4 flex items-center gap-1.5">
            <Plus className="w-5 h-5 text-amber-400" /> Form Pencatatan: <span className="text-amber-400">{activeType}</span>
          </h3>

          <form onSubmit={handleSubmitTxn} className="space-y-4 font-sans">
            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NAMA PELANGGAN *</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Nama pembayar"
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NOMOR TUJUAN / REK / HP *</label>
                <input
                  type="text"
                  required
                  value={targetNumber}
                  onChange={(e) => setTargetNumber(e.target.value)}
                  placeholder="No. Rekening / No. HP"
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">PROVIDER / BANK *</label>
                <input
                  type="text"
                  required
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  placeholder="BRI, BCA, Telkomsel, PLN..."
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NOMINAL TRANSAKSI (RP) *</label>
                <input
                  type="number"
                  required
                  value={amount || ""}
                  onChange={(e) => setAmount(Number(e.target.value))}
                  placeholder="Berapa rupiah"
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">BIAYA ADMIN KE USER (RP)</label>
                <input
                  type="number"
                  value={adminFee}
                  onChange={(e) => setAdminFee(Number(e.target.value))}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">BAGIAN KEUNTUNGAN KITA (RP)</label>
                <input
                  type="number"
                  value={profit}
                  onChange={(e) => setProfit(Number(e.target.value))}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">DOMPET DIGITAL / APLIKASI TRANSAKSI</label>
                <select
                  value={appUsedId}
                  onChange={(e) => setAppUsedId(e.target.value)}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                >
                  {appBalances.map((app) => (
                    <option key={app.id} value={app.id}>
                      {app.name} (Sld: Rp {app.balance.toLocaleString("id-ID")})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">CATATAN TAMBAHAN</label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Keterangan opsional"
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer shadow-lg shadow-amber-400/10 text-center"
            >
              SIMPAN TRANSAKSI & AMBIL KOMISI
            </button>
          </form>
        </div>
      </div>

      {/* RIGHT PANEL: Mutation Logs & Receipt Drawer (cols-5) */}
      <div className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between h-[calc(100vh-140px)] sticky top-6">
        <div>
          <div className="border-b border-gray-800 pb-3 mb-4 flex flex-col gap-2">
            <h3 className="font-black text-white text-md">Riwayat Transaksi PPOB</h3>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 w-3.5 h-3.5 text-gray-500" />
              <input
                type="text"
                placeholder="Cari transaksi..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-gray-850 border border-gray-800 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-3 overflow-y-auto max-h-[calc(100vh-270px)] pr-1 font-sans">
            {filteredTxns.length === 0 ? (
              <div className="text-center py-16 text-gray-500 font-mono text-xs">
                Tidak ada riwayat transaksi PPOB.
              </div>
            ) : (
              filteredTxns.map((item) => {
                const isWithdraw = item.type.toLowerCase().includes("tarik");
                return (
                  <div
                    key={item.id}
                    className="p-3 bg-gray-850/50 rounded-xl border border-gray-800 flex flex-col gap-1 text-xs relative hover:border-gray-700 transition"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-white">{item.type}</span>
                      <span className="text-[10px] text-gray-500 font-mono">{item.txnNumber}</span>
                    </div>

                    <div className="text-gray-400 space-y-0.5">
                      <p>Tujuan: <strong className="text-gray-200 font-mono">{item.targetNumber}</strong> ({item.customerName})</p>
                      <p>Nominal: <strong className="text-amber-400 font-mono">Rp {item.amount.toLocaleString("id-ID")}</strong> | Admin: <span className="font-mono">Rp {item.adminFee.toLocaleString("id-ID")}</span></p>
                      <p>Provider: <span className="text-gray-300 font-bold">{item.provider}</span> | Untung: <strong className="text-emerald-400 font-mono">Rp {item.profit.toLocaleString("id-ID")}</strong></p>
                    </div>

                    <div className="mt-1 flex justify-between items-center border-t border-gray-800/60 pt-1 text-[10px] text-gray-500">
                      <span>Kasir: {item.cashierName}</span>
                      <button
                        onClick={() => handlePrintReceipt(item)}
                        className="text-amber-400 hover:underline flex items-center gap-0.5 cursor-pointer"
                      >
                        <Printer className="w-3 h-3" /> Struk
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Checkout Receipt Modal */}
      {completedPpob && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-xs p-6 relative flex flex-col justify-between items-center text-center font-sans">
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-6 h-6" />
            </div>

            <h3 className="text-white font-black text-lg">Transaksi Sukses!</h3>
            <p className="text-xs text-gray-400 mt-1 mb-4 font-mono">No Ref: {completedPpob.txnNumber}</p>

            <div className="w-full bg-gray-850/60 rounded-xl p-4 border border-gray-800 mb-6 text-left space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Layanan:</span>
                <span className="font-bold text-white">{completedPpob.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Tujuan:</span>
                <span className="font-bold text-white font-mono">{completedPpob.targetNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Nominal:</span>
                <span className="font-bold text-white font-mono">Rp {completedPpob.amount.toLocaleString("id-ID")}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Biaya Admin:</span>
                <span className="font-bold text-amber-400 font-mono">Rp {completedPpob.adminFee.toLocaleString("id-ID")}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <button
                onClick={() => handlePrintReceipt(completedPpob)}
                className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4.5 h-4.5" /> CETAK STRUK MULTIPAYMENT
              </button>
              <button
                onClick={() => setCompletedPpob(null)}
                className="w-full bg-gray-800 hover:bg-gray-750 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
              >
                KEMBALI
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
