import {
  collection,
  doc,
  getDocs,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  writeBatch
} from "firebase/firestore";
import { db } from "./firebase";
import {
  UserRole,
  Branch,
  User,
  Product,
  ServiceJob,
  SalesTxn,
  SalesTxnItem,
  PpobTxn,
  Cashflow,
  KasLaciRecord,
  AppBalance,
  AppMutation,
  ReconciliationDay,
  AppNotification
} from "../types";

// Fallback mock data in case Firestore is provisioning or fails
const defaultBranches: Branch[] = [
  { id: " Pusat", name: "Dorve POS Pusat", address: "Jl. Margonda Raya No. 12, Depok" },
  { id: "cabang_bdg", name: "Dorve POS Bandung", address: "Jl. Dago No. 45, Bandung" },
  { id: "cabang_sby", name: "Dorve POS Surabaya", address: "Jl. Tunjungan No. 88, Surabaya" }
];

const defaultUsers: User[] = [
  { id: "usr_owner", name: "Aris Dorve (Owner)", username: "owner", role: UserRole.OWNER, pin: "111111", branchId: " Pusat" },
  { id: "usr_super", name: "Super Admin Dorve", username: "superadmin", role: UserRole.SUPER_ADMIN, pin: "123456", branchId: "all" },
  { id: "usr_kepala", name: "Budi Santoso", username: "kepala", role: UserRole.KEPALA_CABANG, pin: "222222", branchId: "cabg_bdg" },
  { id: "usr_kasir1", name: "Siti Rahma", username: "kasir1", role: UserRole.KASIR, pin: "333333", branchId: " Pusat" },
  { id: "usr_kasir2", name: "Rian Hidayat", username: "kasir2", role: UserRole.KASIR, pin: "333333", branchId: "cabang_bdg" },
  { id: "usr_teknisi", name: "Dani Repair", username: "teknisi", role: UserRole.TEKNISI, pin: "444444", branchId: " Pusat" }
];

const defaultProducts: Product[] = [
  { id: "prod_1", barcode: "888123456001", name: "LCD Touchscreen iPhone 11 Original", category: "Sparepart", costPrice: 450000, sellPrice: 850000, stock: 15, branchId: " Pusat" },
  { id: "prod_2", barcode: "888123456002", name: "Baterai Samsung Galaxy S20 Ultra", category: "Sparepart", costPrice: 200000, sellPrice: 380000, stock: 8, branchId: " Pusat" },
  { id: "prod_3", barcode: "888123456003", name: "Charger Anker Nano 20W Type-C", category: "Aksesoris", costPrice: 120000, sellPrice: 220000, stock: 25, branchId: " Pusat" },
  { id: "prod_4", barcode: "888123456004", name: "Tempered Glass King Kong iPhone 13", category: "Aksesoris", costPrice: 150000, sellPrice: 250000, stock: 40, branchId: " Pusat" },
  { id: "prod_5", barcode: "888123456005", name: "HP Xiaomi Redmi Note 12 Pro (Bekas)", category: "Handphone", costPrice: 2100000, sellPrice: 2600000, stock: 3, branchId: " Pusat" },
  { id: "prod_6", barcode: "888123456006", name: "HP iPhone 12 Pro Max 128GB (Bekas)", category: "Handphone", costPrice: 7500000, sellPrice: 8900000, stock: 2, branchId: " Pusat" },
  
  // Bandung products
  { id: "prod_b1", barcode: "888123456001", name: "LCD Touchscreen iPhone 11 Original", category: "Sparepart", costPrice: 450000, sellPrice: 850000, stock: 5, branchId: "cabang_bdg" },
  { id: "prod_b3", barcode: "888123456003", name: "Charger Anker Nano 20W Type-C", category: "Aksesoris", costPrice: 120000, sellPrice: 220000, stock: 12, branchId: "cabang_bdg" }
];

const defaultApps = [
  "BRIMO", "BRILink Mobile", "Fastpay", "Payfazz", "Mitra Shopee", "Mitra Tokopedia",
  "DANA Bisnis", "OVO Merchant", "MotionPay", "Bank BCA", "Bank Mandiri", "Bank BNI"
];

const defaultAppBalances = (branchId: string): AppBalance[] => {
  return defaultApps.map((appName, i) => ({
    id: `app_${branchId}_${i + 1}`,
    name: appName,
    balance: 5000000 + (i * 500000), // different balances for realism
    initialBalance: 5000000 + (i * 500000),
    lastReconciled: new Date().toISOString().split("T")[0],
    branchId: branchId
  }));
};

