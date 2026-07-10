import React, { useState, useRef, useEffect } from "react";
import { useData } from "../lib/DataContext";
import { Product, SalesTxnItem, ServiceJob, UserRole } from "../types";
import {
  ShoppingBag,
  Search,
  ScanBarcode,
  Tag,
  Trash2,
  ChevronRight,
  Plus,
  Minus,
  CreditCard,
  Printer,
  ChevronDown,
  Edit,
  Package,
  PlusCircle,
  X
} from "lucide-react";

export const Penjualan: React.FC = () => {
  const {
    products,
    services,
    createSale,
    payServiceJob,
    addProduct,
    updateProduct,
    currentUser,
    activeBranch
  } = useData();

  // Selected Category filter
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [barcodeInput, setBarcodeInput] = useState("");

  // Cart State
  const [cart, setCart] = useState<{ product: Product; quantity: number; discount: number }[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<"Cash" | "Transfer" | "E-Wallet">("Cash");
  const [generalDiscount, setGeneralDiscount] = useState<number>(0);

  // Completed Receipt Dialog
  const [completedTxn, setCompletedTxn] = useState<any | null>(null);
  const [selectedService, setSelectedService] = useState<ServiceJob | null>(null);
  const [serviceFee, setServiceFee] = useState<number>(0);
  const [serviceNotes, setServiceNotes] = useState("");

  // Manage Catalog Modals
  const [showCatalogModal, setShowCatalogModal] = useState(false);
  const [editProduct, setEditProduct] = useState<Product | null>(null);

  // Product Form state
  const [prodName, setProdName] = useState("");
  const [prodBarcode, setProdBarcode] = useState("");
  const [prodCategory, setProdCategory] = useState("Aksesoris");
  const [prodCost, setProdCost] = useState<number>(0);
  const [prodSell, setProdSell] = useState<number>(0);
  const [prodStock, setProdStock] = useState<number>(0);

  // Auto-focus barcode scanner simulation input
  const barcodeRef = useRef<HTMLInputElement>(null);

  const categories = ["Sparepart", "Aksesoris", "Handphone", "Lain-lain"];

  // Handle manual typing or scanning of barcodes
  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!barcodeInput) return;

    const foundProd = products.find(
      p => p.barcode === barcodeInput || p.barcode.toLowerCase() === barcodeInput.toLowerCase()
    );

    if (foundProd) {
      if (foundProd.stock <= 0) {
        alert(`Stok ${foundProd.name} habis!`);
      } else {
        addToCart(foundProd);
      }
    } else {
      alert(`Produk dengan barcode [${barcodeInput}] tidak terdaftar!`);
    }
    setBarcodeInput("");
    barcodeRef.current?.focus();
  };

  const addToCart = (product: Product) => {
    const existing = cart.find(item => item.product.id === product.id);
    const currentQtyInCart = existing ? existing.quantity : 0;

    if (product.stock <= currentQtyInCart) {
      alert(`Tidak bisa menambahkan! Stok maksimal tersisa ${product.stock} unit.`);
      return;
    }

    if (existing) {
      setCart(
        cart.map(item =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      setCart([...cart, { product, quantity: 1, discount: 0 }]);
    }
  };

  const updateCartQty = (productId: string, newQty: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    if (item.product.stock < newQty) {
      alert(`Stok tidak mencukupi! Hanya ada ${item.product.stock} unit.`);
      return;
    }

    setCart(cart.map(i => (i.product.id === productId ? { ...i, quantity: newQty } : i)));
  };

  const updateCartItemDiscount = (productId: string, discountVal: number) => {
    setCart(cart.map(i => (i.product.id === productId ? { ...i, discount: discountVal } : i)));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setGeneralDiscount(0);
  };

  // Calculations
  const cartSubtotal = cart.reduce((acc, curr) => acc + curr.product.sellPrice * curr.quantity, 0);
  const cartItemDiscounts = cart.reduce((acc, curr) => acc + curr.discount * curr.quantity, 0);
  const cartTotal = Math.max(0, cartSubtotal - cartItemDiscounts - generalDiscount);
  const cartTotalCost = cart.reduce((acc, curr) => acc + curr.product.costPrice * curr.quantity, 0);
  const serviceQueue = services.filter(job => job.readyForCashier && job.paymentStatus !== "Paid" && job.status === "Selesai");
  const payableTotal = selectedService ? cartTotal + (serviceFee || 0) : cartTotal;

  const handleCheckout = async () => {
    if (selectedService && (serviceFee < 0 || Number.isNaN(serviceFee))) {
      alert("Biaya servis tidak valid!");
      return;
    }

    if (cart.length === 0 && !selectedService) {
      alert("Keranjang belanja masih kosong!");
      return;
    }

    const salesItems: SalesTxnItem[] = cart.map(item => ({
      productId: item.product.id,
      productName: item.product.name,
      quantity: item.quantity,
      costPrice: item.product.costPrice,
      sellPrice: item.product.sellPrice,
      discount: item.discount
    }));

    try {
      let txn: any;
      if (selectedService) {
        txn = await payServiceJob(selectedService.id, {
          serviceFee: Number(serviceFee || 0),
          spareParts: salesItems,
          paymentMethod,
          cashierName: currentUser?.name || "Kasir",
          notes: serviceNotes || `Pembayaran servis ${selectedService.serviceNumber}`
        });
        setCompletedTxn({ ...txn.saleTxn, serviceCustomerName: selectedService.customerName, serviceJobId: selectedService.id });
        setSelectedService(null);
        setServiceFee(0);
        setServiceNotes("");
      } else {
        txn = await createSale(
          salesItems,
          cartTotal,
          cartTotalCost,
          generalDiscount + cartItemDiscounts,
          paymentMethod
        );
        setCompletedTxn(txn);
      }
      clearCart();
    } catch (err) {
      console.error(err);
      alert("Terjadi kesalahan saat checkout!");
    }
  };

  // Catalog manager save/add product
  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName || !prodBarcode || !prodCost || !prodSell) {
      alert("Harap lengkapi isian produk!");
      return;
    }

    const bId = activeBranch?.id || " Pusat";

    const productPayload = {
      name: prodName,
      barcode: prodBarcode,
      category: prodCategory,
      costPrice: Number(prodCost),
      sellPrice: Number(prodSell),
      stock: Number(prodStock),
      branchId: bId
    };

    try {
      if (editProduct) {
        await updateProduct(editProduct.id, productPayload);
        alert("Produk berhasil diperbarui!");
      } else {
        await addProduct(productPayload);
        alert("Produk berhasil ditambahkan!");
      }
      setShowCatalogModal(false);
      resetProductForm();
    } catch (err) {
      console.error(err);
      alert("Gagal menyimpan produk!");
    }
  };

  const resetProductForm = () => {
    setEditProduct(null);
    setProdName("");
    setProdBarcode("");
    setProdCategory("Aksesoris");
    setProdCost(0);
    setProdSell(0);
    setProdStock(0);
  };

  const handleOpenService = (job: ServiceJob) => {
    setSelectedService(job);
    setServiceFee(job.serviceFee ?? job.costEstimate ?? 0);
    setServiceNotes(`Pembayaran servis ${job.serviceNumber}`);
    clearCart();
    setGeneralDiscount(0);
    setBarcodeInput("");
  };

  const handlePrintReceipt = (txn: any) => {
    const printWindow = window.open("", "_blank");
    if (!printWindow) return;

    const formattedTotal = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(txn.totalAmount);

    const formattedDiscount = new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(txn.discount);

    printWindow.document.write(`
      <html>
        <head>
          <title>Struk Belanja - ${txn.txnNumber}</title>
          <style>
            body { font-family: 'Courier New', Courier, monospace; font-size: 11px; margin: 10px; color: #000; width: 280px; }
            .center { text-align: center; }
            .header { border-bottom: 1px dashed #000; padding-bottom: 5px; margin-bottom: 10px; }
            .title { font-weight: bold; font-size: 14px; margin: 0; }
            .item-row { display: flex; justify-content: space-between; margin-bottom: 4px; }
            .divider { border-bottom: 1px dashed #000; margin: 10px 0; }
            .flex-space { display: flex; justify-content: space-between; font-weight: bold; }
            .footer { text-align: center; margin-top: 20px; font-size: 9px; }
          </style>
        </head>
        <body onload="window.print(); window.close();">
          <div class="header center">
            <h2 class="title">DORVE STORE</h2>
            <p style="margin: 3px 0;">${activeBranch?.name || "Dorve POS"}</p>
            <p style="margin: 3px 0;">Struk Kasir: ${txn.txnNumber}</p>
            <p style="margin: 3px 0; font-size:9px;">${new Date(txn.createdAt).toLocaleString("id-ID")}</p>
          </div>
          
          <div class="items">
            ${txn.items.map((item: any) => `
              <div class="item-row">
                <div style="max-width: 180px;">${item.productName}</div>
                <div>${item.quantity}x</div>
              </div>
              <div class="item-row" style="color: #444; font-size: 10px; padding-left: 10px; margin-bottom: 8px;">
                <div>Harga Satuan: Rp ${item.sellPrice.toLocaleString("id-ID")}</div>
                <div>Sub: Rp ${(item.sellPrice * item.quantity).toLocaleString("id-ID")}</div>
              </div>
            `).join("")}
          </div>

          <div class="divider"></div>

          ${txn.discount > 0 ? `
            <div class="item-row">
              <div>Potongan Diskon:</div>
              <div>- Rp ${txn.discount.toLocaleString("id-ID")}</div>
            </div>
          ` : ""}

          <div class="flex-space" style="font-size: 12px; margin-top: 4px;">
            <div>TOTAL AKHIR:</div>
            <div>${formattedTotal}</div>
          </div>

          <div class="item-row" style="font-size: 10px; margin-top: 4px;">
            <div>Metode Bayar:</div>
            <div>${txn.paymentMethod}</div>
          </div>
          <div class="item-row" style="font-size: 10px;">
            <div>Kasir:</div>
            <div>${txn.cashierName}</div>
          </div>

          <div class="divider"></div>

          <div class="footer">
            <p>Barang yang sudah dibeli tidak dapat ditukar atau dikembalikan</p>
            <p>Terima Kasih Atas Kepercayaan Anda</p>
            <p>Dorve POS Terminal</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Filter Catalog Products
  const filteredProducts = products.filter(prod => {
    const matchCategory = selectedCategory === "all" ? true : prod.category === selectedCategory;
    const matchSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.barcode.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const isStoreStaffAdmin =
    currentUser?.role === UserRole.SUPER_ADMIN ||
    currentUser?.role === UserRole.OWNER ||
    currentUser?.role === UserRole.ADMIN ||
    currentUser?.role === UserRole.KEPALA_CABANG;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* LEFT COLUMN: Catalog and search (cols-7) */}
      <div className="lg:col-span-7 space-y-6">
        {/* upper headers */}
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-black text-white flex items-center gap-2">
              <ShoppingBag className="w-6 h-6 text-amber-400" /> Kasir & Penjualan Aksesoris
            </h2>
            <p className="text-xs text-gray-400">Pindai barcode atau klik item katalog untuk menambahkan ke keranjang belanja</p>
          </div>

          {/* If admin/owner, show inventory product adding manager */}
          {isStoreStaffAdmin && (
            <button
              onClick={() => {
                resetProductForm();
                setShowCatalogModal(true);
              }}
              className="bg-gray-800 hover:bg-gray-700 text-amber-400 font-bold px-3.5 py-2 rounded-xl text-xs flex items-center gap-1.5 border border-gray-700 cursor-pointer transition"
            >
              <PlusCircle className="w-4 h-4" /> KELOLA STOK
            </button>
          )}
        </div>

        {serviceQueue.length > 0 && (
          <div className="bg-amber-950/20 border border-amber-500/20 rounded-2xl p-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-black uppercase tracking-wider text-amber-400 font-mono">ANTRIAN SERVIS SIAP BAYAR</p>
                <p className="text-[11px] text-gray-400 mt-1">Pilih servis untuk membuka data pelanggan dan biaya perbaikan secara otomatis.</p>
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {serviceQueue.map((job) => (
                <div key={job.id} className="flex items-center justify-between gap-3 rounded-xl border border-amber-500/20 bg-gray-900/70 px-3 py-2.5">
                  <div>
                    <p className="text-sm font-bold text-white">{job.customerName}</p>
                    <p className="text-[11px] text-gray-400">{job.deviceBrand} {job.deviceType} • {job.serviceNumber}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleOpenService(job)}
                    className="px-3 py-2 rounded-lg bg-amber-400 text-black text-xs font-extrabold cursor-pointer"
                  >
                    BUKA SERVIS
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Barcode scanner input simulation and query */}
        <div className="bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3">
          <form onSubmit={handleBarcodeSubmit} className="flex-1 relative">
            <ScanBarcode className="absolute left-3.5 top-3.5 w-4.5 h-4.5 text-amber-400" />
            <input
              ref={barcodeRef}
              type="text"
              placeholder="SCAN BARCODE DI SINI (Atau ketik & tekan Enter)..."
              value={barcodeInput}
              onChange={(e) => setBarcodeInput(e.target.value)}
              className="w-full bg-gray-850 border border-gray-700 rounded-xl pl-11 pr-4 py-3 text-sm text-white font-mono placeholder-gray-500 focus:outline-none focus:border-amber-400 transition"
              autoFocus
            />
          </form>

          <div className="relative w-full md:w-56">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-gray-500" />
            <input
              type="text"
              placeholder="Cari nama produk..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-850 border border-gray-700 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>
        </div>

        {/* Category Selector pills */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setSelectedCategory("all")}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
              selectedCategory === "all"
                ? "bg-amber-400 text-black shadow-md shadow-amber-400/10"
                : "bg-gray-900 text-gray-400 border border-gray-800 hover:text-white"
            }`}
          >
            Semua Produk
          </button>
          {categories.map((cat, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedCategory(cat)}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? "bg-amber-400 text-black shadow-md shadow-amber-400/10"
                  : "bg-gray-900 text-gray-400 border border-gray-800 hover:text-white"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Catalog list grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {filteredProducts.length === 0 ? (
            <div className="col-span-full bg-gray-900 border border-gray-800 rounded-2xl py-12 text-center text-gray-500 font-mono text-sm">
              Katalog kosong. Klik Kelola Stok untuk menambahkan produk baru.
            </div>
          ) : (
            filteredProducts.map((prod) => {
              const outOfStock = prod.stock <= 0;
              const isLowStock = prod.stock > 0 && prod.stock < 5;
              
              return (
                <div
                  key={prod.id}
                  onClick={() => !outOfStock && addToCart(prod)}
                  className={`bg-gray-900 border border-gray-800 rounded-2xl p-4 flex flex-col justify-between transition cursor-pointer relative select-none ${
                    outOfStock
                      ? "opacity-40 cursor-not-allowed"
                      : "hover:border-amber-400/50 hover:-translate-y-0.5 active:translate-y-0 duration-150"
                  }`}
                >
                  <div>
                    <div className="flex justify-between items-start mb-2">
                      <span className="text-[9px] bg-gray-800 text-gray-400 rounded-md px-1.5 py-0.5 font-mono">
                        {prod.category}
                      </span>
                      {outOfStock ? (
                        <span className="text-[9px] bg-red-950 border border-red-500/40 text-red-300 rounded font-bold px-1.5 py-0.5">
                          HABIS
                        </span>
                      ) : isLowStock ? (
                        <span className="text-[9px] bg-amber-950 border border-amber-500/40 text-amber-300 rounded font-bold px-1.5 py-0.5">
                          STOK {prod.stock}
                        </span>
                      ) : (
                        <span className="text-[9px] text-gray-500 font-mono">
                          Stok: {prod.stock}
                        </span>
                      )}
                    </div>

                    <h4 className="font-extrabold text-sm text-gray-100 leading-snug line-clamp-2">
                      {prod.name}
                    </h4>
                  </div>

                  <div className="mt-4 pt-3 border-t border-gray-800/60 flex items-center justify-between">
                    <p className="text-sm font-black text-white">
                      {new Intl.NumberFormat("id-ID", {
                        style: "currency",
                        currency: "IDR",
                        maximumFractionDigits: 0
                      }).format(prod.sellPrice)}
                    </p>

                    {/* Edit button if store manager */}
                    {isStoreStaffAdmin && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditProduct(prod);
                          setProdName(prod.name);
                          setProdBarcode(prod.barcode);
                          setProdCategory(prod.category);
                          setProdCost(prod.costPrice);
                          setProdSell(prod.sellPrice);
                          setProdStock(prod.stock);
                          setShowCatalogModal(true);
                        }}
                        className="p-1 text-gray-500 hover:text-amber-400 rounded cursor-pointer"
                        title="Edit Produk"
                      >
                        <Edit className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Shopping Cart & Checkout (cols-5) */}
      <div className="lg:col-span-5 bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-lg flex flex-col justify-between h-[calc(100vh-140px)] sticky top-6">
        <div>
          {selectedService && (
            <div className="mb-4 rounded-xl border border-amber-500/20 bg-amber-950/20 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-amber-400 font-mono font-bold">SERVIS TERPILIH</p>
                  <p className="text-sm font-bold text-white mt-1">{selectedService.customerName}</p>
                  <p className="text-[11px] text-gray-400">{selectedService.deviceBrand} {selectedService.deviceType} • {selectedService.serviceNumber}</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedService(null);
                    setServiceFee(0);
                    setServiceNotes("");
                  }}
                  className="text-xs text-gray-400 hover:text-white cursor-pointer"
                >
                  Batal
                </button>
              </div>

              <div className="mt-3 grid gap-2">
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">BIAYA SERVIS (RP)</label>
                <input
                  type="number"
                  value={serviceFee || ""}
                  onChange={(e) => setServiceFee(Number(e.target.value))}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                />
                <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono">CATATAN PEMBAYARAN</label>
                <input
                  type="text"
                  value={serviceNotes}
                  onChange={(e) => setServiceNotes(e.target.value)}
                  className="w-full bg-gray-900 border border-gray-700 rounded-lg px-3 py-2 text-sm text-white focus:outline-none"
                  placeholder="Catatan servis / sparepart"
                />
              </div>
            </div>
          )}

          <div className="flex justify-between items-center border-b border-gray-800 pb-3 mb-4">
            <h3 className="font-black text-white text-md flex items-center gap-2">
              <ShoppingBag className="w-5 h-5 text-amber-400" /> Keranjang Belanja
            </h3>
            {cart.length > 0 && (
              <button
                onClick={clearCart}
                className="text-xs text-red-400 hover:underline cursor-pointer"
              >
                Hapus Semua
              </button>
            )}
          </div>

          {/* Cart item list */}
          <div className="space-y-3.5 overflow-y-auto max-h-[calc(100vh-420px)] pr-1 font-sans">
            {cart.length === 0 ? (
              <div className="text-center py-16 text-gray-500 font-mono text-xs">
                Keranjang masih kosong.<br/>Silakan pilih produk dari katalog.
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  className="bg-gray-850/60 p-3 rounded-xl border border-gray-800"
                >
                  <div className="flex justify-between items-start gap-2">
                    <h5 className="font-bold text-xs text-white leading-relaxed line-clamp-1">
                      {item.product.name}
                    </h5>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-gray-500 hover:text-red-400 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-[10px] text-amber-400 font-mono mt-0.5">
                    {new Intl.NumberFormat("id-ID", {
                      style: "currency",
                      currency: "IDR",
                      maximumFractionDigits: 0
                    }).format(item.product.sellPrice)}
                  </p>

                  <div className="flex items-center justify-between mt-3">
                    {/* Item specific discount field */}
                    <div className="flex items-center gap-1">
                      <Tag className="w-3.5 h-3.5 text-gray-500" />
                      <span className="text-[10px] text-gray-400 font-bold mr-1">DISC:</span>
                      <input
                        type="number"
                        placeholder="Rp 0"
                        value={item.discount || ""}
                        onChange={(e) => updateCartItemDiscount(item.product.id, Number(e.target.value))}
                        className="bg-gray-800 border border-gray-700 rounded px-1.5 py-0.5 text-[10px] text-white w-20 focus:outline-none"
                      />
                    </div>

                    {/* Quantity Selector buttons */}
                    <div className="flex items-center gap-2 bg-gray-800 rounded-lg p-1 border border-gray-700">
                      <button
                        onClick={() => updateCartQty(item.product.id, item.quantity - 1)}
                        className="p-1 hover:text-amber-400"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="text-xs font-extrabold text-white px-1 font-mono">{item.quantity}</span>
                      <button
                        onClick={() => updateCartQty(item.product.id, item.quantity + 1)}
                        className="p-1 hover:text-amber-400"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Calculation summary checkout */}
        <div className="border-t border-gray-800 pt-4 mt-4 space-y-3 font-sans">
          <div className="flex justify-between text-xs text-gray-400">
            <span>Subtotal:</span>
            <span className="font-mono text-gray-200">
              {new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0
              }).format(cartSubtotal)}
            </span>
          </div>

          {selectedService && (
            <div className="flex justify-between text-xs text-amber-400">
              <span>Biaya Servis:</span>
              <span className="font-mono">
                {new Intl.NumberFormat("id-ID", {
                  style: "currency",
                  currency: "IDR",
                  maximumFractionDigits: 0
                }).format(serviceFee || 0)}
              </span>
            </div>
          )}

          {cartItemDiscounts > 0 && (
            <div className="flex justify-between text-xs text-emerald-400">
              <span>Diskon Produk:</span>
              <span className="font-mono">
                - {new Intl.NumberFormat("id-ID", {
                  style: "currency",
                  currency: "IDR",
                  maximumFractionDigits: 0
                }).format(cartItemDiscounts)}
              </span>
            </div>
          )}

          {/* General Transaction Discount */}
          <div className="flex justify-between items-center text-xs text-gray-400">
            <span className="flex items-center gap-1"><Tag className="w-3.5 h-3.5 text-amber-400" /> Diskon Transaksi:</span>
            <input
              type="number"
              placeholder="Potongan Manual (Rp)"
              value={generalDiscount || ""}
              onChange={(e) => setGeneralDiscount(Number(e.target.value))}
              className="bg-gray-800 border border-gray-700 rounded px-2 py-1 text-xs text-right text-white w-32 focus:outline-none focus:border-amber-400"
            />
          </div>

          <div className="flex justify-between items-center pt-2 border-t border-gray-800">
            <span className="text-sm font-bold text-white">TOTAL BAYAR:</span>
            <span className="text-xl font-black text-amber-400 font-mono">
              {new Intl.NumberFormat("id-ID", {
                style: "currency",
                currency: "IDR",
                maximumFractionDigits: 0
              }).format(payableTotal)}
            </span>
          </div>

          {/* Payment Method Selector */}
          <div className="space-y-1 pb-1">
            <label className="text-[10px] text-gray-400 font-bold uppercase tracking-wider font-mono flex items-center gap-1">
              <CreditCard className="w-3.5 h-3.5 text-amber-400" /> METODE PEMBAYARAN
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {(["Cash", "Transfer", "E-Wallet"] as const).map((method) => (
                <button
                  key={method}
                  type="button"
                  onClick={() => setPaymentMethod(method)}
                  className={`py-2 rounded-lg text-xs font-bold border transition cursor-pointer text-center ${
                    paymentMethod === method
                      ? "bg-amber-400 border-amber-400 text-black shadow-md"
                      : "bg-gray-800 border-gray-700 text-gray-400 hover:text-white"
                  }`}
                >
                  {method}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 && !selectedService}
            className="w-full bg-gradient-to-r from-amber-500 to-yellow-500 hover:from-amber-600 hover:to-yellow-600 disabled:from-gray-700 disabled:to-gray-800 text-black font-extrabold py-3 px-4 rounded-xl shadow-lg hover:shadow-amber-500/10 transition cursor-pointer text-center"
          >
            {selectedService ? "PROSES BAYAR SERVIS & CETAK STRUK" : "PROSES BAYAR & CETAK STRUK"}
          </button>
        </div>
      </div>

      {/* Catalog Manage Product Modal */}
      {showCatalogModal && (
        <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md p-6 relative">
            <button
              onClick={() => setShowCatalogModal(false)}
              className="absolute right-4 top-4 text-gray-400 hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="font-extrabold text-white text-lg mb-4 border-b border-gray-800 pb-3 flex items-center gap-1.5">
              <Package className="w-5 h-5 text-amber-400" />
              {editProduct ? "Perbarui Produk" : "Tambah Produk Baru"}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-4 font-sans">
              <div className="space-y-1">
                <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">NAMA PRODUK *</label>
                <input
                  type="text"
                  required
                  value={prodName}
                  onChange={(e) => setProdName(e.target.value)}
                  className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                  placeholder="Contoh: Charger Xiaomi Fastcharging 33W"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">BARCODE / SKU *</label>
                  <input
                    type="text"
                    required
                    value={prodBarcode}
                    onChange={(e) => setProdBarcode(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white font-mono focus:outline-none"
                    placeholder="Barcode produk"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">KATEGORI</label>
                  <select
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                  >
                    {categories.map((c, i) => (
                      <option key={i} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">HARGA MODAL (RP) *</label>
                  <input
                    type="number"
                    required
                    value={prodCost}
                    onChange={(e) => setProdCost(Number(e.target.value))}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                    placeholder="0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">HARGA JUAL (RP) *</label>
                  <input
                    type="number"
                    required
                    value={prodSell}
                    onChange={(e) => setProdSell(Number(e.target.value))}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                    placeholder="0"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] text-gray-400 font-bold tracking-wider font-mono">STOK AWAL *</label>
                  <input
                    type="number"
                    required
                    value={prodStock}
                    onChange={(e) => setProdStock(Number(e.target.value))}
                    className="w-full bg-gray-850 border border-gray-700 rounded-xl px-3 py-2 text-sm text-white focus:outline-none"
                    placeholder="0"
                  />
                </div>
              </div>

              <div className="flex gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCatalogModal(false)}
                  className="flex-1 bg-gray-850 hover:bg-gray-800 text-white font-bold py-3 rounded-xl transition cursor-pointer text-center"
                >
                  BATAL
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer text-center shadow-lg shadow-amber-400/10"
                >
                  SIMPAN PRODUK
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Completed Checkout Receipt Modal Dialog */}
      {completedTxn && (
        <div className="fixed inset-0 bg-black/90 flex items-center justify-center p-4 z-50">
          <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-xs p-6 relative flex flex-col justify-between items-center text-center font-sans">
            <div className="w-12 h-12 bg-emerald-500/10 text-emerald-400 rounded-full flex items-center justify-center mb-4">
              <ShoppingBag className="w-6 h-6" />
            </div>

            <h3 className="text-white font-black text-lg">Checkout Sukses!</h3>
            <p className="text-xs text-gray-400 mt-1 mb-4 font-mono">No: {completedTxn.txnNumber}</p>

            <div className="w-full bg-gray-850/60 rounded-xl p-4 border border-gray-800 mb-6 text-left space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-400">Total Belanja:</span>
                <span className="font-bold text-white">{new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 }).format(completedTxn.totalAmount)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Pembayaran:</span>
                <span className="font-bold text-amber-400">{completedTxn.paymentMethod}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-400">Kasir:</span>
                <span className="font-bold text-white">{completedTxn.cashierName}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2 w-full">
              <button
                onClick={() => handlePrintReceipt(completedTxn)}
                className="w-full bg-amber-400 hover:bg-amber-500 text-black font-extrabold py-3 rounded-xl transition cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Printer className="w-4.5 h-4.5" /> CETAK STRUK BELANJA
              </button>
              <button
                onClick={() => setCompletedTxn(null)}
                className="w-full bg-gray-800 hover:bg-gray-750 text-white font-bold py-2.5 rounded-xl transition cursor-pointer"
              >
                TRANSAKSI BARU
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
