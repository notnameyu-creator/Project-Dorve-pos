export enum UserRole {
  SUPER_ADMIN = "Super Admin",
  OWNER = "Owner",
  ADMIN = "Admin",
  KEPALA_CABANG = "Kepala Cabang",
  KASIR = "Kasir",
  TEKNISI = "Teknisi"
}

export interface Branch {
  id: string;
  name: string;
  address: string;
}

export interface User {
  id: string;
  name: string;
  username: string;
  role: UserRole;
  pin: string;
  branchId: string; // "all" for Super Admin/Owner
}

export interface Product {
  id: string;
  barcode: string;
  name: string;
  category: string;
  costPrice: number;
  sellPrice: number;
  stock: number;
  branchId: string;
}

export interface ServiceHistoryEntry {
  status: "Masuk" | "Proses" | "Menunggu Sparepart" | "Selesai" | "Diambil";
  time: string;
  note: string;
  updatedBy: string;
}

export interface ServiceJob {
  id: string;
  serviceNumber: string;
  customerName: string;
  customerWA: string;
  deviceBrand: string;
  deviceType: string;
  imei: string;
  complaint: string;
  physicalCondition: string;
  costEstimate: number;
  technicianId: string;
  technicianName: string;
  status: "Masuk" | "Proses" | "Menunggu Sparepart" | "Selesai" | "Diambil";
  paymentStatus?: "Pending" | "Paid";
  readyForCashier?: boolean;
  serviceFee?: number;
  sparePartsTotal?: number;
  paymentAmount?: number;
  paymentMethod?: "Cash" | "Transfer" | "E-Wallet";
  paymentAt?: string;
  paymentNotes?: string;
  paidBy?: string;
  history: ServiceHistoryEntry[];
  photoBefore?: string; // base64 representation
  photoAfter?: string;  // base64 representation
  createdAt: string;
  branchId: string;
}

export interface SalesTxnItem {
  productId: string;
  productName: string;
  quantity: number;
  costPrice: number;
  sellPrice: number;
  discount: number;
}

export interface SalesTxn {
  id: string;
  txnNumber: string;
  items: SalesTxnItem[];
  totalAmount: number;
  totalCost: number;
  discount: number;
  paymentMethod: "Cash" | "Transfer" | "E-Wallet";
  createdAt: string;
  cashierName: string;
  branchId: string;
  serviceJobId?: string;
  serviceCustomerName?: string;
  notes?: string;
}

export interface PpobTxn {
  id: string;
  txnNumber: string;
  customerName: string;
  targetNumber: string;
  type: string; // e.g., "Transfer Bank", "Tarik Tunai", "Token PLN", etc.
  provider: string; // e.g., "BRI", "Mandiri", "Telkomsel", "PLN", etc.
  amount: number;
  adminFee: number;
  profit: number; // Admin Fee - Modal/Biaya vendor (or simple split)
  appUsedId: string; // reference to transaction app used
  status: "Sukses" | "Gagal" | "Pending";
  createdAt: string;
  cashierName: string;
  branchId: string;
  notes: string;
}

export interface Cashflow {
  id: string;
  type: "In" | "Out";
  amount: number;
  category: string;
  notes: string;
  photoProof?: string; // base64
  approvedBy?: string;
  createdAt: string;
  branchId: string;
}

export interface KasLaciRecord {
  id: string;
  date: string;
  cashierId: string;
  cashierName: string;
  expectedCash: number;
  actualCash: number;
  discrepancy: number;
  reason: string;
  denominations: {
    "100000": number;
    "50000": number;
    "20000": number;
    "10000": number;
    "5000": number;
    "2000": number;
    "1000": number;
    "500": number;
    "200": number;
    "100": number;
  };
  createdAt: string;
  branchId: string;
}

export interface AppBalance {
  id: string;
  name: string;
  balance: number;
  initialBalance: number;
  lastReconciled: string;
  branchId: string;
}

export interface AppMutation {
  id: string;
  appId: string;
  appName: string;
  type: "In" | "Out" | "Adjustment";
  amount: number;
  description: string;
  createdAt: string;
  branchId: string;
}

export interface ReconciliationDay {
  id: string;
  date: string;
  totalTxns: number;
  expectedCash: number;
  actualCash: number;
  cashDiscrepancy: number;
  appDiscrepancies: {
    appId: string;
    appName: string;
    expected: number;
    actual: number;
    diff: number;
  }[];
  notes: string;
  createdBy: string;
  createdAt: string;
  branchId: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "warning" | "info" | "success" | "danger";
  createdAt: string;
  read: boolean;
  branchId: string;
}