const defaultNotifications: AppNotification[] = [
  { id: "notif_1", title: "Peringatan Saldo", message: "Saldo BRILink Mobile di Cabang Pusat menipis di bawah Rp 1.500.000!", type: "warning", createdAt: new Date(Date.now() - 3600000).toISOString(), read: false, branchId: " Pusat" },
  { id: "notif_2", title: "Stok Menipis", message: "Stok Baterai Samsung Galaxy S20 Ultra tersisa 2 unit!", type: "info", createdAt: new Date(Date.now() - 7200000).toISOString(), read: false, branchId: " Pusat" }
];

// Helper to seed database if empty
export async function seedDatabaseIfEmpty() {
  try {
    const branchesSnap = await getDocs(collection(db, "branches"));
    if (branchesSnap.empty) {
      console.log("Database is empty. Seeding default data...");
      
      // 1. Seed Branches
      for (const branch of defaultBranches) {
        await setDoc(doc(db, "branches", branch.id), branch);
      }
      
      // 2. Seed Users
      for (const user of defaultUsers) {
        await setDoc(doc(db, "users", user.id), user);
      }
      
      // 3. Seed Products
      for (const prod of defaultProducts) {
        await setDoc(doc(db, "products", prod.id), prod);
      }
      
      // 4. Seed App Balances for the 3 branches
      for (const branch of defaultBranches) {
        const balances = defaultAppBalances(branch.id);
        for (const bal of balances) {
          await setDoc(doc(db, "app_balances", bal.id), bal);
        }
      }

      // 5. Seed default notifications
      for (const notif of defaultNotifications) {
        await setDoc(doc(db, "notifications", notif.id), notif);
      }

      // 6. Seed a few initial repair jobs for realistic views
      const sampleJobs: ServiceJob[] = [
        {
          id: "srv_1",
          serviceNumber: "SRV-2607-001",
          customerName: "Andi Wijaya",
          customerWA: "628123456789",
          deviceBrand: "Apple",
          deviceType: "iPhone 11",
          imei: "354928104829104",
          complaint: "Layar pecah setengah dan tidak bisa disentuh",
          physicalCondition: "Goresan halus di casing belakang",
          costEstimate: 850000,
          technicianId: "usr_teknisi",
          technicianName: "Dani Repair",
          status: "Proses",
          history: [
            { status: "Masuk", time: new Date(Date.now() - 86400000).toISOString(), note: "Diterima oleh kasir Siti", updatedBy: "Siti Rahma" },
            { status: "Proses", time: new Date(Date.now() - 43200000).toISOString(), note: "Sedang dikerjakan teknisi, LCD diganti", updatedBy: "Dani Repair" }
          ],
          createdAt: new Date(Date.now() - 86400000).toISOString(),
          branchId: " Pusat"
        },
        {
          id: "srv_2",
          serviceNumber: "SRV-2607-002",
          customerName: "Siska Amelia",
          customerWA: "628571234567",
          deviceBrand: "Samsung",
          deviceType: "Galaxy S20 Ultra",
          imei: "358291048295511",
          complaint: "Baterai kembung, boros sekali",
          physicalCondition: "Mulus, casing belakang sedikit renggang karena baterai",
          costEstimate: 380000,
          technicianId: "usr_teknisi",
          technicianName: "Dani Repair",
          status: "Masuk",
          history: [
            { status: "Masuk", time: new Date().toISOString(), note: "Diterima di kasir. Menunggu giliran teknisi.", updatedBy: "Siti Rahma" }
          ],
          createdAt: new Date().toISOString(),
          branchId: " Pusat"
        }
      ];

      for (const job of sampleJobs) {
        await setDoc(doc(db, "services", job.id), job);
      }
      
      console.log("Database seeded successfully!");
    } else {
      console.log("Database already initialized.");
    }
  } catch (error) {
    console.error("Error during database seeding:", error);
  }
}

