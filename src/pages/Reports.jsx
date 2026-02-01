import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

function Reports() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('summary');
  const [loading, setLoading] = useState(false);
  
  // Summary Report State
  const [period, setPeriod] = useState('today');
  const [summary, setSummary] = useState(null);
  
  // Sales List State
  const [sales, setSales] = useState([]);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  
  // Selected Sale Details
  const [selectedSale, setSelectedSale] = useState(null);
  const [showSaleDetails, setShowSaleDetails] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    
    if (!token || user?.role !== 'admin') {
      navigate('/');
      return;
    }
    
    // Set default dates (last 30 days)
    const today = new Date();
    const thirtyDaysAgo = new Date(today.setDate(today.getDate() - 30));
    setEndDate(new Date().toISOString().split('T')[0]);
    setStartDate(thirtyDaysAgo.toISOString().split('T')[0]);
    
    fetchSummary('today');
  }, [navigate]);

  // Fetch Sales Summary
  const fetchSummary = async (selectedPeriod) => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(
        `${API_URL}/sales/reports/summary?period=${selectedPeriod}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setSummary(response.data.summary);
    } catch (error) {
      console.error('Error fetching summary:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Sales List
  const fetchSales = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      let url = `${API_URL}/sales?`;
      if (startDate) url += `start_date=${startDate}&`;
      if (endDate) url += `end_date=${endDate}&`;
      if (paymentFilter) url += `payment_method=${paymentFilter}`;
      
      const response = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSales(response.data.sales || []);
    } catch (error) {
      console.error('Error fetching sales:', error);
    } finally {
      setLoading(false);
    }
  };

  // Fetch Single Sale Details
  const fetchSaleDetails = async (saleId) => {
    try {
      const token = localStorage.getItem('token');
      const response = await axios.get(`${API_URL}/sales/${saleId}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setSelectedSale(response.data.sale);
      setShowSaleDetails(true);
    } catch (error) {
      console.error('Error fetching sale details:', error);
    }
  };

  const handlePeriodChange = (newPeriod) => {
    setPeriod(newPeriod);
    fetchSummary(newPeriod);
  };

  const formatCurrency = (amount) => {
    return `$${(amount || 0).toFixed(2)}`;
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-800">Reports & Analytics</h1>
          <button
            onClick={() => navigate('/admin/dashboard')}
            className="px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition"
          >
            ← Back to Dashboard
          </button>
        </div>
      </header>

      {/* Tabs */}
      <div className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex space-x-8">
            <button
              onClick={() => setActiveTab('summary')}
              className={`px-4 py-3 border-b-2 font-medium transition ${
                activeTab === 'summary'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-blue-600'
              }`}
            >
              📊 Sales Summary
            </button>
            <button
              onClick={() => {
                setActiveTab('sales');
                fetchSales();
              }}
              className={`px-4 py-3 border-b-2 font-medium transition ${
                activeTab === 'sales'
                  ? 'border-blue-600 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-blue-600'
              }`}
            >
              📋 Sales History
            </button>
          </div>
        </div>
      </div>

      <main className="max-w-7xl mx-auto px-6 py-8">
        {/* Summary Tab */}
        {activeTab === 'summary' && (
          <div>
            {/* Period Selector */}
            <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Select Period</h2>
              <div className="flex gap-3 flex-wrap">
                {['today', 'week', 'month', 'year'].map((p) => (
                  <button
                    key={p}
                    onClick={() => handlePeriodChange(p)}
                    className={`px-6 py-2 rounded-lg font-medium transition ${
                      period === p
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="text-xl text-gray-500">Loading...</div>
              </div>
            ) : summary ? (
              <>
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                  <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-gray-600 text-sm font-medium">Total Sales</h3>
                      <span className="text-2xl">🛒</span>
                    </div>
                    <p className="text-3xl font-bold text-gray-800">
                      {summary.total_sales || 0}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">Transactions</p>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-gray-600 text-sm font-medium">Total Revenue</h3>
                      <span className="text-2xl">💰</span>
                    </div>
                    <p className="text-3xl font-bold text-green-600">
                      {formatCurrency(summary.total_revenue)}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">Gross sales</p>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-gray-600 text-sm font-medium">Average Sale</h3>
                      <span className="text-2xl">📈</span>
                    </div>
                    <p className="text-3xl font-bold text-blue-600">
                      {formatCurrency(summary.average_sale)}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">Per transaction</p>
                  </div>

                  <div className="bg-white rounded-xl shadow-sm border p-6">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-gray-600 text-sm font-medium">Tax Collected</h3>
                      <span className="text-2xl">🧾</span>
                    </div>
                    <p className="text-3xl font-bold text-purple-600">
                      {formatCurrency(summary.total_tax)}
                    </p>
                    <p className="text-sm text-gray-500 mt-2">Total tax</p>
                  </div>
                </div>

                {/* Payment Methods */}
                {summary.payment_methods && summary.payment_methods.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border p-6 mb-8">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">
                      Payment Methods Breakdown
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      {summary.payment_methods.map((method) => (
                        <div key={method.payment_method} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-gray-600 capitalize">
                              {method.payment_method}
                            </span>
                            <span className="text-sm text-gray-500">
                              {method.count} sales
                            </span>
                          </div>
                          <p className="text-2xl font-bold text-gray-800">
                            {formatCurrency(method.total)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Top Products */}
                {summary.top_products && summary.top_products.length > 0 && (
                  <div className="bg-white rounded-xl shadow-sm border p-6">
                    <h2 className="text-lg font-semibold text-gray-800 mb-4">
                      Top Selling Products
                    </h2>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b">
                          <tr>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                              Rank
                            </th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                              Product
                            </th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                              SKU
                            </th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                              Units Sold
                            </th>
                            <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                              Revenue
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {summary.top_products.map((product, index) => (
                            <tr key={product.id} className="border-b hover:bg-gray-50">
                              <td className="py-3 px-4">
                                <span className="font-bold text-lg text-blue-600">
                                  #{index + 1}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-medium">{product.name}</td>
                              <td className="py-3 px-4 text-sm text-gray-600">
                                {product.sku}
                              </td>
                              <td className="py-3 px-4 font-medium">
                                {product.units_sold}
                              </td>
                              <td className="py-3 px-4 font-bold text-green-600">
                                {formatCurrency(product.revenue)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-12 bg-white rounded-xl shadow-sm border">
                <p className="text-gray-500">No data available for this period</p>
              </div>
            )}
          </div>
        )}

        {/* Sales History Tab */}
        {activeTab === 'sales' && (
          <div>
            {/* Filters */}
            <div className="bg-white rounded-xl shadow-sm border p-6 mb-6">
              <h2 className="text-lg font-semibold text-gray-800 mb-4">Filter Sales</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    End Date
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Payment Method
                  </label>
                  <select
                    value={paymentFilter}
                    onChange={(e) => setPaymentFilter(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">All Methods</option>
                    <option value="cash">Cash</option>
                    <option value="card">Card</option>
                    <option value="online">Online</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <button
                    onClick={fetchSales}
                    className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium"
                  >
                    Apply Filters
                  </button>
                </div>
              </div>
            </div>

            {/* Sales Table */}
            <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50 border-b">
                    <tr>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Invoice #
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Customer
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Amount
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Payment
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Date
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Cashier
                      </th>
                      <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                        Action
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {loading ? (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-gray-500">
                          Loading...
                        </td>
                      </tr>
                    ) : sales.length > 0 ? (
                      sales.map((sale) => (
                        <tr key={sale.id} className="border-b hover:bg-gray-50">
                          <td className="py-3 px-4 font-medium">{sale.invoice_number}</td>
                          <td className="py-3 px-4">{sale.customer_name}</td>
                          <td className="py-3 px-4 font-bold text-green-600">
                            {formatCurrency(sale.grand_total)}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-xs capitalize">
                              {sale.payment_method}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {formatDate(sale.created_at)}
                          </td>
                          <td className="py-3 px-4 text-sm">{sale.cashier_name}</td>
                          <td className="py-3 px-4">
                            <button
                              onClick={() => fetchSaleDetails(sale.id)}
                              className="px-3 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition text-sm"
                            >
                              View Details
                            </button>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="7" className="py-8 text-center text-gray-500">
                          No sales found for selected filters
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Sale Details Modal */}
      {showSaleDetails && selectedSale && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
          onClick={() => setShowSaleDetails(false)}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-800">Sale Details</h2>
                  <p className="text-gray-600">{selectedSale.invoice_number}</p>
                </div>
                <button
                  onClick={() => setShowSaleDetails(false)}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              {/* Sale Info */}
              <div className="grid grid-cols-2 gap-4 mb-6 bg-gray-50 p-4 rounded-lg">
                <div>
                  <p className="text-sm text-gray-600">Customer</p>
                  <p className="font-medium">{selectedSale.customer_name}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Payment Method</p>
                  <p className="font-medium capitalize">{selectedSale.payment_method}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Date</p>
                  <p className="font-medium">{formatDate(selectedSale.created_at)}</p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Cashier</p>
                  <p className="font-medium">{selectedSale.cashier_name}</p>
                </div>
              </div>

              {/* Items */}
              <div className="mb-6">
                <h3 className="font-semibold text-gray-800 mb-3">Items</h3>
                <div className="border rounded-lg overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="text-left py-2 px-3 text-sm">Product</th>
                        <th className="text-left py-2 px-3 text-sm">Qty</th>
                        <th className="text-left py-2 px-3 text-sm">Price</th>
                        <th className="text-left py-2 px-3 text-sm">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedSale.items.map((item) => (
                        <tr key={item.id} className="border-t">
                          <td className="py-2 px-3">
                            <div>
                              <p className="font-medium">{item.product_name}</p>
                              <p className="text-xs text-gray-500">{item.sku}</p>
                            </div>
                          </td>
                          <td className="py-2 px-3">{item.quantity}</td>
                          <td className="py-2 px-3">{formatCurrency(item.price)}</td>
                          <td className="py-2 px-3 font-medium">
                            {formatCurrency(item.total)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">
                      {formatCurrency(selectedSale.subtotal)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Tax:</span>
                    <span className="font-medium">{formatCurrency(selectedSale.tax)}</span>
                  </div>
                  {selectedSale.discount > 0 && (
                    <div className="flex justify-between text-red-600">
                      <span>Discount:</span>
                      <span className="font-medium">
                        -{formatCurrency(selectedSale.discount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-xl font-bold border-t pt-2">
                    <span>Grand Total:</span>
                    <span className="text-green-600">
                      {formatCurrency(selectedSale.grand_total)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Reports;