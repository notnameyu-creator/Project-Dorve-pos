import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { UserRole } from "../types";
import { Settings as SettingsIcon, Building2, UserPlus, Users, Plus, Shield, RefreshCw } from "lucide-react";

export const Settings: React.FC = () => {
  const {
    branches,
    users,
    currentUser,
    activeBranch,
    switchBranch
  } = useData();

  // New Branch states
  const [newBranchName, setNewBranchName] = useState("");
  const [newBranchAddress, setNewBranchAddress] = useState("");

  // New User states
  const [newUserName, setNewUserName] = useState("");
  const [newUserUsername, setNewUserUsername] = useState("");
  const [newUserPin, setNewUserPin] = useState("");
  const [newUserRole, setNewUserRole] = useState<UserRole>(UserRole.KASIR);
  const [newUserBranch, setNewUserBranch] = useState(" Pusat");

  const isSuperAdminOrOwner =
    currentUser?.role === UserRole.SUPER_ADMIN ||
    currentUser?.role === UserRole.OWNER;

  const handleAddBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName || !newBranchAddress) return;

    try {
      const { db } = await import("../lib/firebase");
      const { doc, setDoc } = await import("firebase/firestore");
      const id = `cabang_${Date.now()}`;
      await setDoc(doc(db, "branches", id), {
        id,
        name: newBranchName,
        address: newBranchAddress
      });
      alert("Cabang baru berhasil didaftarkan!");
      setNewBranchName("");
      setNewBranchAddress("");
    } catch (err) {
      console.error(err);
      alert("Gagal menambahkan cabang!");
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName || !newUserUsername || !newUserPin) return;

    try {
      const { db } = await import("../lib/firebase");
      const { doc, setDoc } = await import("firebase/firestore");
      const id = `usr_${Date.now()}`;
      await setDoc(doc(db, "users", id), {
        id,
        name: newUserName,
        username: newUserUsername.toLowerCase(),
        pin: newUserPin,
        role: newUserRole,
        branchId: newUserBranch
      });
      alert("Akun staff baru berhasil dibuat!");
      setNewUserName("");
      setNewUserUsername("");
      setNewUserPin("");
    } catch (err) {
      console.error(err);
      alert("Gagal membuat akun staff!");
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start font-sans">
      {/* LEFT COLUMN: Switch Active Branch Session & Staff List (cols-7) */}
      <div className="lg:col-span-7 space-y-6">
        {/* Quick Branch Switcher */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm space-y-3">
          <h3 className="font-extrabold text-white text-md flex items-center gap-2 border-b border-gray-800 pb-3">
            <RefreshCw className="w-5 h-5 text-amber-400" /> Alihkan Sesi Cabang Kerja
          </h3>
          <p className="text-xs text-gray-400">
            Anda login sebagai <strong className="text-white">{currentUser?.name}</strong> ({currentUser?.role}). 
            Gunakan dropdown ini untuk mengalihkan sesi operasional Anda ke cabang lain.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 pt-1">
            <div className="space-y-1">
              <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">CABANG AKTIF SAAT INI</label>
              <select
                value={activeBranch?.id || ""}
                onChange={(e) => switchBranch(e.target.value)}
                className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none"
              >
                {branches.map(b => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </div>

            <div className="bg-gray-850 p-3.5 rounded-xl border border-gray-800 text-[11px] text-gray-400 flex flex-col justify-center">
              <p>📍 Alamat Cabang Terpilih:</p>
              <p className="text-white font-bold mt-1">{activeBranch?.address || "Belum ada alamat"}</p>
            </div>
          </div>
        </div>

        {/* Staff / Employees List */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-sm space-y-4">
          <h3 className="font-extrabold text-white text-md flex items-center gap-2 border-b border-gray-800 pb-3">
            <Users className="w-5 h-5 text-amber-400" /> Daftar Pengguna & Hak Akses Staff
          </h3>

          <div className="space-y-3.5 max-h-96 overflow-y-auto pr-1">
            {users.map((staff) => {
              const staffBranchName = branches.find(b => b.id === staff.branchId)?.name || "Semua Cabang";
              return (
                <div key={staff.id} className="p-4 bg-gray-850/60 rounded-xl border border-gray-800 flex justify-between items-center text-xs">
                  <div>
                    <span className="font-bold text-gray-100 text-sm block">{staff.name}</span>
                    <span className="text-[10px] text-gray-500 font-mono block mt-1">Username: @{staff.username} | PIN: {staff.pin}</span>
                  </div>

                  <div className="text-right">
                    <span className="px-2.5 py-1 bg-amber-400/10 text-amber-400 border border-amber-400/20 rounded-full font-bold uppercase text-[9px] tracking-wider block">
                      {staff.role}
                    </span>
                    <span className="text-[10px] text-gray-400 block mt-1.5 font-bold">
                      {staffBranchName}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* RIGHT COLUMN: Add Branch & Add User Forms (cols-5) */}
      <div className="lg:col-span-5 space-y-6">
        {isSuperAdminOrOwner ? (
          <>
            {/* Add Branch Form */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg space-y-4">
              <h3 className="font-extrabold text-white text-md flex items-center gap-2 border-b border-gray-800 pb-3">
                <Building2 className="w-5 h-5 text-amber-400" /> Daftarkan Cabang Baru
              </h3>

              <form onSubmit={handleAddBranch} className="space-y-4 text-xs">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NAMA CABANG BARU *</label>
                  <input
                    type="text"
                    required
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    placeholder="Contoh: Dorve POS Bekasi"
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">ALAMAT LENGKAP CABANG *</label>
                  <input
                    type="text"
                    required
                    value={newBranchAddress}
                    onChange={(e) => setNewBranchAddress(e.target.value)}
                    placeholder="Alamat ruko/lokasi cabang..."
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-2.5 rounded-xl transition cursor-pointer"
                >
                  TAMBAH CABANG
                </button>
              </form>
            </div>

            {/* Add User / Staff Form */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg space-y-4">
              <h3 className="font-extrabold text-white text-md flex items-center gap-2 border-b border-gray-800 pb-3">
                <UserPlus className="w-5 h-5 text-amber-400" /> Buat Akun Staff Baru
              </h3>

              <form onSubmit={handleAddUser} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NAMA LENGKAP *</label>
                    <input
                      type="text"
                      required
                      value={newUserName}
                      onChange={(e) => setNewUserName(e.target.value)}
                      placeholder="Nama staff"
                      className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">USERNAME *</label>
                    <input
                      type="text"
                      required
                      value={newUserUsername}
                      onChange={(e) => setNewUserUsername(e.target.value)}
                      placeholder="username"
                      className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">PIN LOGIN (4-6 DIGIT) *</label>
                    <input
                      type="password"
                      required
                      value={newUserPin}
                      onChange={(e) => setNewUserPin(e.target.value)}
                      placeholder="6 angka"
                      className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">CABANG TUGAS</label>
                    <select
                      value={newUserBranch}
                      onChange={(e) => setNewUserBranch(e.target.value)}
                      className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                    >
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">HAK AKSES / JABATAN ROLE</label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none"
                  >
                    <option value={UserRole.KASIR}>Kasir</option>
                    <option value={UserRole.TEKNISI}>Teknisi (HP Repair)</option>
                    <option value={UserRole.KEPALA_CABANG}>Kepala Cabang</option>
                    <option value={UserRole.ADMIN}>Admin</option>
                    <option value={UserRole.OWNER}>Owner (Pemilik)</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-2.5 rounded-xl transition cursor-pointer"
                >
                  BUAT AKUN STAFF
                </button>
              </form>
            </div>
          </>
        ) : (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 text-center text-gray-500 text-xs py-12">
            <Shield className="w-8 h-8 text-red-500/50 mx-auto mb-2" />
            <span>Form manajemen cabang & pembuatan staff hanya dapat diakses oleh Owner atau Super Admin.</span>
          </div>
        )}
      </div>
    </div>
  );
};
