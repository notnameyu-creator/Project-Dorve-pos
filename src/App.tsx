import React, { useState } from "react";
import { DataProvider, useData } from "./lib/DataContext";
import { Login } from "./components/Login";
import { Dashboard } from "./components/Dashboard";
import { Penjualan } from "./components/Penjualan";
import { Servis } from "./components/Servis";
import { Ppob } from "./components/Ppob";
import { CashflowComp } from "./components/Cashflow";
import { KasLaci } from "./components/KasLaci";
import { SaldoApps } from "./components/SaldoApps";
import { Recons } from "./components/Recons";
import { Laporan } from "./components/Laporan";
import { Settings } from "./components/Settings";

import {
  LayoutDashboard,
  ShoppingBag,
  Wrench,
  Zap,
  TrendingUp,
  Coins,
  Wallet,
  RefreshCw,
  FileText,
  Settings as SettingsIcon,
  LogOut,
  Menu,
  X,
  User,
  Building2
} from "lucide-react";

const AppContent: React.FC = () => {
  const { currentUser, activeBranch, logout } = useData();
  const [activeMenu, setActiveMenu] = useState<string>("dashboard");
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);

  // Authentication Guard
  if (!currentUser) {
    return <Login />;
  }

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "penjualan", label: "Penjualan & Stok", icon: ShoppingBag },
    { id: "servis", label: "Servis HP", icon: Wrench },
    { id: "ppob", label: "PPOB & BRILink", icon: Zap },
    { id: "cashflow", label: "Aliran Kas", icon: TrendingUp },
    { id: "kaslaci", label: "Kas Laci", icon: Coins },
    { id: "saldoapps", label: "Saldo Aplikasi", icon: Wallet },
    { id: "recons", label: "Rekonsiliasi EOD", icon: RefreshCw },
    { id: "laporan", label: "Laporan & Audit", icon: FileText },
    { id: "settings", label: "Pengaturan", icon: SettingsIcon }
  ];

  const renderActiveComponent = () => {
    switch (activeMenu) {
      case "dashboard":
        return <Dashboard />;
      case "penjualan":
        return <Penjualan />;
      case "servis":
        return <Servis />;
      case "ppob":
        return <Ppob />;
      case "cashflow":
        return <CashflowComp />;
      case "kaslaci":
        return <KasLaci />;
      case "saldoapps":
        return <SaldoApps />;
      case "recons":
        return <Recons />;
      case "laporan":
        return <Laporan />;
      case "settings":
        return <Settings />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] flex flex-col font-sans">
      {/* GLOBAL TOP NAV BAR */}
      <header className="bg-gray-950 border-b border-gray-900 h-16 px-4 md:px-6 flex items-center justify-between sticky top-0 z-40 select-none">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-1.5 hover:bg-gray-900 rounded-lg text-gray-400 hover:text-white md:hidden cursor-pointer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-amber-400 rounded-lg flex items-center justify-center text-black font-black font-mono shadow-md shadow-amber-400/20">
              D
            </div>
            <div>
              <h1 className="text-sm font-black text-white tracking-tight leading-tight">DORVE POS</h1>
              <p className="text-[9px] text-amber-400 font-bold uppercase tracking-widest leading-none font-mono">Terminal</p>
            </div>
          </div>
        </div>

        {/* Center: Branch Details */}
        <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-gray-900/60 border border-gray-800 rounded-xl text-xs text-gray-400">
          <Building2 className="w-3.5 h-3.5 text-amber-400" />
          <span>Sesi Kerja: <strong className="text-white font-extrabold">{activeBranch?.name || "Utama"}</strong></span>
        </div>

        {/* Right: Cashier Session and Logout */}
        <div className="flex items-center gap-4 text-xs font-sans">
          <div className="hidden sm:flex flex-col items-end">
            <span className="font-bold text-gray-200 flex items-center gap-1">
              <User className="w-3.5 h-3.5 text-amber-400" /> {currentUser.name}
            </span>
            <span className="text-[9px] text-gray-500 uppercase tracking-wider font-mono font-bold mt-0.5">
              {currentUser.role}
            </span>
          </div>

          <button
            onClick={() => {
              if (confirm("Apakah Anda yakin ingin keluar dari sesi POS ini?")) {
                logout();
              }
            }}
            className="p-2 bg-red-950/20 border border-red-500/30 text-red-400 hover:text-white hover:bg-red-600 rounded-xl transition flex items-center gap-1.5 font-bold cursor-pointer"
            title="Keluar Sesi"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden md:inline text-[10px] tracking-wider uppercase font-mono">LOGOUT</span>
          </button>
        </div>
      </header>

      <div className="flex flex-1 relative">
        {/* DESKTOP SIDEBAR (Static/Persistent cols-60) */}
        <aside className="hidden md:flex flex-col w-60 bg-gray-950 border-r border-gray-900 p-4 shrink-0 h-[calc(100vh-64px)] sticky top-16 overflow-y-auto">
          <nav className="space-y-1.5 flex-1 select-none">
            {menuItems.map((item) => {
              const IconComponent = item.icon;
              const isActive = activeMenu === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveMenu(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                    isActive
                      ? "bg-amber-400 text-black shadow-md shadow-amber-400/10"
                      : "text-gray-400 hover:text-white hover:bg-gray-900"
                  }`}
                >
                  <IconComponent className={`w-4 h-4 shrink-0 ${isActive ? "text-black" : "text-gray-400"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
          
          <div className="border-t border-gray-900 pt-3 text-center text-[10px] text-gray-600 font-mono">
            Dorve POS Enterprise v1.1
          </div>
        </aside>

        {/* MOBILE DRAWER SIDEBAR */}
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-30 md:hidden flex select-none">
            {/* Backdrop */}
            <div className="fixed inset-0 bg-black/80" onClick={() => setMobileMenuOpen(false)} />
            
            {/* Drawer body */}
            <div className="relative flex flex-col w-64 max-w-xs bg-gray-950 h-full p-4 border-r border-gray-900">
              <div className="flex items-center justify-between mb-6 pb-2 border-b border-gray-900">
                <span className="text-xs text-gray-400 font-extrabold font-mono uppercase tracking-widest">MENU OPERASIONAL</span>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 text-gray-500 hover:text-white"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <nav className="space-y-1.5 flex-1 overflow-y-auto">
                {menuItems.map((item) => {
                  const IconComponent = item.icon;
                  const isActive = activeMenu === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setActiveMenu(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer text-left ${
                        isActive
                          ? "bg-amber-400 text-black shadow-md shadow-amber-400/10"
                          : "text-gray-400 hover:text-white hover:bg-gray-900"
                      }`}
                    >
                      <IconComponent className={`w-4 h-4 shrink-0 ${isActive ? "text-black" : "text-gray-400"}`} />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </nav>

              <div className="mt-4 pt-4 border-t border-gray-900 text-[10px] text-gray-600 font-mono text-center">
                Dorve POS Mobile v1.1
              </div>
            </div>
          </div>
        )}

        {/* MAIN DISPLAY WORKSPACE CONTAINER */}
        <main className="flex-1 p-4 md:p-6 lg:p-8 overflow-x-hidden min-h-[calc(100vh-64px)]">
          {renderActiveComponent()}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <DataProvider>
      <AppContent />
    </DataProvider>
  );
}
