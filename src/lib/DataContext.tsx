import React, { createContext, useContext, useState, useEffect } from "react";
import {
  User,
  Branch,
  Product,
  ServiceJob,
  SalesTxn,
  PpobTxn,
  Cashflow,
  KasLaciRecord,
  AppBalance,
  AppMutation,
  ReconciliationDay,
  AppNotification,
  UserRole
} from "../types";
import {
  seedDatabaseIfEmpty,
  syncCollection,
  addDocument,
  updateDocument,
  deleteDocument,
  addServiceJob,
  processSale,
  processPpobTxn,
  addCashflowRecord,
  saveKasLaciRecord,
  performAppBalanceAdjustment,
  saveReconciliationDay
} from "./db";

interface DataContextType {
  currentUser: User | null;
  activeBranch: Branch | null;
  branches: Branch[];
  users: User[];
  products: Product[];
  services: ServiceJob[];
  sales: SalesTxn[];
  ppobTxns: PpobTxn[];
  cashflow: Cashflow[];
  kasLaci: KasLaciRecord[];
  appBalances: AppBalance[];
  appMutations: AppMutation[];
  reconciliations: ReconciliationDay[];
  notifications: AppNotification[];
  loading: boolean;
  
  // Actions
  login: (username: string, pin: string, branchId: string) => Promise<boolean>;
  logout: () => void;
  switchBranch: (branchId: string) => void;
  