// Generic Firestore Realtime listener wrappers
export function syncCollection<T>(
  collectionName: string,
  callback: (data: T[]) => void,
  branchId?: string,
  orderByField?: string,
  orderDirection: "asc" | "desc" = "asc"
) {
  let q = query(collection(db, collectionName));
  
  if (branchId && branchId !== "all" && branchId !== "all_branches") {
    q = query(collection(db, collectionName), where("branchId", "==", branchId));
  }

  return onSnapshot(
    q,
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((doc) => {
        items.push({ id: doc.id, ...doc.data() } as T);
      });

      if (orderByField) {
        items.sort((a: any, b: any) => {
          const valA = a[orderByField];
          const valB = b[orderByField];
          
          if (valA === undefined || valA === null) return 1;
          if (valB === undefined || valB === null) return -1;
          
          if (typeof valA === "string" && typeof valB === "string") {
            return orderDirection === "asc" 
              ? valA.localeCompare(valB) 
              : valB.localeCompare(valA);
          }
          
          return orderDirection === "asc"
            ? (valA > valB ? 1 : -1)
            : (valB > valA ? 1 : -1);
        });
      }

      callback(items);
    },
    (error) => {
      console.error(`Error syncing collection ${collectionName}:`, error);
    }
  );
}

// Database Mutators
export async function addDocument(collectionName: string, data: any) {
  const colRef = collection(db, collectionName);
  const newDocRef = doc(colRef);
  const id = newDocRef.id;
  await setDoc(newDocRef, { ...data, id });
  return id;
}

export async function updateDocument(collectionName: string, id: string, data: any) {
  const docRef = doc(db, collectionName, id);
  await updateDoc(docRef, data);
}

export async function deleteDocument(collectionName: string, id: string) {
  const docRef = doc(db, collectionName, id);
  await deleteDoc(docRef);
}

// Custom specialized actions
export async function addServiceJob(job: Omit<ServiceJob, "id" | "serviceNumber" | "createdAt">, branchId: string) {
  // Generate service job number: SRV-YYMM-XXX
  const jobsSnap = await getDocs(collection(db, "services"));
  const count = jobsSnap.size + 1;
  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "").substring(2, 6); // YYMM
  const serviceNumber = `SRV-${dateStr}-${String(count).padStart(3, "0")}`;

  const id = `srv_${Date.now()}`;
  const fullJob: ServiceJob = {
    ...job,
    id,
    serviceNumber,
    createdAt: new Date().toISOString(),
    branchId
  };

  await setDoc(doc(db, "services", id), fullJob);
  return fullJob;
}

export async function processSale(
  items: SalesTxnItem[],
  totalAmount: number,
  totalCost: number,
  discount: number,
  paymentMethod: "Cash" | "Transfer" | "E-Wallet",
  cashierName: string,
  branchId: string,
  options?: {
    serviceJobId?: string;
    serviceCustomerName?: string;
    notes?: string;
  }
) {
  // 1. Generate transaction number
  const txnsSnap = await getDocs(collection(db, "sales"));
  const count = txnsSnap.size + 1;
  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "").substring(2, 8); // YYMMDD
  const txnNumber = `TXN-${dateStr}-${String(count).padStart(4, "0")}`;

  const txnId = `txn_${Date.now()}`;
  const txn: SalesTxn = {
    id: txnId,
    txnNumber,
    items,
    totalAmount,
    totalCost,
    discount,
    paymentMethod,
    createdAt: new Date().toISOString(),
    cashierName,
    branchId,
    serviceJobId: options?.serviceJobId,
    serviceCustomerName: options?.serviceCustomerName,
    notes: options?.notes
  };

  // 2. Reduce product stock
  for (const item of items) {
    const prodRef = doc(db, "products", item.productId);
    const prodSnap = await getDocs(query(collection(db, "products"), where("id", "==", item.productId)));
    if (!prodSnap.empty) {
      const prodData = prodSnap.docs[0].data() as Product;
      const newStock = Math.max(0, prodData.stock - item.quantity);
      await updateDoc(prodRef, { stock: newStock });

      // Create trigger notification if stock is low (< 5)
      if (newStock < 5) {
        await addDocument("notifications", {
          title: "Stok Menipis",
          message: `Stok ${prodData.name} di cabang Anda menipis di bawah 5! Tersisa ${newStock} unit.`,
          type: "warning",
          createdAt: new Date().toISOString(),
          read: false,
          branchId
        });
      }
    }
  }

  // 3. Save sale
  await setDoc(doc(db, "sales", txnId), txn);
  return txn;
 
}

