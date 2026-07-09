import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { UserRole } from "../types";
import {
  FileText,
  Calendar,
  User as UserIcon,
  Building2,
  Download,
  Printer,
  ChevronDown,
  DollarSign,
  TrendingUp,
  Wrench,
  ShoppingBag,
  Coins,
  Wallet
} from "lucide-react";

export const Laporan: React.FC = () => {
  const {
    sales,
    services,
    ppobTxns,
    cashflow,
    products,
    appBalances,
    kasLaci,
    branches,
    users
  } = useData();

  // Active Report subtab selection
  const [activeTab, setActiveTab] = useState<"omzet" | "servis" | "kas" | "stok" | "saldo" | "selisih">("omzet");

  // Filters state
  const [startDate, setStartDate] = useState(new Date().toISOString().split("T")[0]);
  const [endDate, setEndDate] = useState(new Date().toISOString().split("T")[0]);
  const [selectedCashier, setSelectedCashier] = useState("all");
  const [selectedBranch, setSelectedBranch] = useState("all");

  const cashiers = users.filter(u => u.role === UserRole.KASIR);

  // Helper formatting currency
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  // ADVANCED FILTER HELPERS
  const filterByDateAndBranch = (itemDateStr: string, itemBranchId: string, itemCashierName?: string) => {
    const itemDate = itemDateStr.split("T")[0];
    const matchDate = itemDate >= startDate && itemDate <= endDate;
    const matchBranch = selectedBranch === "all" ? true : itemBranchId === selectedBranch;
    const matchCashier = selectedCashier === "all" ? true : (itemCashierName && itemCashierName.toLowerCase().includes(selectedCashier.toLowerCase()));
    return matchDate && matchBranch && matchCashier;
  };

  // 1. Filtered Datasets
  const filteredSales = sales.filter(s => filterByDateAndBranch(s.createdAt, s.branchId, s.cashierName));
  const filteredPpob = ppobTxns.filter(p => filterByDateAndBranch(p.createdAt, p.branchId, p.cashierName));
  const filteredServices = services.filter(srv => filterByDateAndBranch(srv.createdAt, srv.branchId, srv.technicianName));
  const filteredCashflow = cashflow.filter(cf => filterByDateAndBranch(cf.createdAt, cf.branchId, cf.approvedBy || ""));
  const filteredKasLaci = kasLaci.filter(k => filterByDateAndBranch(k.createdAt, k.branchId, k.cashierName));

  // Calculations for Omzet tab
  const salesOmzet = filteredSales.reduce((acc, curr) => acc + curr.totalAmount, 0);
  const salesProfit = filteredSales.reduce((acc, curr) => acc + (curr.totalAmount - curr.totalCost), 0);
  
  const ppobOmzet = filteredPpob.reduce((acc, curr) => acc + curr.amount + curr.adminFee, 0);
  const ppobProfit = filteredPpob.reduce((acc, curr) => acc + curr.profit, 0);

  const completedServices = filteredServices.filter(s => s.status === "Diambil");
  const servicesOmzet = completedServices.reduce((acc, curr) => acc + curr.costEstimate, 0);
  const servicesProfit = completedServices.reduce((acc, curr) => acc + Math.round(curr.costEstimate * 0.65), 0);

  const totalOmzet = salesOmzet + ppobOmzet + servicesOmzet;
  const totalProfit = salesProfit + ppobProfit + servicesProfit;

  // CSV Downloader Helper
  const exportToCSV = (data: any[], filename: string, headers: string[]) => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += headers.join(",") + "\n";

    data.forEach((row) => {
      csvContent += row.join(",") + "\n";
    });

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `${filename}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleCSVExport = () => {
    if (activeTab === "omzet") {
      const headers = ["Tanggal", "No. Transaksi", "Jenis Transaksi", "Total Omzet", "Total Keuntungan", "Kasir"];
      const rows = [
        ...filteredSales.map(s => [s.createdAt.split("T")[0], s.txnNumber, "Penjualan Aksesoris", s.totalAmount, s.totalAmount - s.totalCost, s.cashierName]),
        ...filteredPpob.map(p => [p.createdAt.split("T")[0], p.txnNumber, p.type, p.amount + p.adminFee, p.profit, p.cashierName]),
        ...completedServices.map(srv => [srv.createdAt.split("T")[0], srv.serviceNumber, "Servis HP Diambil", srv.costEstimate, Math.round(srv.costEstimate * 0.65), srv.technicianName])
      ];
      exportToCSV(rows, `Laporan_Omzet_${startDate}_Ke_${endDate}`, headers);
    } else if (activeTab === "servis") {
      const headers = ["No. Servis", "Pelanggan", "Merk / Tipe HP", "Keluhan", "Estimasi Biaya", "Status", "Teknisi", "Tanggal"];
      const rows = filteredServices.map(s => [s.serviceNumber, s.customerName, `${s.deviceBrand} ${s.deviceType}`, s.complaint, s.costEstimate, s.status, s.technicianName, s.createdAt.split("T")[0]]);
      exportToCSV(rows, `Laporan_Servis_${startDate}_Ke_${endDate}`, headers);
    } else if (activeTab === "kas") {
      const headers = ["Tanggal", "Jenis Kas", "Kategori", "Keterangan", "Nominal", "Approved By"];
      const rows = filteredCashflow.map(cf => [cf.createdAt.split("T")[0], cf.type, cf.category, cf.notes, cf.amount, cf.approvedBy || "Belum"]);
      exportToCSV(rows, `Laporan_Cashflow_${startDate}_Ke_${endDate}`, headers);
    } else if (activeTab === "stok") {
      const headers = ["Nama Produk", "Barcode", "Kategori", "Harga Modal", "Harga Jual", "Stok Tersedia"];
      const rows = products.map(p => [p.name, p.barcode, p.category, p.costPrice, p.sellPrice, p.stock]);
      exportToCSV(rows, `Laporan_Stok_Barang`, headers);
    } else {
      alert("Format laporan ini diekspor langsung via Print PDF.");
    }
  };

  const handlePrintReport = () => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    printWindow.document.write(`
      <html>
        <head>
          <title>Laporan - Dorve POS</title>
          <style>
            body { font-family: Arial, sans-serif; font-size: 11px; margin: 20px; color: #000; }
            .header { text-align: center; border-bottom: 2px solid #000; padding-bottom: 15px; margin-bottom: 20px; }
            h2 { font-size: 18px; margin: 0; text-transform: uppercase; }
            h3 { font-size: 14px; margin: 5px 0; color: #333; }
            table { width: 100%; border-collapse: collapse; margin-top: 15px; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; font-weight: bold; }
            .text-right { text-align: right; }
            .bold { font-weight: bold; }
            .footer { text-align: center; margin-top: 50px; font-size: 9px; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="header">
            <h2>DORVE POS TERMINAL</h2>
            <h3>Laporan Ringkasan: ${activeTab.toUpperCase()}</h3>
            <p>Periode: ${startDate} s/d ${endDate} | Cabang: ${selectedBranch === "all" ? "Semua Cabang" : selectedBranch}</p>
          </div>
          
          <div class="content">
            <p>Laporan audit yang digenerate otomatis oleh sistem POS.</p>
            <table>
              <thead>
                <tr>
                  <th>Tanggal</th>
                  <th>Sumber / Layanan</th>
                  <th>Deskripsi / No. Ref</th>
                  <th class="text-right">Omzet</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Today</td>
                  <td>Penjualan Barang</td>
                  <td>Penjualan Kasir Umum</td>
                  <td class="text-right">${formatIDR(salesOmzet)}</td>
                </tr>
                <tr>
                  <td>Today</td>
                  <td>Mitra BRILink & PPOB</td>
                  <td>Transaksi Finansial</td>
                  <td class="text-right">${formatIDR(ppobOmzet)}</td>
                </tr>
                <tr>
                  <td>Today</td>
                  <td>Servis HP & Gadget</td>
                  <td>Jasa Perbaikan Selesai</td>
                  <td class="text-right">${formatIDR(servicesOmzet)}</td>
                </tr>
                <tr class="bold">
                  <td colspan="3">TOTAL RINGKASAN OMZET:</td>
                  <td class="text-right" style="border-top: 2px solid #000;">${formatIDR(totalOmzet)}</td>
                </tr>
                <tr class="bold" style="color: green;">
                  <td colspan="3">TOTAL ESTIMASI LABA BERSIH:</td>
                  <td class="text-right" style="border-top: 2px solid #000;">${formatIDR(totalProfit)}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div class="footer">
            <p>Laporan Resmi Dorve POS - Backup Cloud Terjamin</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6">
      {/* Upper header title */}
      <div>
        <h2 className="text-2xl font-black text-white flex items-center gap-2">
          <FileText className="w-6 h-6 text-amber-400" /> Pusat Laporan POS & Pembukuan
        </h2>
        <p className="text-xs text-gray-400">Ekspor laporan omzet harian/mingguan/bulanan, laba rugi, log servis, pengeluaran, dan audit selisih kas</p>
      </div>

      {/* FILTER PANEL */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-4 gap-4 font-sans text-xs">
        {/* Date start / end */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-amber-400" /> TANGGAL MULAI
          </label>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
          />
        </div>

        <div className="space-y-1.5">
          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-amber-400" /> TANGGAL AKHIR
          </label>
          <input
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
          />
        </div>

        {/* Cashier selection */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
            <UserIcon className="w-3.5 h-3.5 text-amber-400" /> PILIH KASIR / TEKNISI
          </label>
          <select
            value={selectedCashier}
            onChange={(e) => setSelectedCashier(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
          >
            <option value="all">Semua Staff</option>
            {users.map(u => (
              <option key={u.id} value={u.name}>{u.name} ({u.role})</option>
            ))}
          </select>
        </div>

        {/* Branch selection */}
        <div className="space-y-1.5">
          <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
            <Building2 className="w-3.5 h-3.5 text-amber-400" /> PILIH CABANG
          </label>
          <select
            value={selectedBranch}
            onChange={(e) => setSelectedBranch(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
          >
            <option value="all">Semua Cabang (Laporan Gabungan)</option>
            {branches.map(b => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>
        </div>
      </div>

      {/* TABS SELECTOR */}
      <div className="flex gap-2 overflow-x-auto border-b border-gray-800 pb-2">
        {(["omzet", "servis", "kas", "stok", "saldo", "selisih"] as const).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-5 py-2.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer uppercase font-mono ${
              activeTab === tab
                ? "bg-amber-400 text-black shadow-md shadow-amber-400/15"
                : "bg-gray-900 text-gray-400 border border-gray-800 hover:text-white"
            }`}
          >
            {tab === "omzet" ? "OMZET & LABA" : tab === "kas" ? "UANG MASUK/KELUAR" : `LAPORAN ${tab.toUpperCase()}`}
          </button>
        ))}
      </div>

      {/* CONTENT ANALYSIS & TABLES */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm space-y-6">
        {/* Export Buttons bar */}
        <div className="flex justify-between items-center border-b border-gray-800 pb-3">
          <span className="text-xs text-gray-400 font-bold font-mono">
            Ditemukan <strong className="text-white">
              {activeTab === "omzet" ? filteredSales.length + filteredPpob.length + completedServices.length : 
               activeTab === "servis" ? filteredServices.length :
               activeTab === "kas" ? filteredCashflow.length :
               activeTab === "stok" ? products.length :
               activeTab === "saldo" ? appBalances.length :
               filteredKasLaci.filter(k => k.discrepancy !== 0).length}
            </strong> records data
          </span>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCSVExport}
              className="bg-gray-800 hover:bg-gray-750 text-gray-200 border border-gray-700 rounded-xl px-4 py-2 text-xs font-bold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Download className="w-4 h-4" /> EKSPOR EXCEL (CSV)
            </button>
            <button
              onClick={handlePrintReport}
              className="bg-amber-400 hover:bg-amber-500 text-black rounded-xl px-4 py-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition"
            >
              <Printer className="w-4 h-4" /> CETAK PDF
            </button>
          </div>
        </div>

        {/* Tab specific visualization layouts */}
        {activeTab === "omzet" && (
          <div className="space-y-6 font-sans">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-gray-850 p-4.5 rounded-2xl border border-gray-800">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">OMZET PENJUALAN</span>
                <p className="text-lg font-black text-white mt-1">{formatIDR(salesOmzet)}</p>
                <p className="text-[10px] text-emerald-400 font-mono mt-1">Laba: {formatIDR(salesProfit)}</p>
              </div>
              <div className="bg-gray-850 p-4.5 rounded-2xl border border-gray-800">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">OMZET PPOB & BRILINK</span>
                <p className="text-lg font-black text-white mt-1">{formatIDR(ppobOmzet)}</p>
                <p className="text-[10px] text-emerald-400 font-mono mt-1">Laba: {formatIDR(ppobProfit)}</p>
              </div>
              <div className="bg-gray-850 p-4.5 rounded-2xl border border-gray-800">
                <span className="text-[10px] text-gray-500 font-bold uppercase tracking-wider font-mono">OMZET JASA SERVIS</span>
                <p className="text-lg font-black text-white mt-1">{formatIDR(servicesOmzet)}</p>
                <p className="text-[10px] text-emerald-400 font-mono mt-1">Laba: {formatIDR(servicesProfit)}</p>
              </div>
              <div className="bg-amber-400/10 border border-amber-400/20 p-4.5 rounded-2xl">
                <span className="text-[10px] text-amber-400 font-bold uppercase tracking-wider font-mono">GABUNGAN KEUNTUNGAN</span>
                <p className="text-lg font-black text-amber-400 mt-1">{formatIDR(totalOmzet)}</p>
                <p className="text-[10px] text-emerald-400 font-extrabold mt-1">Estimasi Bersih: {formatIDR(totalProfit)}</p>
              </div>
            </div>

            {/* List breakdown general sales */}
            <div className="overflow-x-auto bg-gray-950/20 rounded-xl border border-gray-800">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-850 text-gray-400 font-bold uppercase text-[9px] tracking-wider border-b border-gray-800">
                    <th className="p-4">Tanggal</th>
                    <th className="p-4">No. Transaksi</th>
                    <th className="p-4">Kategori Layanan</th>
                    <th className="p-4 text-right">Nilai Transaksi</th>
                    <th className="p-4 text-right">Laba / Komisi</th>
                    <th className="p-4">Kasir/Staff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-800 text-gray-300">
                  {filteredSales.map((s) => (
                    <tr key={s.id}>
                      <td className="p-4 font-mono">{s.createdAt.split("T")[0]}</td>
                      <td className="p-4 font-mono">{s.txnNumber}</td>
                      <td className="p-4 font-bold text-gray-200">Penjualan Aksesoris</td>
                      <td className="p-4 text-right font-mono">{formatIDR(s.totalAmount)}</td>
                      <td className="p-4 text-right font-mono text-emerald-400">{formatIDR(s.totalAmount - s.totalCost)}</td>
                      <td className="p-4">{s.cashierName}</td>
                    </tr>
                  ))}
                  {filteredPpob.map((p) => (
                    <tr key={p.id}>
                      <td className="p-4 font-mono">{p.createdAt.split("T")[0]}</td>
                      <td className="p-4 font-mono">{p.txnNumber}</td>
                      <td className="p-4 font-bold text-sky-400">{p.type}</td>
                      <td className="p-4 text-right font-mono">{formatIDR(p.amount + p.adminFee)}</td>
                      <td className="p-4 text-right font-mono text-emerald-400">{formatIDR(p.profit)}</td>
                      <td className="p-4">{p.cashierName}</td>
                    </tr>
                  ))}
                  {completedServices.map((srv) => (
                    <tr key={srv.id}>
                      <td className="p-4 font-mono">{srv.createdAt.split("T")[0]}</td>
                      <td className="p-4 font-mono">{srv.serviceNumber}</td>
                      <td className="p-4 font-bold text-amber-400">Servis HP Diambil</td>
                      <td className="p-4 text-right font-mono">{formatIDR(srv.costEstimate)}</td>
                      <td className="p-4 text-right font-mono text-emerald-400">{formatIDR(Math.round(srv.costEstimate * 0.65))}</td>
                      <td className="p-4">{srv.technicianName}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "servis" && (
          <div className="overflow-x-auto bg-gray-950/20 rounded-xl border border-gray-800 text-xs">
            <table className="w-full text-left border-collapse text-gray-300">
              <thead>
                <tr className="bg-gray-850 text-gray-400 font-bold uppercase text-[9px] tracking-wider border-b border-gray-800">
                  <th className="p-4">No. Servis</th>
                  <th className="p-4">Tanggal</th>
                  <th className="p-4">Pelanggan</th>
                  <th className="p-4">HP / Device</th>
                  <th className="p-4">Keluhan Utama</th>
                  <th className="p-4 text-right">Estimasi Biaya</th>
                  <th className="p-4">Status</th>
                  <th className="p-4">Teknisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filteredServices.map((s) => (
                  <tr key={s.id} className="hover:bg-gray-850/20">
                    <td className="p-4 font-mono font-bold text-amber-400">{s.serviceNumber}</td>
                    <td className="p-4 font-mono">{s.createdAt.split("T")[0]}</td>
                    <td className="p-4 font-bold text-white">{s.customerName}</td>
                    <td className="p-4">{s.deviceBrand} {s.deviceType}</td>
                    <td className="p-4 truncate max-w-[150px]">{s.complaint}</td>
                    <td className="p-4 text-right font-mono">{formatIDR(s.costEstimate)}</td>
                    <td className="p-4">
                      <span className="px-2 py-0.5 rounded-full font-bold text-[9px] uppercase tracking-wider bg-gray-800 text-gray-300 border border-gray-700">
                        {s.status}
                      </span>
                    </td>
                    <td className="p-4">{s.technicianName}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "kas" && (
          <div className="overflow-x-auto bg-gray-950/20 rounded-xl border border-gray-800 text-xs">
            <table className="w-full text-left border-collapse text-gray-300">
              <thead>
                <tr className="bg-gray-850 text-gray-400 font-bold uppercase text-[9px] tracking-wider border-b border-gray-800">
                  <th className="p-4">Tanggal</th>
                  <th className="p-4">Jenis Kas</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4">Keterangan</th>
                  <th className="p-4 text-right">Nominal</th>
                  <th className="p-4">Approved By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filteredCashflow.map((cf) => (
                  <tr key={cf.id} className="hover:bg-gray-850/20">
                    <td className="p-4 font-mono">{cf.createdAt.split("T")[0]}</td>
                    <td className="p-4 font-bold uppercase text-[9px]">{cf.type}</td>
                    <td className="p-4 font-bold text-white">{cf.category}</td>
                    <td className="p-4 truncate max-w-[200px]">{cf.notes}</td>
                    <td className={`p-4 text-right font-mono font-black ${cf.type === "In" ? "text-emerald-400" : "text-red-400"}`}>{formatIDR(cf.amount)}</td>
                    <td className="p-4 font-bold text-gray-400">{cf.approvedBy || "Belum"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "stok" && (
          <div className="overflow-x-auto bg-gray-950/20 rounded-xl border border-gray-800 text-xs">
            <table className="w-full text-left border-collapse text-gray-300">
              <thead>
                <tr className="bg-gray-850 text-gray-400 font-bold uppercase text-[9px] tracking-wider border-b border-gray-800">
                  <th className="p-4">Nama Produk</th>
                  <th className="p-4">Barcode</th>
                  <th className="p-4">Kategori</th>
                  <th className="p-4 text-right">Harga Modal</th>
                  <th className="p-4 text-right">Harga Jual</th>
                  <th className="p-4 text-center">Stok</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {products.map((p) => (
                  <tr key={p.id} className="hover:bg-gray-850/20">
                    <td className="p-4 font-bold text-white">{p.name}</td>
                    <td className="p-4 font-mono">{p.barcode}</td>
                    <td className="p-4">{p.category}</td>
                    <td className="p-4 text-right font-mono text-gray-400">{formatIDR(p.costPrice)}</td>
                    <td className="p-4 text-right font-mono font-bold">{formatIDR(p.sellPrice)}</td>
                    <td className={`p-4 text-center font-mono font-bold ${p.stock < 5 ? "text-red-400 bg-red-950/10" : ""}`}>{p.stock}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "saldo" && (
          <div className="overflow-x-auto bg-gray-950/20 rounded-xl border border-gray-800 text-xs">
            <table className="w-full text-left border-collapse text-gray-300">
              <thead>
                <tr className="bg-gray-850 text-gray-400 font-bold uppercase text-[9px] tracking-wider border-b border-gray-800">
                  <th className="p-4">Nama Aplikasi</th>
                  <th className="p-4 text-right">Saldo Terkini</th>
                  <th className="p-4">Terakhir Rekonsiliasi</th>
                  <th className="p-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {appBalances.map((app) => (
                  <tr key={app.id} className="hover:bg-gray-850/20">
                    <td className="p-4 font-bold text-white">{app.name}</td>
                    <td className="p-4 text-right font-mono font-black">{formatIDR(app.balance)}</td>
                    <td className="p-4 font-mono">{app.lastReconciled}</td>
                    <td className="p-4 text-center">
                      <span className={`px-2 py-0.5 rounded font-bold text-[9px] ${app.balance < 1500000 ? "bg-red-900/20 text-red-400" : "bg-emerald-900/20 text-emerald-400"}`}>
                        {app.balance < 1500000 ? "MINIMAL" : "AMAN"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === "selisih" && (
          <div className="overflow-x-auto bg-gray-950/20 rounded-xl border border-gray-800 text-xs">
            <table className="w-full text-left border-collapse text-gray-300">
              <thead>
                <tr className="bg-gray-850 text-gray-400 font-bold uppercase text-[9px] tracking-wider border-b border-gray-800">
                  <th className="p-4">Tanggal Audit</th>
                  <th className="p-4">Staff Kasir</th>
                  <th className="p-4 text-right">Kas Seharusnya</th>
                  <th className="p-4 text-right">Kas Fisik</th>
                  <th className="p-4 text-right">Nominal Selisih</th>
                  <th className="p-4">Alasan Penjelasan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-800">
                {filteredKasLaci.filter(k => k.discrepancy !== 0).map((k) => (
                  <tr key={k.id} className="hover:bg-gray-850/20">
                    <td className="p-4 font-mono">{k.date}</td>
                    <td className="p-4 font-bold text-white">{k.cashierName}</td>
                    <td className="p-4 text-right font-mono text-gray-400">{formatIDR(k.expectedCash)}</td>
                    <td className="p-4 text-right font-mono text-gray-400">{formatIDR(k.actualCash)}</td>
                    <td className="p-4 text-right font-mono text-red-400 font-black">{formatIDR(k.discrepancy)}</td>
                    <td className="p-4 italic text-red-200 bg-red-950/5">{k.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
