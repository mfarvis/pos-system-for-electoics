import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

function UserDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [products, setProducts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedProduct, setSelectedProduct] = useState(null);
  
  const [cart, setCart] = useState([]);
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [cashEntered, setCashEntered] = useState('');
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);
  const [receiptData, setReceiptData] = useState(null);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = JSON.parse(localStorage.getItem('user'));
    if (!token) { navigate('/'); return; }
    setUser(userData);
    setCustomerName(userData?.username || '');
    fetchProducts(token);
  }, [navigate]);

  const fetchProducts = async (token) => {
    try {
      const response = await axios.get(`${API_URL}/products`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const productsData = response.data?.products || response.data || [];
      setProducts(Array.isArray(productsData) ? productsData : []);
    } catch (error) {
      console.error('Error fetching products:', error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product) => {
    if (product.quantity <= 0) { alert('Out of stock'); return; }
    const existingItem = cart.find(item => item.product_id === product.id);
    if (existingItem) {
      if (existingItem.quantity < product.quantity) {
        setCart(cart.map(item =>
          item.product_id === product.id
            ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.price }
            : item
        ));
      } else {
        alert('Not enough stock.');
      }
    } else {
      setCart([...cart, {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.selling_price || product.price,
        quantity: 1,
        total: product.selling_price || product.price,
        max_quantity: product.quantity,
        image_path: product.image_path
      }]);
    }
    setShowCart(true);
  };

  const updateCartQuantity = (productId, newQuantity) => {
    if (newQuantity <= 0) { setCart(cart.filter(item => item.product_id !== productId)); return; }
    const item = cart.find(i => i.product_id === productId);
    if (item && newQuantity > item.max_quantity) { alert('Not enough stock'); return; }
    setCart(cart.map(item =>
      item.product_id === productId
        ? { ...item, quantity: newQuantity, total: newQuantity * item.price }
        : item
    ));
  };

  const removeFromCart = (productId) => setCart(cart.filter(item => item.product_id !== productId));

  const handleCheckout = () => {
    if (cart.length === 0) { alert('Cart is empty'); return; }
    setCashEntered(cartTotal.toFixed(2));
    setShowCheckout(true);
  };

  const submitCheckout = async () => {
    if (!customerName.trim()) { alert('Please enter customer name'); return; }
    if (paymentMethod === 'cash' && parseFloat(cashEntered) < cartTotal) {
      alert('Cash amount is less than total'); return;
    }
    setCheckoutLoading(true);
    try {
      const token = localStorage.getItem('token');
      const subtotal = cart.reduce((sum, item) => sum + item.total, 0);
      const tax = subtotal * 0.1;
      const grandTotal = subtotal + tax;

      const response = await axios.post(`${API_URL}/sales`, {
        customer_name: customerName,
        customer_phone: customerPhone || '',
        items: cart.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          price: item.price,
          total: item.total
        })),
        subtotal, 
        tax, 
        discount: 0, 
        grand_total: grandTotal, 
        payment_method: paymentMethod
      }, { headers: { Authorization: `Bearer ${token}` } });

      setReceiptData({
        invoiceNumber: response.data.invoiceNumber || response.data.sale?.invoice_number || 'N/A',
        customerName,
        customerPhone,
        items: [...cart],
        subtotal, 
        tax, 
        grandTotal, 
        paymentMethod,
        cashEntered: paymentMethod === 'cash' ? parseFloat(cashEntered) : null,
        change: paymentMethod === 'cash' ? parseFloat(cashEntered) - grandTotal : null,
        date: new Date()
      });

      setCart([]);
      setShowCheckout(false);
      setShowCart(false);
      setShowReceipt(true);
      fetchProducts(token);
    } catch (error) {
      console.error('Checkout error:', error);
      alert(error.response?.data?.error || 'Checkout failed');
    } finally {
      setCheckoutLoading(false);
    }
  };

  const printReceipt = () => {
    window.print();
  };

  const getCategories = () => [...new Set(products.map(p => p.category).filter(Boolean))];

  const filteredProducts = Array.isArray(products) ? products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (product.category && product.category.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesCategory = !categoryFilter || product.category === categoryFilter;
    return matchesSearch && matchesCategory;
  }) : [];

  const getStatusColor = (status) => {
    switch (status) {
      case 'in_stock': return 'bg-green-100 text-green-700 border-green-200';
      case 'low_stock': return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'out_of_stock': return 'bg-red-100 text-red-700 border-red-200';
      default: return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  const getStockStatus = (quantity) => {
    if (quantity === 0) return 'out_of_stock';
    if (quantity < 10) return 'low_stock';
    return 'in_stock';
  };

  const cartSubtotal = cart.reduce((sum, item) => sum + item.total, 0);
  const cartTax = cartSubtotal * 0.1;
  const cartTotal = cartSubtotal + cartTax;
  const change = parseFloat(cashEntered || 0) - cartTotal;
  const fmt = (amount) => `$${parseFloat(amount || 0).toFixed(2)}`;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* HEADER */}
      <header className="bg-white shadow-md border-b sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 to-purple-600 rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-2xl font-bold text-white">🛍️</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">Product Catalog</h1>
                <p className="text-sm text-gray-500">Welcome, {user?.username}!</p>
              </div>
            </div>
            <div className="flex items-center space-x-3">
              <button onClick={() => setShowCart(!showCart)}
                className="relative px-4 py-2 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl hover:from-blue-600 hover:to-blue-700 transition shadow-lg flex items-center gap-2">
                <span className="text-xl">🛒</span>
                <span className="font-semibold">Cart</span>
                {cart.length > 0 && (
                  <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs w-6 h-6 rounded-full flex items-center justify-center font-bold shadow-lg">
                    {cart.length}
                  </span>
                )}
              </button>
              <button onClick={handleLogout} className="px-4 py-2 bg-red-500 text-white rounded-xl hover:bg-red-600 transition shadow-lg">
                Logout
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* MAIN */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="bg-white rounded-2xl shadow-lg border p-6 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-semibold text-gray-700 mb-2">🔍 Search Products</label>
              <input type="text" placeholder="Search by name, SKU, or category..." value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition" />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">📂 Category</label>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition">
                <option value="">All Categories</option>
                {getCategories().map(cat => <option key={cat} value={cat}>{cat}</option>)}
              </select>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-20">
            <div className="inline-block animate-spin rounded-full h-16 w-16 border-t-4 border-b-4 border-blue-600"></div>
            <p className="mt-4 text-xl text-gray-600 font-semibold">Loading products...</p>
          </div>
        ) : filteredProducts.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map(product => {
              const status = getStockStatus(product.quantity);
              return (
                <div key={product.id}
                  className="bg-white rounded-2xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border group cursor-pointer"
                  onClick={() => setSelectedProduct(product)}>
                  <div className="relative overflow-hidden bg-gray-100">
                    {product.image_path ? (
                      <img src={`http://localhost:5000${product.image_path}`} alt={product.name}
                        className="w-full h-56 object-cover group-hover:scale-110 transition-transform duration-500" />
                    ) : (
                      <div className="w-full h-56 flex items-center justify-center bg-gradient-to-br from-gray-100 to-gray-200">
                        <span className="text-7xl opacity-40">📦</span>
                      </div>
                    )}
                    <div className="absolute top-3 right-3">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold border ${getStatusColor(status)} shadow-md`}>
                        {status.replace('_', ' ').toUpperCase()}
                      </span>
                    </div>
                  </div>
                  <div className="p-5">
                    <h3 className="font-bold text-lg text-gray-800 mb-1 line-clamp-2 group-hover:text-blue-600 transition">
                      {product.name}
                    </h3>
                    <p className="text-xs text-gray-500 mb-1">SKU: {product.sku}</p>
                    {product.category && <p className="text-xs text-gray-500 mb-3">📂 {product.category}</p>}
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <p className="text-3xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                          {fmt(product.selling_price || product.price)}
                        </p>
                        <p className="text-xs text-gray-500">Stock: {product.quantity} units</p>
                      </div>
                    </div>
                    {product.quantity > 0 ? (
                      <button onClick={(e) => { e.stopPropagation(); addToCart(product); }}
                        className="w-full py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-bold rounded-xl hover:from-green-600 hover:to-green-700 transition shadow-lg flex items-center justify-center gap-2">
                        <span className="text-lg">🛒</span> Add to Cart
                      </button>
                    ) : (
                      <button disabled className="w-full py-3 bg-gray-300 text-gray-500 font-bold rounded-xl cursor-not-allowed">
                        Out of Stock
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 bg-white rounded-2xl shadow-lg">
            <div className="text-7xl mb-4">🔍</div>
            <p className="text-2xl text-gray-500 font-semibold">No products found</p>
          </div>
        )}
      </main>

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setSelectedProduct(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-8">
              <div className="flex justify-between items-start mb-6">
                <h2 className="text-3xl font-bold text-gray-800">{selectedProduct.name}</h2>
                <button onClick={() => setSelectedProduct(null)} className="text-gray-400 hover:text-gray-600 text-3xl">×</button>
              </div>
              {selectedProduct.image_path && (
                <img src={`http://localhost:5000${selectedProduct.image_path}`} alt={selectedProduct.name}
                  className="w-full h-80 object-cover rounded-2xl mb-6 shadow-lg" />
              )}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-600">SKU</p>
                    <p className="font-bold text-lg">{selectedProduct.sku}</p>
                  </div>
                  {selectedProduct.category && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <p className="text-sm text-gray-600">Category</p>
                      <p className="font-bold text-lg">{selectedProduct.category}</p>
                    </div>
                  )}
                  {selectedProduct.brand && (
                    <div className="bg-gray-50 rounded-xl p-4">
                      <p className="text-sm text-gray-600">Brand</p>
                      <p className="font-bold text-lg">{selectedProduct.brand}</p>
                    </div>
                  )}
                  <div className="bg-gray-50 rounded-xl p-4">
                    <p className="text-sm text-gray-600">Stock</p>
                    <p className="font-bold text-lg">{selectedProduct.quantity} units</p>
                  </div>
                </div>
                <div className="bg-blue-50 rounded-xl p-6 border-2 border-blue-200">
                  <p className="text-sm text-blue-600 mb-1">Price</p>
                  <p className="text-4xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                    {fmt(selectedProduct.selling_price || selectedProduct.price)}
                  </p>
                </div>
                {selectedProduct.description && (
                  <div>
                    <p className="text-gray-600 font-semibold mb-2">Description</p>
                    <p className="text-gray-700 bg-gray-50 rounded-xl p-4">{selectedProduct.description}</p>
                  </div>
                )}
              </div>
              {selectedProduct.quantity > 0 && (
                <button onClick={() => { addToCart(selectedProduct); setSelectedProduct(null); }}
                  className="w-full mt-6 py-4 bg-gradient-to-r from-green-500 to-green-600 text-white font-bold text-lg rounded-xl hover:from-green-600 hover:to-green-700 transition shadow-xl flex items-center justify-center gap-2">
                  <span className="text-2xl">🛒</span> Add to Cart
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* CART SIDEBAR */}
      {showCart && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50" onClick={() => setShowCart(false)}>
          <div className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b bg-gradient-to-r from-blue-600 to-purple-600">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">🛒</span>
                  <div>
                    <h2 className="text-2xl font-bold text-white">Your Cart</h2>
                    <p className="text-blue-100 text-sm">{cart.length} items</p>
                  </div>
                </div>
                <button onClick={() => setShowCart(false)} className="text-white text-3xl">×</button>
              </div>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              {cart.length > 0 ? (
                <div className="space-y-4">
                  {cart.map(item => (
                    <div key={item.product_id} className="bg-gray-50 rounded-2xl p-4 shadow-md">
                      <div className="flex gap-4">
                        {item.image_path ? (
                          <img src={`http://localhost:5000${item.image_path}`} alt={item.name} className="w-24 h-24 object-cover rounded-xl" />
                        ) : (
                          <div className="w-24 h-24 bg-gray-200 rounded-xl flex items-center justify-center text-4xl">📦</div>
                        )}
                        <div className="flex-1">
                          <h3 className="font-bold text-gray-800 mb-1">{item.name}</h3>
                          <p className="text-sm text-gray-500 mb-2">{fmt(item.price)} each</p>
                          <div className="flex items-center gap-3">
                            <button onClick={() => updateCartQuantity(item.product_id, item.quantity - 1)}
                              className="w-8 h-8 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 font-bold">−</button>
                            <span className="w-12 text-center font-bold text-lg">{item.quantity}</span>
                            <button onClick={() => updateCartQuantity(item.product_id, item.quantity + 1)}
                              className="w-8 h-8 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-100 font-bold">+</button>
                            <button onClick={() => removeFromCart(item.product_id)} className="ml-auto text-red-500 text-2xl">🗑️</button>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg text-blue-600">{fmt(item.total)}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-20">
                  <div className="text-7xl mb-4 opacity-30">🛒</div>
                  <p className="text-xl text-gray-500 font-semibold">Cart is empty</p>
                </div>
              )}
            </div>
            {cart.length > 0 && (
              <div className="border-t p-6 bg-gray-50">
                <div className="space-y-2 mb-4">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span className="font-semibold">{fmt(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Tax (10%)</span>
                    <span className="font-semibold">{fmt(cartTax)}</span>
                  </div>
                  <div className="flex justify-between text-2xl font-bold border-t-2 pt-2">
                    <span>Total</span>
                    <span className="text-blue-600">{fmt(cartTotal)}</span>
                  </div>
                </div>
                <button onClick={handleCheckout}
                  className="w-full py-4 bg-gradient-to-r from-green-500 to-green-600 text-white font-bold text-lg rounded-xl hover:from-green-600 hover:to-green-700 transition shadow-xl flex items-center justify-center gap-2">
                  <span className="text-2xl">💳</span> Checkout
                </button>
                <button onClick={() => setCart([])}
                  className="w-full mt-3 py-3 bg-white border-2 border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-100 transition">
                  Clear Cart
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CHECKOUT MODAL */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg shadow-2xl">
            <div className="p-8">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-3xl font-bold text-gray-800">💳 Checkout</h2>
                <button onClick={() => setShowCheckout(false)} className="text-gray-400 text-3xl">×</button>
              </div>
              
              <div className="mb-5">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Customer Name *</label>
                <input type="text" value={customerName} onChange={e => setCustomerName(e.target.value)}
                  required
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>

              <div className="mb-5">
                <label className="block text-sm font-semibold text-gray-700 mb-2">Phone Number</label>
                <input type="tel" value={customerPhone} onChange={e => setCustomerPhone(e.target.value)}
                  placeholder="Optional"
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>

              <div className="mb-5">
                <label className="block text-sm font-semibold text-gray-700 mb-3">Payment Method *</label>
                <div className="grid grid-cols-3 gap-3">
                  {['cash', 'card', 'online'].map(method => (
                    <button key={method} onClick={() => setPaymentMethod(method)}
                      type="button"
                      className={`py-3 rounded-xl font-bold capitalize transition ${
                        paymentMethod === method
                          ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-lg'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}>
                      {method === 'cash' && '💵 '}{method === 'card' && '💳 '}{method === 'online' && '📱 '}{method}
                    </button>
                  ))}
                </div>
              </div>

              {paymentMethod === 'cash' && (
                <div className="mb-5">
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Cash Amount *</label>
                  <input type="number" step="0.01" value={cashEntered} onChange={e => setCashEntered(e.target.value)}
                    className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:ring-2 focus:ring-blue-500 text-lg font-semibold" />
                  {parseFloat(cashEntered) >= cartTotal && (
                    <div className="mt-3 bg-green-50 border-2 border-green-200 rounded-xl p-3 flex justify-between">
                      <span className="text-green-700 font-semibold">Change</span>
                      <span className="text-green-700 font-bold text-lg">{fmt(change)}</span>
                    </div>
                  )}
                </div>
              )}

              <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-4 mb-5 border-2 border-blue-200">
                <div className="flex justify-between mb-2">
                  <span className="text-gray-700">Subtotal</span>
                  <span className="font-semibold">{fmt(cartSubtotal)}</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-gray-700">Tax (10%)</span>
                  <span className="font-semibold">{fmt(cartTax)}</span>
                </div>
                <div className="flex justify-between text-xl font-bold border-t-2 border-blue-300 pt-2">
                  <span>Total</span>
                  <span className="text-green-600">{fmt(cartTotal)}</span>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={() => setShowCheckout(false)}
                  type="button"
                  className="flex-1 py-3 bg-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-300 transition">
                  Cancel
                </button>
                <button onClick={submitCheckout}
                  disabled={checkoutLoading || !customerName.trim() || (paymentMethod === 'cash' && parseFloat(cashEntered) < cartTotal)}
                  className="flex-1 py-3 bg-gradient-to-r from-green-500 to-green-600 text-white font-bold rounded-xl hover:from-green-600 hover:to-green-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2">
                  {checkoutLoading ? (
                    <>
                      <div className="animate-spin rounded-full h-5 w-5 border-t-2 border-white"></div>
                      Processing...
                    </>
                  ) : (
                    <>✅ Confirm Payment</>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RECEIPT MODAL */}
      {showReceipt && receiptData && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl">
            <div className="p-8">
              <div className="text-center mb-6">
                <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                  <span className="text-4xl">✅</span>
                </div>
                <h2 className="text-3xl font-bold text-green-700 mb-2">Payment Successful!</h2>
                <p className="text-gray-600">Thank you for your purchase</p>
                <div className="mt-4 inline-block bg-gray-100 px-4 py-2 rounded-lg">
                  <p className="text-sm text-gray-600">Invoice Number</p>
                  <p className="text-lg font-bold text-gray-800">{receiptData.invoiceNumber}</p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <div className="mb-4">
                  <p className="text-sm text-gray-600">Customer</p>
                  <p className="font-bold text-gray-800">{receiptData.customerName}</p>
                  {receiptData.customerPhone && (
                    <p className="text-sm text-gray-600">{receiptData.customerPhone}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    {receiptData.date.toLocaleString()}
                  </p>
                </div>

                <div className="border-t pt-4">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 text-gray-600">Item</th>
                        <th className="text-center py-2 text-gray-600">Qty</th>
                        <th className="text-right py-2 text-gray-600">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {receiptData.items.map(item => (
                        <tr key={item.product_id} className="border-b">
                          <td className="py-2 text-gray-800">{item.name}</td>
                          <td className="py-2 text-center text-gray-800">{item.quantity}</td>
                          <td className="py-2 text-right font-semibold text-gray-800">{fmt(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="space-y-2 mt-4 pt-4 border-t">
                  <div className="flex justify-between text-gray-700">
                    <span>Subtotal</span>
                    <span className="font-semibold">{fmt(receiptData.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-gray-700">
                    <span>Tax (10%)</span>
                    <span className="font-semibold">{fmt(receiptData.tax)}</span>
                  </div>
                  <div className="flex justify-between text-xl font-bold text-gray-800 border-t-2 pt-2">
                    <span>Grand Total</span>
                    <span className="text-green-600">{fmt(receiptData.grandTotal)}</span>
                  </div>

                  {receiptData.paymentMethod === 'cash' && (
                    <>
                      <div className="flex justify-between text-gray-700 mt-3 bg-blue-50 p-2 rounded">
                        <span>Cash Received</span>
                        <span className="font-semibold">{fmt(receiptData.cashEntered)}</span>
                      </div>
                      <div className="flex justify-between text-gray-700 bg-green-50 p-2 rounded">
                        <span>Change</span>
                        <span className="font-bold text-green-600">{fmt(receiptData.change)}</span>
                      </div>
                    </>
                  )}

                  <div className="flex justify-between text-gray-700 mt-2">
                    <span>Payment Method</span>
                    <span className="font-semibold capitalize">
                      {receiptData.paymentMethod === 'cash' && '💵 '}
                      {receiptData.paymentMethod === 'card' && '💳 '}
                      {receiptData.paymentMethod === 'online' && '📱 '}
                      {receiptData.paymentMethod}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3">
                <button onClick={printReceipt}
                  className="flex-1 py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition flex items-center justify-center gap-2">
                  <span>🖨️</span> Print Receipt
                </button>
                <button onClick={() => {
                  setShowReceipt(false);
                  setReceiptData(null);
                  setCustomerName(user?.username || '');
                  setCustomerPhone('');
                  setPaymentMethod('cash');
                  setCashEntered('');
                }}
                  className="flex-1 py-3 bg-green-600 text-white font-semibold rounded-xl hover:bg-green-700 transition">
                  Done
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default UserDashboard;