export async function processServicePayment(
  serviceJobId: string,
  paymentDetails: {
    serviceFee: number;
    spareParts: SalesTxnItem[];
    paymentMethod: "Cash" | "Transfer" | "E-Wallet";
    cashierName: string;
    notes?: string;
  },
  branchId: string
) {
  const serviceRef = doc(db, "services", serviceJobId);
  const serviceSnap = await getDocs(query(collection(db, "services"), where("id", "==", serviceJobId)));

  if (serviceSnap.empty) {
    throw new Error("Service job not found");
  }

  const existingJob = serviceSnap.docs[0].data() as ServiceJob;
  if (existingJob.paymentStatus === "Paid") {
    throw new Error("Service job is already paid");
  }

  const totalAmount = (paymentDetails.serviceFee || 0) + paymentDetails.spareParts.reduce((sum, item) => sum + (item.sellPrice * item.quantity), 0);
  const totalCost = paymentDetails.spareParts.reduce((sum, item) => sum + (item.costPrice * item.quantity), 0);

  const saleTxn = await processSale(
    paymentDetails.spareParts,
    totalAmount,
    totalCost,
    0,
    paymentDetails.paymentMethod,
    paymentDetails.cashierName,
    branchId,
    {
      serviceJobId,
      serviceCustomerName: existingJob.customerName,
      notes: paymentDetails.notes || `Pembayaran servis ${existingJob.serviceNumber}`
    }
  );

  const cashflowId = `cf_${Date.now()}`;
  const cashflowRecord: Cashflow = {
    id: cashflowId,
    type: "In",
    amount: totalAmount,
    category: "Servis HP",
    notes: `Pembayaran servis ${existingJob.serviceNumber} - ${existingJob.customerName}`,
    createdAt: new Date().toISOString(),
    branchId
  };
  await setDoc(doc(db, "cashflow", cashflowId), cashflowRecord);

  await updateDoc(serviceRef, {
    paymentStatus: "Paid",
    readyForCashier: false,
    serviceFee: paymentDetails.serviceFee || 0,
    sparePartsTotal: totalAmount - (paymentDetails.serviceFee || 0),
    paymentAmount: totalAmount,
    paymentMethod: paymentDetails.paymentMethod,
    paymentAt: new Date().toISOString(),
    paymentNotes: paymentDetails.notes || "Pembayaran servis selesai",
    paidBy: paymentDetails.cashierName,
    status: "Diambil",
    history: [
      ...(existingJob.history || []),
      {
        status: "Diambil",
        time: new Date().toISOString(),
        note: `Pembayaran lunas via ${paymentDetails.paymentMethod}`,
        updatedBy: paymentDetails.cashierName
      }
    ]
  });

  return {
    saleTxn,
    cashflowRecord,
    serviceJobId
  };
}

export async function processPpobTxn(
  txn: Omit<PpobTxn, "id" | "txnNumber" | "createdAt" | "status">,
  branchId: string
) {
  const txnsSnap = await getDocs(collection(db, "ppob"));
  const count = txnsSnap.size + 1;
  const dateStr = new Date().toISOString().split("T")[0].replace(/-/g, "").substring(2, 8); // YYMMDD
  const txnNumber = `PPOB-${dateStr}-${String(count).padStart(4, "0")}`;

  const id = `ppob_${Date.now()}`;
  const fullTxn: PpobTxn = {
    ...txn,
    id,
    txnNumber,
    status: "Sukses", // Default to success for mock/practical flow
    createdAt: new Date().toISOString(),
    branchId
  };

  // Dedux / update balance of the selected transacting app
  const appRef = doc(db, "app_balances", txn.appUsedId);
  const appSnap = await getDocs(query(collection(db, "app_balances"), where("id", "==", txn.appUsedId)));
  if (!appSnap.empty) {
    const appData = appSnap.docs[0].data() as AppBalance;
    
    // In PPOB: 
    // - For "Tarik Tunai", app balance usually INCREASES because the customer takes cash and the vendor app gets credited.
    // - For "Transfer", "Top Up", "Pulsa", "PLN", app balance DECREASES because the app sends out money.
    const isCashWithdrawal = txn.type.toLowerCase().includes("tarik");
    let balanceChange = txn.amount;
    let newBalance = appData.balance;

    if (isCashWithdrawal) {
      newBalance += balanceChange;
    } else {
      newBalance -= balanceChange;
    }

    await updateDoc(appRef, { balance: newBalance });

    // Save mutation
    const mutId = `mut_${Date.now()}`;
    const mutation: AppMutation = {
      id: mutId,
      appId: txn.appUsedId,
      appName: appData.name,
      type: isCashWithdrawal ? "In" : "Out",
      amount: txn.amount,
      description: `${txn.type} - No: ${txn.targetNumber} (${txn.customerName})`,
      createdAt: new Date().toISOString(),
      branchId
    };
    await setDoc(doc(db, "app_mutations", mutId), mutation);

    // Alert if balance goes under 1,500,000
    if (newBalance < 1500000) {
      await addDocument("notifications", {
        title: "Saldo Aplikasi Menipis",
        message: `Saldo ${appData.name} tersisa Rp ${newBalance.toLocaleString("id-ID")}. Silakan lakukan isi ulang!`,
        type: "danger",
        createdAt: new Date().toISOString(),
        read: false,
        branchId
      });
    }
  }

  await setDoc(doc(db, "ppob", id), fullTxn);
  return fullTxn;
}

