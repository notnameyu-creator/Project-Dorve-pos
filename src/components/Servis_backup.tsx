import React, { useState } from "react";
import { useData } from "../lib/DataContext";
import { ServiceJob, UserRole } from "../types";
import {
  Wrench,
  Search,
  Plus,
  Printer,
  MessageSquare,
  Clock,
  History,
  FileCode,
  Smartphone,
  CheckCircle2,
  Trash2,
  Image as ImageIcon,
  User as UserIcon,
  HelpCircle,
  X
} from "lucide-react";

export const Servis: React.FC = () => {
  const {
    services,
    users,
    createServiceJob,
    updateServiceStatus,
    activeBranch
  } = useData();

  // Search and Filter states
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // Form toggles and values
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedJob, setSelectedJob] = useState<ServiceJob | null>(null);
  const [showStatusModal, setShowStatusModal] = useState(false);

  // Add Job Form State
  const [customerName, setCustomerName] = useState("");
  const [customerWA, setCustomerWA] = useState("");
  const [deviceBrand, setDeviceBrand] = useState("");
  const [deviceType, setDeviceType] = useState("");
  const [imei, setImei] = useState("");
  const [complaint, setComplaint] = useState("");
  const [physicalCondition, setPhysicalCondition] = useState("");
  const [costEstimate, setCostEstimate] = useState<number>(0);
  const [technicianId, setTechnicianId] = useState("");
  const [photoBefore, setPhotoBefore] = useState<string>("");

  // Update Status Form State
  const [nextStatus, setNextStatus] = useState<ServiceJob["status"]>("Proses");
  const [statusNote, setStatusNote] = useState("");
  const [photoAfter, setPhotoAfter] = useState<string>("");

  // Filter technicians
  const technicians = users.filter(u => u.role === UserRole.TEKNISI);

  // Base64 Reader Helper
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, target: "before" | "after") => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (target === "before") {
          setPhotoBefore(reader.result as string);
        } else {
          setPhotoAfter(reader.result as string);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateJob = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customerName || !customerWA || !deviceBrand || !deviceType || !complaint) {
      alert("Harap lengkapi semua field utama!");
      return;
    }

    // Format phone number to clean country-code format (e.g. 628...)
    let formattedWA = customerWA.replace(/\D/g, "");
    if (formattedWA.startsWith("0")) {
      formattedWA = "62" + formattedWA.slice(1);
    } else if (!formattedWA.startsWith("62")) {
      formattedWA = "62" + formattedWA;
    }

    const techUser = users.find(u => u.id === technicianId);

    const newJobData = {
      customerName,
      customerWA: formattedWA,
      branchId: activeBranch.id,
      deviceBrand,
      deviceType,
      imei,
      complaint,
      physicalCondition,
      costEstimate,
      technicianId,
      technicianName: techUser ? techUser.name : "Belum Ditentukan",
      status: "Masuk" as const,
      history: [
        {
          status: "Masuk" as const,
          time: new Date().toISOString(),
          note: "Servis baru didaftarkan ke sistem.",
          updatedBy: "Sistem POS"
        }
      ],
      photoBefore: photoBefore || undefined
    };

    try {
      await createServiceJob(newJobData);
      alert("Pendaftaran servis HP berhasil!");
      setShowAddModal(false);
      resetAddForm();
    } catch (err) {
      console.error(err);
      alert("Gagal menambahkan data servis!");
    }
  };

  const resetAddForm = () => {
    setCustomerName("");
    setCustomerWA("");
    setDeviceBrand("");
    setDeviceType("");
    setImei("");
    setComplaint("");
    setPhysicalCondition("");
    setCostEstimate(0);
    setTechnicianId("");
    setPhotoBefore("");
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedJob) return;

    try {
      await updateServiceStatus(selectedJob.id, nextStatus, statusNote);
      
      // Save photo after if specified
      if (photoAfter && nextStatus === "Selesai") {
        // Find existing service job and update its photoAfter locally / in DB
        const { db } = await import("../lib/firebase");
        const { doc, updateDoc } = await import("firebase/firestore");
        await updateDoc(doc(db, "services", selectedJob.id), { photoAfter });
      }

      alert(`Status servis berhasil diperbarui ke [${nextStatus}]`);
      setShowStatusModal(false);
      setStatusNote("");
      setPhotoAfter("");
      setSelectedJob(null);
    } catch (err) {
      console.error(err);
      alert("Gagal memperbarui status!");
    }
  };

  // WhatsApp link generator
  const getWAApiLink = (job: ServiceJob, note: string) => {
    const text = `Halo Bapak/Ibu *${job.customerName}*,\n\nKami menginfokan bahwa status perbaikan HP Anda (*${job.deviceBrand} ${job.deviceType}*) dengan nomor servis *${job.serviceNumber}* saat ini adalah: *${job.status.toUpperCase()}*.\n\nKeterangan: _${note || "Sedang ditangani oleh teknisi kami."}_\n\nTerima kasih atas kepercayaannya.\n- *${activeBranch?.name || "Dorve POS"}*`;
    return `https://wa.me/${job.customerWA}?text=${encodeURIComponent(text)}`;
  };

  // Print Receipt function
  const handlePrintJobCard = (job: ServiceJob) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const formattedCost = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(job.costEstimate);

    printWindow.document.write(`
      <html>
        <head>
          <title>Tanda Terima Servis - ${job.serviceNumber}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; font-size: 12px; margin: 20px; color: #000; }
            .header { text-align: center; border-bottom: 1px dashed #000; padding-bottom: 10px; margin-bottom: 15px; }
            .title { font-weight: bold; font-size: 16px; margin: 0; }
            .field { display: flex; justify-content: justify; margin-bottom: 5px; }
            .label { width: 140px; font-weight: bold; }
            .divider { border-bottom: 1px dashed #000; margin: 15px 0; }
            .footer { text-align: center; margin-top: 30px; font-size: 10px; }
            .photo-box { display: flex; gap: 10px; margin-top: 15px; }
            .photo-box img { width: 100px; height: 100px; border: 1px solid #ccc; object-fit: cover; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="header">
            <h2 class="title">DORVE SERVICE CENTER</h2>
            <p style="margin: 3px 0;">${activeBranch?.name || "Dorve POS"}</p>
            <p style="margin: 3px 0;">Tlp/WA: +${job.customerWA.substring(0, 4)}XXXXX</p>
            <p style="margin: 3px 0; font-size:10px;">${new Date(job.createdAt).toLocaleString("id-ID")}</p>
          </div>
          
          <div class="field"><span class="label">No. Servis:</span><span>${job.serviceNumber}</span></div>
          <div class="field"><span class="label">Nama Pelanggan:</span><span>${job.customerName}</span></div>
          <div class="field"><span class="label">No. WhatsApp:</span><span>+${job.customerWA}</span></div>
          <div class="field"><span class="label">HP / Tipe:</span><span>${job.deviceBrand} ${job.deviceType}</span></div>
          <div class="field"><span class="label">IMEI:</span><span>${job.imei || "-"}</span></div>
          <div class="field"><span class="label">Keluhan:</span><span>${job.complaint}</span></div>
          <div class="field"><span class="label">Kondisi Fisik:</span><span>${job.physicalCondition || "-"}</span></div>
          
          <div class="divider"></div>
          
          <div class="field" style="font-size: 14px; font-weight: bold;">
            <span class="label">Estimasi Biaya:</span><span>${formattedCost}</span>
          </div>
          <div class="field"><span class="label">Teknisi:</span><span>${job.technicianName}</span></div>
          <div class="field"><span class="label">Status Awal:</span><span>${job.status}</span></div>

          <div class="divider"></div>

          <p style="font-size: 9px; line-height: 1.3;">
            * PENTING: Tanda terima ini wajib dibawa saat pengambilan HP.<br/>
            * Kami tidak bertanggung jawab atas data yang hilang selama proses servis.<br/>
            * Barang yang tidak diambil dalam 30 hari di luar tanggung jawab kami.
          </p>

          <div class="footer">
            <p>Terima Kasih Atas Kunjungan Anda</p>
            <p>Dorve POS System</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Filter & Search services
  const filteredServices = services.filter((job) => {
    const matchQuery =
      job.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.serviceNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.deviceBrand.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.deviceType.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchStatus = statusFilter === "all" ? true : job.status === statusFilter;

    return matchQuery && matchStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header and Add Action */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <Wrench className="w-6 h-6 text-amber-400" /> Modul Servis HP & Gadget
          </h2>
          <p className="text-xs text-gray-400">Penerimaan, perbaikan, tracking status, dan pengiriman notifikasi WhatsApp</p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="bg-amber-400 hover:bg-amber-500 text-black font-extrabold px-5 py-3 rounded-xl flex items-center justify-center gap-2 transition cursor-pointer self-start md:self-auto shadow-lg shadow-amber-400/10"
        >
          <Plus className="w-5 h-5" /> PENERIMAAN BARU
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-gray-500" />
          <input
            type="text"
            placeholder="Cari berdasarkan No. Servis, nama pelanggan, merk, atau tipe HP..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl pl-11 pr-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400 transition"
          />
        </div>

        <div className="w-full md:w-56">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-full bg-gray-850 border border-gray-700 rounded-xl px-4 py-3 text-sm text-white focus:outline-none focus:border-amber-400 transition"
          >
            <option value="all">Semua Status</option>
            <option value="Masuk">Masuk (Antrean)</option>
            <option value="Proses">Sedang Dikerjakan</option>
            <option value="Menunggu Sparepart">Menunggu Sparepart</option>
            <option value="Selesai">Selesai Perbaikan</option>
            <option value="Diambil">Sudah Diambil</option>
          </select>
        </div>
      </div>

      {/* Jobs Grid list */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredServices.length === 0 ? (
          <div className="col-span-full bg-gray-900 border border-gray-800 rounded-2xl py-12 text-center text-gray-500 font-mono">
            Tidak ada pekerjaan servis yang terdaftar / cocok dengan filter.
          </div>
        ) : (
          filteredServices.map((job) => {
            const isCompleted = job.status === "Selesai" || job.status === "Diambil";
            return (
              <div
                key={job.id}
                className="bg-gray-900 border border-gray-800 hover:border-gray-750 rounded-2xl shadow-sm flex flex-col justify-between overflow-hidden relative"
              >
                {/* Upper card info */}
                <div className="p-5 border-b border-gray-800">
                  <div className="flex justify-between items-start gap-2">
                    <span className="text-[10px] bg-gray-800 border border-gray-700 rounded-lg px-2 py-1 font-mono font-bold text-gray-400">
                      {job.serviceNumber}
                    </span>
                    <span
                      className={`text-[10px] px-2.5 py-1 rounded-full font-bold uppercase tracking-wider ${
                        job.status === "Masuk"
                          ? "bg-amber-400/10 text-amber-400 border border-amber-400/30"
                          : job.status === "Proses"
                          ? "bg-blue-400/10 text-blue-400 border border-blue-400/30"
                          : job.status === "Menunggu Sparepart"
                          ? "bg-purple-400/10 text-purple-400 border border-purple-400/30"
                          : job.status === "Selesai"
                          ? "bg-emerald-400/10 text-emerald-400 border border-emerald-400/30"
                          : "bg-gray-500/10 text-gray-400 border border-gray-500/30"
                      }`}
                    >
                      {job.status}
                    </span>
                  </div>

                  <h3 className="font-extrabold text-white text-md mt-3 flex items-center gap-1.5">
                    <Smartphone className="w-4 h-4 text-amber-400 shrink-0" />
                    {job.deviceBrand} {job.deviceType}
                  </h3>
                  
                  <div className="mt-2 text-xs text-gray-400 space-y-1 font-medium">
                    <p>Pelanggan: <strong className="text-white">{job.customerName}</strong></p>
                    <p>WhatsApp: <span className="text-amber-400 font-mono">+{job.customerWA}</span></p>
                    <p>IMEI: <span className="font-mono">{job.imei || "Tidak ada IMEI"}</span></p>
                  </div>

                  <div className="mt-3.5 bg-gray-850/50 p-2.5 rounded-xl border border-gray-800/80 text-xs">
                    <p className="text-gray-400 font-bold uppercase text-[9px] tracking-wider mb-1 font-mono">KELUHAN:</p>
                    <p className="text-gray-200 line-clamp-2 leading-relaxed">{job.complaint}</p>
                  </div>

                  <div className="mt-2 text-xs flex justify-between text-gray-400">
                    <span>Fisik: <strong className="text-gray-200">{job.physicalCondition || "-"}</strong></span>
                    <span>Teknisi: <strong className="text-gray-200">{job.technicianName}</strong></span>
                  </div>
                </div>

                {/* Bottom action bar */}
                <div className="p-4 bg-gray-850/50 flex items-center justify-between gap-2">
                  <div className="text-left">
                    <p className="text-[10px] text-gray-500 font-mono">ESTIMASI BIAYA</p>
                    <p className="text-sm font-black text-white">
                      {new Intl.NumberFormat("id-ID", {
                        style: "currency",
                        currency: "IDR",
                        maximumFractionDigits: 0
                      }).format(job.costEstimate)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {/* Print Button */}
                    <button
                      onClick={() => handlePrintJobCard(job)}
                      title="Cetak Tanda Terima"
                      className="p-2.5 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl border border-gray-700 cursor-pointer transition"
                    >
                      <Printer className="w-4.5 h-4.5" />
                    </button>

                    {/* WhatsApp notification link */}
                    <a
                      href={getWAApiLink(job, `Status HP Anda sekarang [${job.status}].`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Kirim WA"
                      className="p-2.5 bg-emerald-950/40 hover:bg-emerald-900 border border-emerald-500/30 text-emerald-400 rounded-xl cursor-pointer transition"
                    >
                      <MessageSquare className="w-4.5 h-4.5" />
                    </a>

                    {/* Update Status trigger button */}
                    <button
                      onClick={() => {
                        setSelectedJob(job);
                        setNextStatus(job.status);
                        setShowStatusModal(true);
                      }}
                      className="px-3 py-2.5 bg-amber-400 hover:bg-amber-500 text-black font-extrabold text-xs rounded-xl cursor-pointer transition"
                    >
                      UPDATE STATUS
                    </button>
                  </div>
                </div>

                {/* Show thumbnail if before/after picture present */}
                {(job.photoBefore || job.photoAfter) && (
                  <div className="absolute top-1.5 left-1.5 flex gap-1 z-10 opacity-70 hover:opacity-100 transition duration-150">
                    {job.photoBefore && (
                      <span className="text-[8px] bg-black/80 px-1 rounded text-yellow-400 font-bold">
                        FOTO SEBELUM
                      </span>
                    )}
                    {job.photoAfter && (
                      <span className="text-[8px] bg-black/80 px-1 rounded text-emerald-400 font-bold">
                        FOTO SESUDAH
                      </span>
                    )}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Add Reception Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-lg p-6 my-8 relative flex flex-col justify-between">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-white text-lg flex items-center gap-2 mb-4 border-b border-gray-800 pb-3">
              <Plus className="w-5 h-5 text-amber-400" /> Penerimaan Servis HP Baru
            </h3>

            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NAMA PELANGGAN *</label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="Nama lengkap"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NO WHATSAPP *</label>
                  <input
                    type="text"
                    required
                    value={customerWA}
                    onChange={(e) => setCustomerWA(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="Contoh: 08123456789"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">MERK HP *</label>
                  <input
                    type="text"
                    required
                    value={deviceBrand}
                    onChange={(e) => setDeviceBrand(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="Apple, Samsung, Xiaomi..."
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">TIPE HP *</label>
                  <input
                    type="text"
                    required
                    value={deviceType}
                    onChange={(e) => setDeviceType(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="iPhone 11, Galaxy S20..."
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NOMOR IMEI</label>
                  <input
                    type="text"
                    value={imei}
                    onChange={(e) => setImei(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="IMEI HP jika ada"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">FISIK HP</label>
                  <input
                    type="text"
                    value={physicalCondition}
                    onChange={(e) => setPhysicalCondition(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="Lecet pemakaian, retak..."
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">KELUHAN UTAMA *</label>
                <textarea
                  required
                  value={complaint}
                  onChange={(e) => setComplaint(e.target.value)}
                  rows={2}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400 resize-none"
                  placeholder="Deskripsi masalah HP..."
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">ESTIMASI BIAYA (RP)</label>
                  <input
                    type="number"
                    value={costEstimate}
                    onChange={(e) => setCostEstimate(Number(e.target.value))}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                    placeholder="0"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">TUGASKAN TEKNISI</label>
                  <select
                    value={technicianId}
                    onChange={(e) => setTechnicianId(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
                  >
                    <option value="">-- Pilih Teknisi --</option>
                    {technicians.map(t => (
                      <option key={t.id} value={t.id}>{t.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1 bg-gray-850 p-3 rounded-xl border border-gray-800">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono block mb-1">
                  <ImageIcon className="inline w-3.5 h-3.5 text-amber-400 mr-1" /> UPLOAD FOTO SEBELUM SERVIS
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handlePhotoUpload(e, "before")}
                  className="text-xs text-gray-400 cursor-pointer"
                />
                {photoBefore && (
                  <div className="mt-2 text-center">
                    <img
                      src={photoBefore}
                      alt="Before repair"
                      className="inline-block max-h-24 rounded border border-gray-700 object-cover"
                    />
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 px-4 rounded-xl shadow-lg transition"
              >
                DAFTARKAN HP & PRINT TANDA TERIMA
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Update Status Modal */}
      {showStatusModal && selectedJob && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => {
                setShowStatusModal(false);
                setSelectedJob(null);
              }}
              className="absolute right-4 top-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-white text-lg mb-4 border-b border-gray-800 pb-3">
              Update Status: {selectedJob.serviceNumber}
            </h3>

            <form onSubmit={handleUpdateStatus} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">STATUS BERIKUTNYA</label>
                <select
                  value={nextStatus}
                  onChange={(e) => setNextStatus(e.target.value as ServiceJob["status"])}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                >
                  <option value="Masuk">Masuk (Antrean)</option>
                  <option value="Proses">Sedang Dikerjakan (Proses)</option>
                  <option value="Menunggu Sparepart">Menunggu Sparepart</option>
                  <option value="Selesai">Selesai Perbaikan</option>
                  <option value="Diambil">Sudah Diambil (Selesai Kasir)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">CATATAN PERKEMBANGAN *</label>
                <input
                  type="text"
                  required
                  value={statusNote}
                  onChange={(e) => setStatusNote(e.target.value)}
                  placeholder="Contoh: Mengganti komponen IC Charger / Suku cadang LCD terpasang..."
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
                />
              </div>

              {/* If Next Status is Selesai, show sesudah upload */}
              {nextStatus === "Selesai" && (
                <div className="space-y-1 bg-gray-850 p-3 rounded-xl border border-gray-800">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono block mb-1">
                    <ImageIcon className="inline w-3.5 h-3.5 text-amber-400 mr-1" /> UPLOAD FOTO HP SELESAI SERVIS
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handlePhotoUpload(e, "after")}
                    className="text-xs text-gray-400 cursor-pointer"
                  />
                  {photoAfter && (
                    <div className="mt-2 text-center">
                      <img
                        src={photoAfter}
                        alt="After repair"
                        className="inline-block max-h-24 rounded border border-gray-700 object-cover"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* Display WA Trigger Checkbox representation */}
              <div className="bg-emerald-950/20 border border-emerald-500/20 p-3 rounded-xl text-xs text-emerald-300 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <span>Menyimpan status ini akan merekam mutasi riwayat dan membuat tautan notifikasi WhatsApp otomatis.</span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowStatusModal(false);
                    setSelectedJob(null);
                  }}
                  className="flex-1 bg-gray-800 hover:bg-gray-750 text-white font-extrabold py-3 rounded-xl transition cursor-pointer"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer shadow-lg shadow-amber-400/10"
                >
                  SIMPAN STATUS
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
