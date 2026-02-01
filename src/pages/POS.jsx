import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

function POS() {
  const navigate = useNavigate();
  const printRef = useRef(null); // ref for the print area

  // ─── STATE ────────────────────────────────────
  const [products, setProducts] = useState([]);
  const [cart, setCart] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [loading, setLoading] = useState(false);
  const [productsLoading, setProductsLoading] = useState(true);

  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [cashEntered, setCashEntered] = useState('');

  // ─── LOAD PRODUCTS ────────────────────────────
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) { navigate('/'); return; }
    fetchProducts();
  }, [navigate]);

  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await axios.get(`${API_URL}/products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = res.data?.products || res.data || [];
      const arr = Array.isArray(data) ? data : [];
      setProducts(arr.filter(p => p.quantity > 0));
    } catch (e) {
      console.error(e);
      setProducts([]);
    } finally {
      setProductsLoading(false);
    }
  };

  // ─── CART FUNCTIONS ───────────────────────────
  const addToCart = (product) => {
    const existing = cart.find(i => i.product_id === product.id);
    if (existing) {
      if (existing.quantity < product.quantity) {
        setCart(prev => prev.map(i =>
          i.product_id === product.id
            ? { ...i, quantity: i.quantity + 1, total: (i.quantity + 1) * i.price }
            : i
        ));
      } else {
        alert('Not enough stock.');
      }
    } else {
      setCart(prev => [...prev, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.selling_price,
        quantity: 1,
        total: product.selling_price,
        max_quantity: product.quantity,
        image_path: product.image_path
      }]);
    }
  };

  const updateQuantity = (id, qty) => {
    if (qty <= 0) { removeFromCart(id); return; }
    const item = cart.find(i => i.product_id === id);
    if (item && qty > item.max_quantity) { alert('Not enough stock.'); return; }
    setCart(prev => prev.map(i =>
      i.product_id === id ? { ...i, quantity: qty, total: qty * i.price } : i
    ));
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(i => i.product_id !== id));

  // ─── TOTALS ───────────────────────────────────
  const subtotal = cart.reduce((s, i) => s + i.total, 0);
  const tax = subtotal * 0.1;
  const grandTotal = subtotal + tax;
  const change = Number(cashEntered) - grandTotal;

  // ─── PAY BUTTON ───────────────────────────────
  const handlePay = () => {
    if (cart.length === 0) { alert('Cart is empty.'); return; }
    setCashEntered(grandTotal.toFixed(2));
    setShowPaymentModal(true);
  };

  // ─── SUBMIT SALE ──────────────────────────────
  const submitSale = async () => {
    if (paymentMethod === 'cash' && Number(cashEntered) < grandTotal) {
      alert('Cash entered is less than total.'); return;
    }
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const res = await axios.post(`${API_URL}/sales`, {
        customer_name: customerName || 'Walk-in Customer',
        items: cart.map(i => ({
          product_id: i.product_id, quantity: i.quantity, price: i.price, total: i.total
        })),
        subtotal, tax, discount: 0, grand_total: grandTotal, payment_method: paymentMethod
      }, { headers: { Authorization: `Bearer ${token}` } });

      setReceiptData({
        invoiceNumber: res.data.invoiceNumber,
        customerName: customerName || 'Walk-in Customer',
        items: [...cart],
        subtotal, tax, grandTotal, paymentMethod,
        cashEntered: paymentMethod === 'cash' ? Number(cashEntered) : null,
        change: paymentMethod === 'cash' ? Number(cashEntered) - grandTotal : null,
        date: new Date()
      });

      setShowPaymentModal(false);
      setShowReceipt(true);
      setCart([]);
      setCustomerName('');
      setCashEntered('');
      fetchProducts();
    } catch (e) {
      console.error(e);
      alert(e.response?.data?.error || 'Checkout failed.');
    } finally {
      setLoading(false);
    }
  };

  // ─── PRINT RECEIPT ────────────────────────────
  const handlePrint = () => {
    const content = printRef.current;
    if (!content) return;

    const printWindow = window.open('', '', 'width=400,height=600');
    printWindow.document.write(`
      <html>
        <head>
          <title>Receipt - ${receiptData?.invoiceNumber || ''}</title>
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body {
              font-family: 'Courier New', Courier, monospace;
              width: 300px;
              margin: 0 auto;
              padding: 20px 15px;
              font-size: 13px;
              color: #000;
            }
            .header { text-align: center; margin-bottom: 15px; }
            .header .logo {
              font-size: 22px;
              font-weight: bold;
              letter-spacing: 2px;
            }
            .header .tagline { font-size: 10px; color: #666; margin-top: 2px; }
            .divider {
              border: none;
              border-top: 1px dashed #999;
              margin: 10px 0;
            }
            .divider-solid {
              border: none;
              border-top: 2px solid #000;
              margin: 10px 0;
            }
            .row { display: flex; justify-content: space-between; margin: 4px 0; }
            .row .label { color: #555; }
            .row .value { font-weight: bold; }
            .items-table { width: 100%; margin: 8px 0; }
            .items-table .header-row {
              display: flex;
              font-weight: bold;
              font-size: 11px;
              color: #555;
              text-transform: uppercase;
              border-bottom: 1px solid #ccc;
              padding-bottom: 4px;
              margin-bottom: 4px;
            }
            .items-table .item-row { display: flex; margin: 5px 0; font-size: 12px; }
            .col-item { flex: 1; }
            .col-qty { width: 40px; text-align: center; }
            .col-price { width: 55px; text-align: right; }
            .col-total { width: 60px; text-align: right; font-weight: bold; }
            .totals { margin-top: 8px; }
            .totals .row { font-size: 12px; }
            .totals .grand { font-size: 16px; font-weight: bold; margin-top: 6px; }
            .change-box {
              background: #e8f5e9;
              border: 1px solid #a5d6a7;
              border-radius: 4px;
              padding: 6px 10px;
              margin-top: 8px;
              display: flex;
              justify-content: space-between;
            }
            .change-box .label { color: #2e7d32; font-weight: bold; }
            .change-box .value { color: #2e7d32; font-weight: bold; font-size: 15px; }
            .footer { text-align: center; margin-top: 18px; font-size: 10px; color: #888; }
            .footer .thank { font-size: 13px; color: #333; font-weight: bold; margin-bottom: 4px; }
            .barcode-placeholder {
              text-align: center;
              margin: 12px 0;
              font-size: 28px;
              letter-spacing: -2px;
              color: #222;
            }
            .invoice-small { font-size: 9px; color: #999; text-align: center; margin-top: 4px; }
            @media print {
              body { width: 100%; padding: 10px; }
            }
          </style>
        </head>
        <body>
          ${content.innerHTML}
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => { printWindow.print(); printWindow.close(); }, 300);
  };

  // ─── FILTER ───────────────────────────────────
  const filteredProducts = Array.isArray(products)
    ? products.filter(p =>
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.sku.toLowerCase().includes(searchTerm.toLowerCase())
      )
    : [];

  const fmt = (n) => `$${Number(n).toFixed(2)}`;

  // ═══════════════════════════════════════════════
  // RENDER
  // ═══════════════════════════════════════════════
  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">🛒 Point of Sale</h1>
          <button onClick={() => navigate('/admin/dashboard')}
            className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition">
            ← Back
          </button>
        </div>
      </header>

      {/* Main */}
      <main className="max-w-7xl mx-auto px-6 py-6">
        <div className="flex flex-col lg:flex-row gap-6">

          {/* LEFT — Products */}
          <div className="flex-1">
            <div className="bg-white rounded-xl shadow-sm border p-4">
              <input type="text" placeholder="Search products…"
                value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 mb-4" />

              {productsLoading ? (
                <div className="text-center py-12 text-gray-500">Loading…</div>
              ) : filteredProducts.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 max-h-[580px] overflow-y-auto pr-1">
                  {filteredProducts.map(p => (
                    <button key={p.id} onClick={() => addToCart(p)}
                      className="bg-white border border-gray-200 rounded-xl p-3 hover:shadow-md hover:border-blue-400 transition text-left flex flex-col">
                      {p.image_path ? (
                        <img src={`http://localhost:5000${p.image_path}`} alt={p.name}
                          className="w-full h-28 object-cover rounded-lg mb-2" />
                      ) : (
                        <div className="w-full h-28 bg-gray-100 rounded-lg mb-2 flex items-center justify-center text-4xl">📦</div>
                      )}
                      <h3 className="font-semibold text-gray-800 truncate text-sm">{p.name}</h3>
                      <p className="text-xs text-gray-500 mb-1">{p.sku}</p>
                      <div className="mt-auto flex justify-between items-center">
                        <span className="text-base font-bold text-blue-600">{fmt(p.selling_price)}</span>
                        <span className="text-xs text-gray-400">Stock: {p.quantity}</span>
                      </div>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 text-gray-400">No products available</div>
              )}
            </div>
          </div>

          {/* RIGHT — Cart */}
          <div className="w-full lg:w-96">
            <div className="bg-white rounded-xl shadow-sm border p-5 flex flex-col" style={{ minHeight: '520px' }}>
              <h2 className="text-lg font-bold text-gray-800 mb-3">Current Sale</h2>

              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-600 mb-1">Customer Name</label>
                <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)}
                  placeholder="Walk-in Customer"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm" />
              </div>

              <div className="border-t border-b border-gray-200 py-3 mb-3 flex-1 overflow-y-auto" style={{ maxHeight: '240px' }}>
                {cart.length > 0 ? (
                  <div className="space-y-2">
                    {cart.map(item => (
                      <div key={item.product_id} className="flex items-center gap-2 bg-gray-50 rounded-lg p-2">
                        {item.image_path ? (
                          <img src={`http://localhost:5000${item.image_path}`} alt={item.name} className="w-10 h-10 object-cover rounded" />
                        ) : (
                          <div className="w-10 h-10 bg-gray-200 rounded flex items-center justify-center text-sm">📦</div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-gray-800 text-sm truncate">{item.name}</p>
                          <p className="text-xs text-gray-500">{fmt(item.price)} each</p>
                        </div>
                        <div className="flex items-center gap-1">
                          <button onClick={() => updateQuantity(item.product_id, item.quantity - 1)}
                            className="w-6 h-6 bg-gray-200 rounded hover:bg-gray-300 flex items-center justify-center text-sm font-bold">−</button>
                          <span className="w-6 text-center font-semibold text-sm">{item.quantity}</span>
                          <button onClick={() => updateQuantity(item.product_id, item.quantity + 1)}
                            className="w-6 h-6 bg-gray-200 rounded hover:bg-gray-300 flex items-center justify-center text-sm font-bold">+</button>
                        </div>
                        <span className="font-bold text-gray-800 text-sm w-16 text-right">{fmt(item.total)}</span>
                        <button onClick={() => removeFromCart(item.product_id)} className="text-red-400 hover:text-red-600 text-lg leading-none ml-1">×</button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-gray-400 text-sm">Cart is empty</div>
                )}
              </div>

              <div className="space-y-1 mb-3">
                <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span>{fmt(subtotal)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-500">Tax (10%)</span><span>{fmt(tax)}</span></div>
                <div className="flex justify-between text-lg font-bold pt-2 border-t mt-2"><span>Total</span><span className="text-blue-600">{fmt(grandTotal)}</span></div>
              </div>

              <div className="mb-3">
                <label className="block text-sm font-medium text-gray-600 mb-1">Payment Method</label>
                <div className="flex gap-2">
                  {['cash', 'card', 'online'].map(m => (
                    <button key={m} onClick={() => setPaymentMethod(m)}
                      className={`flex-1 py-2 rounded-lg text-sm font-semibold capitalize transition ${
                        paymentMethod === m ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}>
                      {m === 'cash' && '💵 '}{m === 'card' && '💳 '}{m === 'online' && '📱 '}{m}
                    </button>
                  ))}
                </div>
              </div>

              <button onClick={handlePay} disabled={cart.length === 0 || loading}
                className="w-full bg-green-600 text-white py-3 rounded-lg font-bold text-lg hover:bg-green-700 transition disabled:opacity-40 disabled:cursor-not-allowed">
                {loading ? 'Processing…' : `Pay ${fmt(grandTotal)}`}
              </button>

              <button onClick={() => { setCart([]); setCustomerName(''); }} disabled={cart.length === 0}
                className="w-full mt-2 bg-gray-100 text-gray-600 py-2 rounded-lg hover:bg-gray-200 transition text-sm disabled:opacity-40">
                Clear Cart
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* ═══ PAYMENT MODAL ═══ */}
      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl">
            <div className="p-6">
              <div className="flex justify-between items-center mb-5">
                <h2 className="text-xl font-bold text-gray-800">Complete Payment</h2>
                <button onClick={() => setShowPaymentModal(false)} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-center">
                <p className="text-sm text-blue-600 font-medium">Payment Method</p>
                <p className="text-lg font-bold text-blue-800 capitalize mt-0.5">
                  {paymentMethod === 'cash' && '💵 '}{paymentMethod === 'card' && '💳 '}{paymentMethod === 'online' && '📱 '}{paymentMethod}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 mb-4 space-y-2">
                <div className="flex justify-between text-sm"><span className="text-gray-500">Subtotal</span><span>{fmt(subtotal)}</span></div>
                <div className="flex justify-between text-sm"><span className="text-gray-500">Tax (10%)</span><span>{fmt(tax)}</span></div>
                <div className="flex justify-between text-lg font-bold border-t pt-2"><span>Total</span><span className="text-green-600">{fmt(grandTotal)}</span></div>
              </div>

              {paymentMethod === 'cash' && (
                <div className="mb-4">
                  <label className="block text-sm font-medium text-gray-700 mb-2">Cash Entered ($)</label>
                  <input type="number" step="0.01" min={grandTotal} value={cashEntered}
                    onChange={e => setCashEntered(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg text-lg font-semibold focus:ring-2 focus:ring-green-500" />
                  {Number(cashEntered) >= grandTotal && (
                    <div className="mt-3 bg-green-50 border border-green-200 rounded-lg p-3 flex justify-between">
                      <span className="text-green-700 font-medium">Change</span>
                      <span className="text-green-700 font-bold text-lg">{fmt(change)}</span>
                    </div>
                  )}
                  {Number(cashEntered) < grandTotal && Number(cashEntered) > 0 && (
                    <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-3 flex justify-between">
                      <span className="text-red-600 font-medium">Short</span>
                      <span className="text-red-600 font-bold">{fmt(grandTotal - Number(cashEntered))}</span>
                    </div>
                  )}
                </div>
              )}

              {paymentMethod === 'card' && (
                <div className="mb-4 bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                  <p className="text-3xl mb-2">💳</p>
                  <p className="text-blue-800 font-semibold">Swipe or tap card</p>
                  <p className="text-blue-600 text-sm mt-1">Click "Confirm" to complete</p>
                </div>
              )}

              {paymentMethod === 'online' && (
                <div className="mb-4 bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                  <p className="text-3xl mb-2">📱</p>
                  <p className="text-purple-800 font-semibold">Online Payment</p>
                  <p className="text-purple-600 text-sm mt-1">Click "Confirm" to process</p>
                </div>
              )}

              <div className="flex gap-3">
                <button onClick={() => setShowPaymentModal(false)}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition">Cancel</button>
                <button onClick={submitSale}
                  disabled={loading || (paymentMethod === 'cash' && Number(cashEntered) < grandTotal)}
                  className="flex-1 bg-green-600 text-white py-3 rounded-lg font-bold hover:bg-green-700 transition disabled:opacity-40 disabled:cursor-not-allowed">
                  {loading ? 'Processing…' : 'Confirm Payment'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ═══ RECEIPT MODAL ═══ */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-xl max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              {/* success header */}
              <div className="text-center mb-4">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <span className="text-3xl">✅</span>
                </div>
                <h2 className="text-xl font-bold text-green-700">Payment Successful!</h2>
              </div>

              {/* PRINTABLE RECEIPT (hidden visually, read by handlePrint) */}
              <div ref={printRef} style={{ display: 'none' }}>
                <div className="header">
                  <div className="logo">IMS STORE</div>
                  <div className="tagline">Inventory Management System</div>
                  <div className="tagline" style={{ marginTop: '6px' }}>123 Business Street, City</div>
                  <div className="tagline">Tel: +94 XX XXX XXXX</div>
                </div>
                <hr className="divider-solid" />

                <div className="row"><span className="label">Invoice</span><span className="value">{receiptData.invoiceNumber}</span></div>
                <div className="row"><span className="label">Date</span><span className="value">{receiptData.date.toLocaleDateString()}</span></div>
                <div className="row"><span className="label">Time</span><span className="value">{receiptData.date.toLocaleTimeString()}</span></div>
                <div className="row"><span className="label">Customer</span><span className="value">{receiptData.customerName}</span></div>
                <div className="row"><span className="label">Method</span><span className="value" style={{ textTransform: 'capitalize' }}>{receiptData.paymentMethod}</span></div>

                <hr className="divider" />

                <div className="items-table">
                  <div className="header-row">
                    <span className="col-item">Item</span>
                    <span className="col-qty">Qty</span>
                    <span className="col-price">Price</span>
                    <span className="col-total">Total</span>
                  </div>
                  {receiptData.items.map(item => (
                    <div className="item-row" key={item.product_id}>
                      <span className="col-item">{item.name}</span>
                      <span className="col-qty">{item.quantity}</span>
                      <span className="col-price">{fmt(item.price)}</span>
                      <span className="col-total">{fmt(item.total)}</span>
                    </div>
                  ))}
                </div>

                <hr className="divider" />

                <div className="totals">
                  <div className="row"><span className="label">Subtotal</span><span className="value">{fmt(receiptData.subtotal)}</span></div>
                  <div className="row"><span className="label">Tax (10%)</span><span className="value">{fmt(receiptData.tax)}</span></div>
                  <div className="row grand"><span>TOTAL</span><span>{fmt(receiptData.grandTotal)}</span></div>
                </div>

                {receiptData.paymentMethod === 'cash' && receiptData.cashEntered !== null && (
                  <>
                    <div className="row" style={{ marginTop: '8px' }}><span className="label">Cash Paid</span><span className="value">{fmt(receiptData.cashEntered)}</span></div>
                    <div className="change-box">
                      <span className="label">Change</span>
                      <span className="value">{fmt(receiptData.change)}</span>
                    </div>
                  </>
                )}

                <hr className="divider" style={{ marginTop: '14px' }} />

                <div className="barcode-placeholder">|||||||||||||||||||||||||||</div>
                <div className="invoice-small">{receiptData.invoiceNumber}</div>

                <div className="footer">
                  <div className="thank">Thank you for shopping!</div>
                  <div>All sales are final unless stated otherwise.</div>
                  <div style={{ marginTop: '4px' }}>www.yourstore.com</div>
                </div>
              </div>

              {/* ON-SCREEN receipt preview */}
              <div className="bg-gray-50 border rounded-lg p-4 mb-4">
                <div className="text-center mb-3">
                  <p className="font-bold text-gray-800 text-lg">IMS STORE</p>
                  <p className="text-xs text-gray-500">Invoice: {receiptData.invoiceNumber}</p>
                </div>

                <div className="space-y-1 text-sm mb-3">
                  <div className="flex justify-between"><span className="text-gray-500">Customer</span><span className="font-medium">{receiptData.customerName}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Date</span><span className="font-medium">{receiptData.date.toLocaleDateString()}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Time</span><span className="font-medium">{receiptData.date.toLocaleTimeString()}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Method</span><span className="font-medium capitalize">{receiptData.paymentMethod}</span></div>
                </div>

                <hr className="border-dashed border-gray-300 my-2" />

                <table className="w-full text-sm mb-3">
                  <thead><tr className="text-gray-500 border-b text-left">
                    <th className="py-1">Item</th><th className="py-1 text-center">Qty</th><th className="py-1 text-right">Total</th>
                  </tr></thead>
                  <tbody>
                    {receiptData.items.map(item => (
                      <tr key={item.product_id} className="border-b">
                        <td className="py-2 font-medium">{item.name}</td>
                        <td className="py-2 text-center text-gray-600">{item.quantity}</td>
                        <td className="py-2 text-right font-semibold">{fmt(item.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                <div className="space-y-1 text-sm mb-2">
                  <div className="flex justify-between"><span className="text-gray-500">Subtotal</span><span>{fmt(receiptData.subtotal)}</span></div>
                  <div className="flex justify-between"><span className="text-gray-500">Tax</span><span>{fmt(receiptData.tax)}</span></div>
                  <div className="flex justify-between text-base font-bold border-t pt-2 mt-2"><span>Total Paid</span><span className="text-green-600">{fmt(receiptData.grandTotal)}</span></div>
                </div>

                {receiptData.paymentMethod === 'cash' && receiptData.change !== null && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-3 flex justify-between mt-3">
                    <span className="text-green-700 font-medium">Change Given</span>
                    <span className="text-green-700 font-bold">{fmt(receiptData.change)}</span>
                  </div>
                )}
              </div>

              {/* action buttons */}
              <div className="flex gap-3 mb-3">
                <button onClick={handlePrint}
                  className="flex-1 bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition flex items-center justify-center gap-2">
                  <span className="text-lg">🖨️</span> Print Receipt
                </button>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowReceipt(false)}
                  className="flex-1 bg-green-600 text-white py-3 rounded-lg font-semibold hover:bg-green-700 transition">
                  New Sale
                </button>
                <button onClick={() => navigate('/admin/dashboard')}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-semibold hover:bg-gray-300 transition">
                  Dashboard
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default POS;