import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { UserRole } from "../types";
import { KeyRound, Building2, User2, AlertCircle } from "lucide-react";

export const Login: React.FC = () => {
  const { branches, users, login } = useData();
  const [selectedBranchId, setSelectedBranchId] = useState<string>(" Pusat");
  const [selectedUserId, setSelectedUserId] = useState<string>("");
  const [pin, setPin] = useState<string>("");
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);

  // Filter users based on selected branch (or allow owners/supers to log in from anywhere)
  const filteredUsers = users.filter(
    u => u.branchId === selectedBranchId || u.role === UserRole.SUPER_ADMIN || u.role === UserRole.OWNER
  );

  const handlePinClick = (num: string) => {
    if (pin.length < 6) {
      setError("");
      setPin(prev => prev + num);
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPin("");
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedUserId) {
      setError("Silakan pilih staff terlebih dahulu!");
      return;
    }
    if (pin.length < 4) {
      setError("PIN harus diisi!");
      return;
    }

    setLoading(true);
    setError("");

    const targetUser = users.find(u => u.id === selectedUserId);
    if (!targetUser) {
      setError("Staff tidak ditemukan!");
      setLoading(false);
      return;
    }

    const success = await login(targetUser.username, pin, selectedBranchId);
    setLoading(false);
    
    if (!success) {
      setError("PIN yang Anda masukkan salah!");
      setPin("");
    }
  };

  // Trigger login when PIN reaches 6 characters if there is a selected user
  React.useEffect(() => {
    if (pin.length === 6 && selectedUserId) {
      handleSubmit();
    }
  }, [pin, selectedUserId]);

  return (
    <div className="min-h-screen bg-gray-950 flex flex-col justify-center items-center p-4 font-sans text-gray-100 selection:bg-amber-500 selection:text-black">
      {/* Brand logo card */}
      <div className="w-full max-w-md bg-gray-900 border border-gray-800 rounded-2xl shadow-2xl p-8 flex flex-col">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-amber-500 via-yellow-400 to-amber-600 shadow-lg shadow-amber-500/20 text-black font-extrabold text-2xl tracking-wider mb-3">
            D
          </div>
          <h1 className="text-3xl font-black tracking-tight text-white">
            DORVE <span className="text-amber-400 font-medium">POS</span>
          </h1>
          <p className="text-xs text-gray-400 mt-1 uppercase tracking-widest font-mono">
            Smart Repair & PPOB Terminal
          </p>
        </div>

        {error && (
          <div className="mb-4 bg-red-950/50 border border-red-500/50 text-red-200 text-sm p-3 rounded-xl flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Branch Selection */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 flex items-center gap-1">
              <Building2 className="w-3.5 h-3.5 text-amber-400" /> PILIH CABANG
            </label>
            <select
              value={selectedBranchId}
              onChange={(e) => {
                setSelectedBranchId(e.target.value);
                setSelectedUserId("");
                setPin("");
                setError("");
              }}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-amber-400 transition"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name} ({b.address.split(",")[0]})
                </option>
              ))}
            </select>
          </div>

          {/* User Selection */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-gray-400 flex items-center gap-1">
              <User2 className="w-3.5 h-3.5 text-amber-400" /> PILIH STAFF
            </label>
            <select
              value={selectedUserId}
              onChange={(e) => {
                setSelectedUserId(e.target.value);
                setPin("");
                setError("");
              }}
              className="w-full bg-gray-800 border border-gray-700 rounded-xl px-3.5 py-2.5 text-sm font-medium text-white focus:outline-none focus:border-amber-400 transition"
            >
              <option value="">-- Pilih Nama Staff --</option>
              {filteredUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          {/* PIN Input Display */}
          <div className="space-y-1 pt-2">
            <label className="text-xs font-semibold text-gray-400 flex items-center gap-1 justify-center">
              <KeyRound className="w-3.5 h-3.5 text-amber-400" /> MASUKKAN PIN
            </label>
            <div className="flex justify-center gap-3.5 py-4">
              {[0, 1, 2, 3, 4, 5].map((idx) => (
                <div
                  key={idx}
                  className={`w-4 h-4 rounded-full border-2 transition-all duration-150 ${
                    pin.length > idx
                      ? "bg-amber-400 border-amber-400 shadow-md shadow-amber-400/50 scale-110"
                      : "border-gray-600 bg-gray-800"
                  }`}
                />
              ))}
            </div>
          </div>

          {/* PIN Pad Grid */}
          <div className="grid grid-cols-3 gap-2 max-w-[280px] mx-auto pb-4">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((num) => (
              <button
                key={num}
                type="button"
                onClick={() => handlePinClick(num)}
                className="w-16 h-16 rounded-full bg-gray-800 hover:bg-gray-700 active:bg-amber-400 active:text-black font-semibold text-lg flex items-center justify-center border border-gray-700/50 transition cursor-pointer"
              >
                {num}
              </button>
            ))}
            <button
              type="button"
              onClick={handleClear}
              className="w-16 h-16 rounded-full text-xs font-bold text-red-400 hover:bg-red-950/20 flex items-center justify-center transition cursor-pointer"
            >
              CLEAR
            </button>
            <button
              type="button"
              onClick={() => handlePinClick("0")}
              className="w-16 h-16 rounded-full bg-gray-800 hover:bg-gray-700 active:bg-amber-400 active:text-black font-semibold text-lg flex items-center justify-center border border-gray-700/50 transition cursor-pointer"
            >
              0
            </button>
            <button
              type="button"
              onClick={handleBackspace}
              className="w-16 h-16 rounded-full text-xs font-bold text-amber-400 hover:bg-amber-950/20 flex items-center justify-center transition cursor-pointer"
            >
              DEL
            </button>
          </div>

          {/* Action Button */}
          <button
            type="submit"
            disabled={loading}
            className="w-full mt-4 bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 disabled:from-gray-700 disabled:to-gray-800 text-black font-bold py-3 px-4 rounded-xl shadow-lg transition duration-200 transform hover:-translate-y-0.5 active:translate-y-0 cursor-pointer"
          >
            {loading ? "Menghubungkan..." : "LOG IN KE TERMINAL"}
          </button>
        </form>

        <div className="mt-8 text-center border-t border-gray-800 pt-4">
          <p className="text-[10px] text-gray-500 font-mono">
            SECURE CLOUD POS | VERSION 2.4.0
          </p>
        </div>
      </div>
    </div>
  );
};