export async function addCashflowRecord(
  cf: Omit<Cashflow, "id" | "createdAt">,
  branchId: string
) {
  const id = `cf_${Date.now()}`;
  const fullCf: Cashflow = {
    ...cf,
    id,
    createdAt: new Date().toISOString(),
    branchId
  };

  await setDoc(doc(db, "cashflow", id), fullCf);
  return fullCf;
}

export async function saveKasLaciRecord(
  record: Omit<KasLaciRecord, "id" | "createdAt">,
  branchId: string
) {
  const id = `kas_${Date.now()}`;
  const fullRecord: KasLaciRecord = {
    ...record,
    id,
    createdAt: new Date().toISOString(),
    branchId
  };

  await setDoc(doc(db, "kas_laci", id), fullRecord);

  // If there's a discrepancy, create a notification immediately
  if (record.discrepancy !== 0) {
    const isDeficit = record.discrepancy < 0;
    const desc = isDeficit ? "Kekurangan" : "Kelebihan";
    await addDocument("notifications", {
      title: "Selisih Kas Laci",
      message: `Terdapat ${desc} kas laci sebesar Rp ${Math.abs(record.discrepancy).toLocaleString("id-ID")} di akhir kasir ${record.cashierName}. Alasan: ${record.reason}`,
      type: "danger",
      createdAt: new Date().toISOString(),
      read: false,
      branchId
    });
  }

  return fullRecord;
}

export async function performAppBalanceAdjustment(
  appId: string,
  appName: string,
  newBalance: number,
  reason: string,
  branchId: string
) {
  const appRef = doc(db, "app_balances", appId);
  const appSnap = await getDocs(query(collection(db, "app_balances"), where("id", "==", appId)));
  
  if (!appSnap.empty) {
    const oldBalance = appSnap.docs[0].data().balance as number;
    const diff = newBalance - oldBalance;
    
    await updateDoc(appRef, { balance: newBalance });

    // Mutation entry
    const mutId = `mut_adj_${Date.now()}`;
    const mutation: AppMutation = {
      id: mutId,
      appId,
      appName,
      type: "Adjustment",
      amount: Math.abs(diff),
      description: `Penyesuaian Saldo: ${reason} (Selisih: Rp ${diff.toLocaleString("id-ID")})`,
      createdAt: new Date().toISOString(),
      branchId
    };
    await setDoc(doc(db, "app_mutations", mutId), mutation);

    // If there is discrepancy warning, create notification
    await addDocument("notifications", {
      title: "Rekonsiliasi Saldo",
      message: `Saldo ${appName} disesuaikan dari Rp ${oldBalance.toLocaleString("id-ID")} menjadi Rp ${newBalance.toLocaleString("id-ID")}. Alasan: ${reason}`,
      type: "info",
      createdAt: new Date().toISOString(),
      read: false,
      branchId
    });
  }
}

export async function saveReconciliationDay(
  recon: Omit<ReconciliationDay, "id" | "createdAt">,
  branchId: string
) {
  const id = `recon_${Date.now()}`;
  const fullRecon: ReconciliationDay = {
    ...recon,
    id,
    createdAt: new Date().toISOString(),
    branchId
  };

  await setDoc(doc(db, "reconciliations", id), fullRecon);

  // Send warnings if any mismatch
  if (recon.cashDiscrepancy !== 0 || recon.appDiscrepancies.some(d => d.diff !== 0)) {
    await addDocument("notifications", {
      title: "Selisih Rekonsiliasi Akhir Hari",
      message: `Rekonsiliasi Harian ${recon.date} mendeteksi ketidaksesuaian saldo/kas! Silakan periksa dashboard.`,
      type: "danger",
      createdAt: new Date().toISOString(),
      read: false,
      branchId
    });
  }

  return fullRecon;
}
