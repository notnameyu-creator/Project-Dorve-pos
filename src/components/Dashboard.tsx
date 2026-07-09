import React from "react";
import { useData } from "../lib/DataContext";
import { UserRole } from "../types";
import {
  TrendingUp,
  DollarSign,
  Briefcase,
  Layers,
  ArrowUpRight,
  ArrowDownRight,
  Smartphone,
  Send,
  AlertTriangle,
  BellRing,
  Wallet,
  Coins
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  BarChart,
  Bar,
  Legend,
  Cell
} from "recharts";

export const Dashboard: React.FC = () => {
  const {
    currentUser,
    activeBranch,
    sales,
    services,
    ppobTxns,
    cashflow,
    appBalances,
    kasLaci,
    notifications,
    markNotificationRead,
    clearAllNotifications
  } = useData();

  // Helper formatting numbers to Indonesian Rupiah
  const formatIDR = (num: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(num);
  };

  // 1. Calculations for "Hari Ini" (Today's records)
  const todayStr = new Date().toISOString().split("T")[0];

  // Sales Today
  const todaySales = sales.filter(s => s.createdAt.startsWith(todayStr));
  const salesOmzetToday = todaySales.reduce((acc, curr) => acc + curr.totalAmount, 0);
  const salesProfitToday = todaySales.reduce((acc, curr) => acc + (curr.totalAmount - curr.totalCost), 0);

  // Services Today (where status is "Diambil" and updated today, or count of estimated cost of new)
  // Let's count completed and taken service jobs income as part of repair revenue
  const todayCompletedJobs = services.filter(
    s => s.status === "Diambil" && s.history.some(h => h.status === "Diambil" && h.time.startsWith(todayStr))
  );
  const serviceRevenueToday = todayCompletedJobs.reduce((acc, curr) => acc + curr.costEstimate, 0);
  // Estimate service cost profit as roughly 60% of cost (estimating parts cost are captured, but for simplicity let's say profit is 65% of estimate)
  const serviceProfitToday = todayCompletedJobs.reduce((acc, curr) => acc + Math.round(curr.costEstimate * 0.65), 0);

  // PPOB Today
  const todayPpob = ppobTxns.filter(p => p.createdAt.startsWith(todayStr) && p.status === "Sukses");
  const ppobOmzetToday = todayPpob.reduce((acc, curr) => acc + curr.amount + curr.adminFee, 0);
  const ppobProfitToday = todayPpob.reduce((acc, curr) => acc + curr.profit, 0);

  // Total Today Indicators
  const totalOmzetToday = salesOmzetToday + serviceRevenueToday + ppobOmzetToday;
  const totalProfitToday = salesProfitToday + serviceProfitToday + ppobProfitToday;
  const totalTxnCountToday = todaySales.length + todayCompletedJobs.length + todayPpob.length;

  // 2. Cash drawer and Application totals
  // Active cash expected = Starting (say 2.500.000) + Cash Sales + Cashflow In - Cashflow Out
  const cashSalesTotal = sales.filter(s => s.paymentMethod === "Cash").reduce((acc, curr) => acc + curr.totalAmount, 0);
  const cashflowIn = cashflow.filter(cf => cf.type === "In").reduce((acc, curr) => acc + curr.amount, 0);
  const cashflowOut = cashflow.filter(cf => cf.type === "Out").reduce((acc, curr) => acc + curr.amount, 0);
  const expectedCashInLaci = 2500000 + cashSalesTotal + cashflowIn - cashflowOut;

  // App Balances Total
  const totalAppBalances = appBalances.reduce((acc, curr) => acc + curr.balance, 0);

  // 3. Transactions per Service breakdown
  const serviceBreakdown = [
    { name: "Penjualan Barang", count: todaySales.length, color: "#FBBF24" },
    { name: "Servis HP Selesai", count: todayCompletedJobs.length, color: "#3B82F6" },
    { name: "Transaksi PPOB", count: todayPpob.length, color: "#10B981" }
  ];

  // 4. Generate Daily/Weekly/Monthly data for trend charts
  // Mock timeline for visual excellence
  const last7DaysData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dayName = d.toLocaleDateString("id-ID", { weekday: "short" });
    const dayKey = d.toISOString().split("T")[0];

    // Filter sales on this day
    const daySales = sales.filter(s => s.createdAt.startsWith(dayKey));
    const sRev = daySales.reduce((acc, curr) => acc + curr.totalAmount, 0);
    const sProf = daySales.reduce((acc, curr) => acc + (curr.totalAmount - curr.totalCost), 0);

    // Filter PPOB
    const dayPpob = ppobTxns.filter(p => p.createdAt.startsWith(dayKey) && p.status === "Sukses");
    const pRev = dayPpob.reduce((acc, curr) => acc + curr.amount + curr.adminFee, 0);
    const pProf = dayPpob.reduce((acc, curr) => acc + curr.profit, 0);

    // Filter service completed
    const dayServices = services.filter(
      s => s.status === "Diambil" && s.history.some(h => h.status === "Diambil" && h.time.startsWith(dayKey))
    );
    const srvRev = dayServices.reduce((acc, curr) => acc + curr.costEstimate, 0);
    const srvProf = dayServices.reduce((acc, curr) => acc + Math.round(curr.costEstimate * 0.65), 0);

    return {
      name: dayName,
      Omzet: sRev + pRev + srvRev,
      Profit: sProf + pProf + srvProf
    };
  });

  const activeNotifs = notifications.filter(n => !n.read);

  return (
    <div className="space-y-6">
      {/* Upper Welcomer Panel */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-md gap-4">
        <div>
          <span className="text-xs text-amber-400 font-bold uppercase tracking-widest font-mono">
            {activeBranch?.name || "Dorve Terminal"}
          </span>
          <h2 className="text-2xl font-black text-white mt-1">
            Selamat Datang, {currentUser?.name}!
          </h2>
          <p className="text-sm text-gray-400 mt-1">
            Hak Akses: <strong className="text-white">{currentUser?.role}</strong> | Berikut adalah ikhtisar operasional POS Anda hari ini.
          </p>
        </div>

        {/* Notifications Alert pill */}
        <div className="flex items-center gap-3">
          {activeNotifs.length > 0 ? (
            <div className="flex items-center gap-2 bg-red-950/40 border border-red-500/30 px-4 py-2.5 rounded-xl text-red-300 text-sm">
              <AlertTriangle className="w-5 h-5 text-red-500 shrink-0 animate-bounce" />
              <div>
                <p className="font-bold">Ada {activeNotifs.length} Peringatan Penting!</p>
                <p className="text-xs text-gray-400">Selisih kas / saldo terdeteksi.</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center gap-2 bg-emerald-950/30 border border-emerald-500/20 px-4 py-2.5 rounded-xl text-emerald-400 text-sm">
              <BellRing className="w-5 h-5 text-emerald-500" />
              <span>Semua operasional berjalan lancar & seimbang</span>
            </div>
          )}
        </div>
      </div>

      {/* Main KPI Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Omzet Today Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm hover:border-amber-500/50 transition duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-400 tracking-wider uppercase font-mono">
              TOTAL OMZET HARI INI
            </span>
            <div className="p-2.5 rounded-xl bg-amber-400/10 text-amber-400">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-3">
            {formatIDR(totalOmzetToday)}
          </p>
          <div className="flex items-center gap-1 text-xs text-emerald-400 mt-2 font-medium">
            <ArrowUpRight className="w-4 h-4" />
            <span>+12.4% vs Kemarin</span>
          </div>
        </div>

        {/* Profit Today Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm hover:border-emerald-500/50 transition duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-400 tracking-wider uppercase font-mono">
              KEUNTUNGAN HARI INI
            </span>
            <div className="p-2.5 rounded-xl bg-emerald-400/10 text-emerald-400">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-3">
            {formatIDR(totalProfitToday)}
          </p>
          <div className="flex items-center gap-1 text-xs text-emerald-400 mt-2 font-medium">
            <ArrowUpRight className="w-4 h-4" />
            <span>+8.2% vs Kemarin</span>
          </div>
        </div>

        {/* Expected Cash Drawer Balance Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm hover:border-yellow-400/50 transition duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-400 tracking-wider uppercase font-mono">
              ESTIMASI KAS KASIR
            </span>
            <div className="p-2.5 rounded-xl bg-yellow-400/10 text-yellow-400">
              <Coins className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-3">
            {formatIDR(expectedCashInLaci)}
          </p>
          <p className="text-xs text-gray-400 mt-2 font-mono">
            Modal Awal: Rp 2.500.000
          </p>
        </div>

        {/* App Balances Total Card */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm hover:border-sky-500/50 transition duration-150">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-400 tracking-wider uppercase font-mono">
              TOTAL SALDO APLIKASI
            </span>
            <div className="p-2.5 rounded-xl bg-sky-500/10 text-sky-400">
              <Wallet className="w-5 h-5" />
            </div>
          </div>
          <p className="text-2xl font-black text-white mt-3">
            {formatIDR(totalAppBalances)}
          </p>
          <p className="text-xs text-gray-400 mt-2">
            Terbagi di <strong className="text-white">12 Aplikasi</strong> Transaksi
          </p>
        </div>
      </div>

      {/* Main Charts & Activity Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Graph Area */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm lg:col-span-2 flex flex-col justify-between">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-extrabold text-white text-lg">Grafik Omzet & Keuntungan</h3>
              <p className="text-xs text-gray-400">Tren performa keuangan 7 hari terakhir</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-mono">
              <div className="flex items-center gap-1.5 text-amber-400">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <span>Omzet</span>
              </div>
              <div className="flex items-center gap-1.5 text-emerald-400">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span>Keuntungan</span>
              </div>
            </div>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={last7DaysData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorOmzet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#FBBF24" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#FBBF24" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10B981" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#10B981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="name" stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <YAxis stroke="#9CA3AF" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#1F2937", borderColor: "#374151", borderRadius: 8 }}
                  labelStyle={{ color: "#F3F4F6", fontWeight: "bold" }}
                />
                <Area type="monotone" dataKey="Omzet" stroke="#FBBF24" strokeWidth={2.5} fillOpacity={1} fill="url(#colorOmzet)" />
                <Area type="monotone" dataKey="Profit" stroke="#10B981" strokeWidth={2.5} fillOpacity={1} fill="url(#colorProfit)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Transactions Breakdown by Service & Notifications */}
        <div className="flex flex-col gap-6">
          {/* Service count list */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm flex flex-col justify-between">
            <div>
              <h3 className="font-extrabold text-white text-md mb-1">Breakdown Layanan Hari Ini</h3>
              <p className="text-xs text-gray-400 mb-4">Jumlah transaksi berdasarkan kategori servis</p>
            </div>

            <div className="space-y-3.5">
              {serviceBreakdown.map((srv, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 rounded-xl bg-gray-800/40 border border-gray-800">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: srv.color }} />
                    <span className="text-sm font-semibold text-gray-200">{srv.name}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs text-gray-400">Total:</span>
                    <strong className="text-white text-md">{srv.count} Tx</strong>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-gray-800 text-center">
              <span className="text-xs text-gray-400">
                Total Transaksi Hari Ini: <strong className="text-white">{totalTxnCountToday}</strong>
              </span>
            </div>
          </div>

          {/* Quick Notifications Center */}
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm flex-1 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-3">
              <h3 className="font-extrabold text-white text-md">Pemberitahuan Sistem</h3>
              {activeNotifs.length > 0 && (
                <button
                  onClick={clearAllNotifications}
                  className="text-xs text-amber-400 hover:underline cursor-pointer"
                >
                  Tandai semua dibaca
                </button>
              )}
            </div>

            <div className="space-y-2.5 max-h-48 overflow-y-auto pr-1">
              {notifications.length === 0 ? (
                <div className="text-center py-6 text-xs text-gray-500 font-mono">
                  Tidak ada pemberitahuan sistem.
                </div>
              ) : (
                notifications.slice(0, 4).map((notif) => (
                  <div
                    key={notif.id}
                    className={`p-3 rounded-xl border text-xs relative ${
                      notif.read ? "bg-gray-800/20 border-gray-800 text-gray-400" : 
                      notif.type === "danger" ? "bg-red-950/20 border-red-500/30 text-red-200" :
                      notif.type === "warning" ? "bg-amber-950/20 border-amber-500/30 text-amber-200" :
                      "bg-blue-950/20 border-blue-500/30 text-blue-200"
                    }`}
                  >
                    <div className="flex justify-between items-start">
                      <span className="font-bold">{notif.title}</span>
                      {!notif.read && (
                        <button
                          onClick={() => markNotificationRead(notif.id)}
                          className="text-[10px] text-amber-400 hover:underline shrink-0"
                        >
                          Selesai
                        </button>
                      )}
                    </div>
                    <p className="mt-1 leading-relaxed">{notif.message}</p>
                    <span className="text-[9px] text-gray-500 block mt-1.5 font-mono">
                      {new Date(notif.createdAt).toLocaleTimeString("id-ID")}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Real-time App Balances Quick Grid */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm">
        <h3 className="font-extrabold text-white text-lg mb-1">Status 12 Aplikasi Transaksi</h3>
        <p className="text-xs text-gray-400 mb-4">Monitoring saldo terintegrasi di seluruh aplikasi transaksional</p>

        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3">
          {appBalances.slice(0, 12).map((app) => {
            const isLow = app.balance < 1500000;
            return (
              <div
                key={app.id}
                className={`p-3.5 rounded-xl border transition duration-150 ${
                  isLow
                    ? "bg-red-950/10 border-red-500/40 hover:border-red-500"
                    : "bg-gray-850 border-gray-800 hover:border-gray-700"
                }`}
              >
                <div className="flex justify-between items-start">
                  <span className="text-xs font-bold text-gray-300 truncate">{app.name}</span>
                  {isLow && (
                    <span className="text-[9px] px-1.5 py-0.5 bg-red-900 text-red-200 rounded-full font-bold">
                      LOW
                    </span>
                  )}
                </div>
                <p className={`text-sm font-extrabold mt-2 ${isLow ? "text-red-400" : "text-white"}`}>
                  {formatIDR(app.balance)}
                </p>
                <span className="text-[9px] text-gray-500 font-mono block mt-1">
                  Recon: {app.lastReconciled}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
