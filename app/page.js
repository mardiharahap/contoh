"use client";

import { useEffect, useState } from "react";

export default function Page() {
  const [activeTab, setActiveTab] = useState("produk");
  const [products, setProducts] = useState([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState("");
  const [multiOrder, setMultiOrder] = useState(false);
  const [multiNumbers, setMultiNumbers] = useState([]);
  const [currentNumber, setCurrentNumber] = useState("");
  const [trxResult, setTrxResult] = useState(null);
  const [stockPopup, setStockPopup] = useState(false);
  const [stock, setStock] = useState([]);
  const [loadingStock, setLoadingStock] = useState(false);
  const [historyList, setHistoryList] = useState([]);
  const [refidInput, setRefidInput] = useState("");
  const [checkingRefid, setCheckingRefid] = useState(false);

  const categories = [
    { key: "BPAL", label: "BPAL" },
    { key: "BPAXXL", label: "BPAXXL" },
    { key: "XLA", label: "AKRAB(XLA)" },
  ];

  // --- Fetch Produk ---
  useEffect(() => {
    async function fetchProducts() {
      try {
        const res = await fetch("/api/products");
        const data = await res.json();
        setProducts(Array.isArray(data) ? data : data?.data || []);
      } catch {
        setProducts([]);
      } finally {
        setLoadingProducts(false);
      }
    }
    fetchProducts();
  }, []);

  // --- Stock popup click outside ---
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (!stockPopup) return;
      const popup = document.getElementById("stock-popup");
      if (popup && !popup.contains(event.target)) setStockPopup(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [stockPopup]);

  // --- Filter Produk per kategori ---
  const filteredProducts = selectedCategory
    ? products.filter((p) => p.kode_produk.startsWith(selectedCategory))
    : [];

  // --- Multiorder ---
  const addNumber = () => {
    if (currentNumber.trim()) {
      setMultiNumbers([...multiNumbers, currentNumber.trim()]);
      setCurrentNumber("");
    }
  };
  const removeNumber = (idx) => {
    setMultiNumbers(multiNumbers.filter((_, i) => i !== idx));
  };

  // --- Transaksi ---
  // --- Transaksi ---
  const handleTrx = async (e) => {
    e.preventDefault();
    setTrxResult(null);

    if (!selectedProduct) {
      alert("Pilih produk terlebih dahulu!");
      return;
    }

    const numbers = multiOrder ? multiNumbers : [currentNumber];
    if (numbers.length === 0 || numbers.some(n => !n.trim())) {
      alert("Masukkan nomor tujuan!");
      return;
    }

    let results = [];

    for (let num of numbers) {
      try {
        const res = await fetch("/api/trx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ produk: selectedProduct, tujuan: num }),
        });

        if (!res.ok) {
          const text = await res.text();
          results.push({ nomor: num, result: { error: `HTTP ${res.status}: ${text}` } });
          continue;
        }

        const data = await res.json();
        results.push({ nomor: num, result: data.trx || data });
      } catch (err) {
        results.push({ nomor: num, result: { error: err.message } });
      }
    }

    setTrxResult(results);

    // reset form
    setCurrentNumber("");
    if (multiOrder) setMultiNumbers([]);
  };

  // --- Cek Stok ---
  const handleStock = async () => {
    setLoadingStock(true);
    setStock([]);
    try {
      const res = await fetch("/api/cek_stok");
      const data = await res.json();
      setStock(data?.data || data || []);
      setStockPopup(true);
    } catch {
      setStock([{ error: "Gagal ambil stok" }]);
      setStockPopup(true);
    } finally {
      setLoadingStock(false);
    }
  };

  // --- Cek RefID History ---
  const checkRefid = async () => {
    if (!refidInput.trim()) return;
    setCheckingRefid(true);
    try {
      const res = await fetch(`/api/history?refid=${refidInput.trim()}`);
      const data = await res.json();
      setHistoryList([data]);
    } catch {
      setHistoryList([{ error: "Gagal ambil history" }]);
    } finally {
      setCheckingRefid(false);
    }
  };

  // --- Polling live webhook ---
  useEffect(() => {
    if (activeTab !== "history") return;

    const interval = setInterval(async () => {
      try {
        const res = await fetch("/api/webhook", { method: "POST" });
        const data = await res.json();
        setHistoryList(data);
      } catch { }
    }, 5000);

    return () => clearInterval(interval);
  }, [activeTab]);



  return (
    <div className="min-h-screen bg-gray-50 py-6 px-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Menu Tabs */}
        <div className="flex gap-2 mb-4">
          {["produk", "pembelian", "profile", "history"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded text-sm font-semibold ${activeTab === tab ? "bg-blue-600 text-white" : "bg-white text-gray-700 shadow"
                }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </button>
          ))}
        </div>

        {/* Produk Tab */}
        {activeTab === "produk" && (
          <section>
            <h1 className="text-2xl font-bold mb-3">📦 Produk</h1>
            {loadingProducts ? (
              <p className="text-gray-500">Loading...</p>
            ) : products.length === 0 ? (
              <p className="text-gray-500">Tidak ada produk.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {products.map((item) => (
                  <div
                    key={item.kode_produk}
                    className="bg-white p-4 rounded-lg shadow-sm flex flex-col"
                  >
                    <h2 className="font-semibold text-sm break-words" title={item.nama_produk}>
                      {item.nama_produk}
                    </h2>
                    <p className="text-xs text-gray-400">{item.kode_produk}</p>
                    <p className="text-blue-600 font-bold text-sm mt-1">
                      Rp {Number(item.harga_final ?? item.harga ?? 0).toLocaleString()}
                    </p>
                    <p className="text-xs text-gray-500 whitespace-pre-line mt-2 flex-1">
                      {item.deskripsi || "-"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Pembelian Tab */}
        {activeTab === "pembelian" && (
          <section>
            <h1 className="text-2xl font-bold mb-3">🛒 Pembelian</h1>

            {/* Kategori */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              {categories.map((cat) => (
                <div
                  key={cat.key}
                  onClick={() =>
                    setSelectedCategory(selectedCategory === cat.key ? null : cat.key)
                  }
                  className={`p-4 rounded-lg shadow-sm text-center cursor-pointer font-semibold ${selectedCategory === cat.key ? "bg-blue-600 text-white" : "bg-white text-gray-700"
                    }`}
                >
                  {cat.label}
                </div>
              ))}
            </div>

            {/* Produk */}
            {selectedCategory && (
              <div className="mb-4">
                <label className="block font-semibold mb-1">Pilih Produk:</label>
                <select
                  className="border rounded w-full px-2 py-1 text-sm"
                  value={selectedProduct}
                  onChange={(e) => setSelectedProduct(e.target.value)}
                >
                  <option value="">-- Pilih Produk --</option>
                  {filteredProducts.map((p) => (
                    <option key={p.kode_produk} value={p.kode_produk}>
                      {p.nama_produk} ({p.kode_produk}) - Rp{" "}
                      {Number(p.harga_final ?? p.harga ?? 0).toLocaleString()}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Multiorder */}
            <div className="mb-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={multiOrder}
                  onChange={(e) => setMultiOrder(e.target.checked)}
                />
                Multiorder
              </label>

              {multiOrder ? (
                <div className="mt-2">
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={currentNumber}
                      onChange={(e) => setCurrentNumber(e.target.value)}
                      onKeyDown={(e) =>
                        e.key === "Enter" && (e.preventDefault(), addNumber())
                      }
                      className="border rounded px-2 py-1 w-full text-sm"
                      placeholder="Masukkan nomor, tekan enter untuk tambah"
                    />
                    <button
                      onClick={addNumber}
                      className="bg-blue-600 text-white px-3 py-1 rounded text-sm"
                    >
                      Tambah
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {multiNumbers.map((num, idx) => (
                      <span
                        key={idx}
                        className="bg-gray-200 px-2 py-1 rounded flex items-center gap-1 text-xs"
                      >
                        {num}
                        <button
                          onClick={() => removeNumber(idx)}
                          className="text-red-500 font-bold"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              ) : (
                <input
                  type="text"
                  value={currentNumber}
                  onChange={(e) => setCurrentNumber(e.target.value)}
                  className="border rounded px-2 py-1 w-full text-sm mt-2"
                  placeholder="Nomor tujuan"
                />
              )}
            </div>

            {/* Tombol */}
            <div className="flex gap-2 mb-4">
              <button
                onClick={handleTrx}
                className="bg-green-600 text-white px-4 py-1 rounded text-sm"
              >
                Beli
              </button>
              <button
                onClick={handleStock}
                className="bg-purple-600 text-white px-4 py-1 rounded text-sm"
              >
                {loadingStock ? "Loading..." : "Cek Stok"}
              </button>
            </div>

            {/* Hasil */}
            {trxResult && (
              <div className="mt-2 p-2 bg-gray-100 rounded text-xs">
                {trxResult.map((r, idx) => (
                  <div key={idx} className="mb-1">
                    <span className="font-semibold">{r.nomor}</span> :{" "}
                    {r.result.error ? (
                      <span className="text-red-500">{r.result.error}</span>
                    ) : (
                      <span className="text-green-600">Berhasil ✅</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Stok Popup */}
        {stockPopup && (
          <div className="fixed inset-0 flex items-center justify-center z-50 pointer-events-none">
            <div
              id="stock-popup"
              className="bg-white p-4 rounded shadow-lg max-w-md w-full pointer-events-auto relative"
            >
              <h2 className="font-bold mb-2">📊 Stok Produk</h2>
              <button
                className="absolute top-2 right-2 text-gray-500"
                onClick={() => setStockPopup(false)}
              >
                ×
              </button>
              {stock.length === 0 ? (
                <p className="text-gray-500 text-sm">Tidak ada data stok.</p>
              ) : (
                <ul className="text-sm max-h-60 overflow-y-auto">
                  {stock.map((s, idx) =>
                    s.error ? (
                      <li key={idx} className="text-red-500">{s.error}</li>
                    ) : (
                      <li key={idx} className="border-b py-1 flex justify-between">
                        <span>{s.kode_produk || "-"}</span>
                        <span>{s.nama || "-"}</span>
                        <span>{s.sisa_slot ?? 0} unit</span>
                      </li>
                    )
                  )}
                </ul>
              )}
              <button
                className="mt-2 bg-blue-600 text-white px-4 py-1 rounded text-sm"
                onClick={() => setStockPopup(false)}
              >
                Tutup
              </button>
            </div>
          </div>
        )}

        {/* Profile */}
        {activeTab === "profile" && (
          <section className="bg-white p-4 rounded-lg shadow-sm">
            <h2 className="font-bold mb-2">👤 Profile</h2>
            <p className="text-sm text-gray-600">Ini halaman profile pengguna.</p>
          </section>
        )}

        {/* History */}
        {activeTab === "history" && (
          <section className="bg-white p-4 rounded-lg shadow-sm">
            <h2 className="font-bold mb-2">📜 History Transaksi</h2>

            <div className="flex gap-2 mb-2">
              <input
                type="text"
                className="border rounded px-2 py-1 text-sm flex-1"
                placeholder="Masukkan RefID"
                value={refidInput}
                onChange={(e) => setRefidInput(e.target.value)}
              />
              <button
                onClick={checkRefid}
                className="bg-blue-600 text-white px-3 py-1 rounded text-sm"
              >
                {checkingRefid ? "Loading..." : "Cek"}
              </button>
            </div>

            <div className="text-xs max-h-96 overflow-y-auto">
              {historyList.length === 0 ? (
                <p className="text-gray-500">Belum ada transaksi.</p>
              ) : (
                historyList.map((h, idx) => (
                  <div key={idx} className="border-b py-1">
                    {h.error ? (
                      <span className="text-red-500">{h.error}</span>
                    ) : (
                      <>
                        <div>Tujuan: {h.tujuan}</div>
                        <div>Produk: {h.produk}</div>
                        <div>Status: {h.status === 0 ? "Sukses ✅" : "Gagal ❌"}</div>
                        <div>Keterangan: {h.keterangan}</div>
                        <div>Waktu: {h.waktu}</div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