  // Subsystems
  createServiceJob: (job: Omit<ServiceJob, "id" | "serviceNumber" | "createdAt">) => Promise<ServiceJob>;
  updateServiceStatus: (jobId: string, status: ServiceJob["status"], note: string) => Promise<void>;
  createSale: (items: any[], totalAmount: number, totalCost: number, discount: number, paymentMethod: "Cash" | "Transfer" | "E-Wallet") => Promise<SalesTxn>;
  createPpob: (txn: Omit<PpobTxn, "id" | "txnNumber" | "createdAt" | "status">) => Promise<PpobTxn>;
  createCashflow: (cf: Omit<Cashflow, "id" | "createdAt">) => Promise<Cashflow>;
  createKasLaci: (record: Omit<KasLaciRecord, "id" | "createdAt">) => Promise<KasLaciRecord>;
  adjustAppBalance: (appId: string, appName: string, newBalance: number, reason: string) => Promise<void>;
  createReconciliation: (recon: Omit<ReconciliationDay, "id" | "createdAt">) => Promise<ReconciliationDay>;
  markNotificationRead: (notifId: string) => Promise<void>;
  clearAllNotifications: () => Promise<void>;
  addProduct: (prod: Omit<Product, "id">) => Promise<string>;
  updateProduct: (id: string, prod: Partial<Product>) => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem("dorve_user");
    return saved ? JSON.parse(saved) : null;
  });
  
  const [activeBranch, setActiveBranch] = useState<Branch | null>(() => {
    const saved = localStorage.getItem("dorve_branch");
    return saved ? JSON.parse(saved) : null;
  });

  const [branches, setBranches] = useState<Branch[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [services, setServices] = useState<ServiceJob[]>([]);
  const [sales, setSales] = useState<SalesTxn[]>([]);
  const [ppobTxns, setPpobTxns] = useState<PpobTxn[]>([]);
  const [cashflow, setCashflow] = useState<Cashflow[]>([]);
  const [kasLaci, setKasLaci] = useState<KasLaciRecord[]>([]);
  const [appBalances, setAppBalances] = useState<AppBalance[]>([]);
  const [appMutations, setAppMutations] = useState<AppMutation[]>([]);
  const [reconciliations, setReconciliations] = useState<ReconciliationDay[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Initialize and Seed Database
  useEffect(() => {
    async function init() {
      await seedDatabaseIfEmpty();
      setLoading(false);
    }
    init();
  }, []);

  // Listeners Setup based on Active Branch & Active User Roles
  useEffect(() => {
    // Determine the branch ID filter (Owner / Super Admin see all, cashiers see their own)
    const branchIdFilter = 
      (currentUser?.role === UserRole.SUPER_ADMIN || currentUser?.role === UserRole.OWNER)
        ? "all"
        : (activeBranch?.id || currentUser?.branchId || " Pusat");

    // Static collections (Always sync all branches/users for reference or dropdowns)
    const unsubBranches = syncCollection<Branch>("branches", setBranches);
    const unsubUsers = syncCollection<User>("users", setUsers);

    // Branch specific collections
    const unsubProducts = syncCollection<Product>("products", setProducts, branchIdFilter);
    const unsubServices = syncCollection<ServiceJob>("services", setServices, branchIdFilter, "createdAt", "desc");
    const unsubSales = syncCollection<SalesTxn>("sales", setSales, branchIdFilter, "createdAt", "desc");
    const unsubPpob = syncCollection<PpobTxn>("ppob", setPpobTxns, branchIdFilter, "createdAt", "desc");
    const unsubCashflow = syncCollection<Cashflow>("cashflow", setCashflow, branchIdFilter, "createdAt", "desc");
    const unsubKasLaci = syncCollection<KasLaciRecord>("kas_laci", setKasLaci, branchIdFilter, "createdAt", "desc");
    const unsubAppBalances = syncCollection<AppBalance>("app_balances", setAppBalances, branchIdFilter);
    const unsubAppMutations = syncCollection<AppMutation>("app_mutations", setAppMutations, branchIdFilter, "createdAt", "desc");
    const unsubRecons = syncCollection<ReconciliationDay>("reconciliations", setReconciliations, branchIdFilter, "createdAt", "desc");
    const unsubNotifs = syncCollection<AppNotification>("notifications", setNotifications, branchIdFilter, "createdAt", "desc");

    return () => {
      unsubBranches();
      unsubUsers();
      unsubProducts();
      unsubServices();
      unsubSales();
      unsubPpob();
      unsubCashflow();
      unsubKasLaci();
      unsubAppBalances();
      unsubAppMutations();
      unsubRecons();
      unsubNotifs();
    };
  }, [activeBranch, currentUser]);

  // Set initial active branch once loaded if none set
  useEffect(() => {
    if (branches.length > 0 && !activeBranch) {
      // Find default or first branch
      const defaultBranch = branches.find(b => b.id === " Pusat") || branches[0];
      setActiveBranch(defaultBranch);
      localStorage.setItem("dorve_branch", JSON.stringify(defaultBranch));
    }
  }, [branches, activeBranch]);

  // Authentication logic
  const login = async (username: string, pin: string, branchId: string) => {
    // If users list is still loading or empty, use fallback checking
    const matchedUser = users.find(
      u => u.username.toLowerCase() === username.toLowerCase() && u.pin === pin
    );

    if (matchedUser) {
      // Set active branch for user session
      const matchedBranch = branches.find(b => b.id === branchId) || branches[0];
      
      setCurrentUser(matchedUser);
      setActiveBranch(matchedBranch);
      
      localStorage.setItem("dorve_user", JSON.stringify(matchedUser));
      localStorage.setItem("dorve_branch", JSON.stringify(matchedBranch));
      return true;
    }
    return false;
  };

  const logout = () => {
    setCurrentUser(null);
    localStorage.removeItem("dorve_user");
  };

  const switchBranch = (branchId: string) => {
    const found = branches.find(b => b.id === branchId);
    if (found) {
      setActiveBranch(found);
      localStorage.setItem("dorve_branch", JSON.stringify(found));
    }
  };

  // Subsystem Mutators
  const createServiceJob = async (job: Omit<ServiceJob, "id" | "serviceNumber" | "createdAt">) => {
    const bId = activeBranch?.id || " Pusat";
    return await addServiceJob(job, bId);
  };

  const updateServiceStatus = async (jobId: string, status: ServiceJob["status"], note: string) => {
    const entry = {
      status,
      time: new Date().toISOString(),
      note,
      updatedBy: currentUser?.name || "System"
    };

    const currentJob = services.find(s => s.id === jobId);
    if (currentJob) {
      const updatedHistory = [...currentJob.history, entry];
      
      // Update fields
      const updateData: Partial<ServiceJob> = {
        status,
        history: updatedHistory
      };

      // Add appropriate photo if completed or received (usually handled in upload UI)
      await updateDocument("services", jobId, updateData);

      // Create WhatsApp status notification
      await addDocument("notifications", {
        title: `Servis HP #${currentJob.serviceNumber}`,
        message: `Status HP ${currentJob.deviceBrand} ${currentJob.deviceType} milik ${currentJob.customerName} berubah menjadi [${status}]`,
        type: status === "Selesai" ? "success" : "info",
        createdAt: new Date().toISOString(),
        read: false,
        branchId: activeBranch?.id || " Pusat"
      });
    }
  };

  const createSale = async (
    items: any[],
    totalAmount: number,
    totalCost: number,
    discount: number,
    paymentMethod: "Cash" | "Transfer" | "E-Wallet"
  ) => {
    const bId = activeBranch?.id || " Pusat";
    const cashierName = currentUser?.name || "Kasir";
    return await processSale(items, totalAmount, totalCost, discount, paymentMethod, cashierName, bId);
  };

  const createPpob = async (txn: Omit<PpobTxn, "id" | "txnNumber" | "createdAt" | "status">) => {
    const bId = activeBranch?.id || " Pusat";
    return await processPpobTxn(txn, bId);
  };

  const createCashflow = async (cf: Omit<Cashflow, "id" | "createdAt">) => {
    const bId = activeBranch?.id || " Pusat";
    return await addCashflowRecord(cf, bId);
  };

  const createKasLaci = async (record: Omit<KasLaciRecord, "id" | "createdAt">) => {
    const bId = activeBranch?.id || " Pusat";
    return await saveKasLaciRecord(record, bId);
  };

  const adjustAppBalance = async (appId: string, appName: string, newBalance: number, reason: string) => {
    const bId = activeBranch?.id || " Pusat";
    await performAppBalanceAdjustment(appId, appName, newBalance, reason, bId);
  };

  const createReconciliation = async (recon: Omit<ReconciliationDay, "id" | "createdAt">) => {
    const bId = activeBranch?.id || " Pusat";
    return await saveReconciliationDay(recon, bId);
  };

  const markNotificationRead = async (notifId: string) => {
    await updateDocument("notifications", notifId, { read: true });
  };

  const clearAllNotifications = async () => {
    const unread = notifications.filter(n => !n.read);
    for (const notif of unread) {
      await updateDocument("notifications", notif.id, { read: true });
    }
  };

  const addProduct = async (prod: Omit<Product, "id">) => {
    return await addDocument("products", prod);
  };

  const updateProduct = async (id: string, prod: Partial<Product>) => {
    await updateDocument("products", id, prod);
  };

  return (
    <DataContext.Provider
      value={{
        currentUser,
        activeBranch,
        branches,
        users,
        products,
        services,
        sales,
        ppobTxns,
        cashflow,
        kasLaci,
        appBalances,
        appMutations,
        reconciliations,
        notifications,
        loading,
        login,
        logout,
        switchBranch,
        createServiceJob,
        updateServiceStatus,
        createSale,
        createPpob,
        createCashflow,
        createKasLaci,
        adjustAppBalance,
        createReconciliation,
        markNotificationRead,
        clearAllNotifications,
        addProduct,
        updateProduct
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export const useData = () => {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error("useData must be used within a DataProvider");
  }
  return context;
};
