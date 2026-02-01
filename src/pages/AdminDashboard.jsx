import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { 
  Package, ShoppingCart, BarChart3, Users, FileText, 
  LogOut, ChevronRight, LayoutDashboard 
} from 'lucide-react';

const API_URL = 'http://localhost:5000/api';

function AdminDashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [stats, setStats] = useState({});
  const [recentSales, setRecentSales] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    const userData = JSON.parse(localStorage.getItem('user'));

    if (!token || userData?.role !== 'admin') {
      navigate('/');
      return;
    }

    setUser(userData);
    fetchDashboardData(token);
  }, [navigate]);

  const fetchDashboardData = async (token) => {
    try {
      const [statsRes, salesRes] = await Promise.all([
        axios.get(`${API_URL}/products/stats/dashboard`, {
          headers: { Authorization: `Bearer ${token}` }
        }),
        axios.get(`${API_URL}/sales?limit=5`, {
          headers: { Authorization: `Bearer ${token}` }
        })
      ]);

      setStats(statsRes.data);
      setRecentSales(salesRes.data.slice(0, 5));
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    navigate('/');
  };

  const navItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/admin/dashboard', active: true },
    { label: 'Products', icon: Package, path: '/admin/products' },
    { label: 'POS / Sales', icon: ShoppingCart, path: '/admin/pos' },
    { label: 'Reports', icon: BarChart3, path: '/admin/reports' },
    { label: 'Users', icon: Users, path: '/admin/users' },
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="flex items-center gap-3 text-gray-600">
          <div className="w-6 h-6 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
          <span className="text-lg font-medium">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside 
        className={`bg-white border-r border-gray-200 transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'w-64' : 'w-20'}`}
      >
        <div className="h-16 border-b flex items-center px-5 justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-gradient-to-br from-indigo-600 to-blue-600 rounded-xl flex items-center justify-center shadow-md">
              <span className="text-white font-bold text-xl">S</span>
            </div>
            {sidebarOpen && (
              <span className="font-semibold text-gray-800 text-lg">Store Admin</span>
            )}
          </div>
        </div>

        <nav className="mt-6 px-3">
          {navItems.map((item) => (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-4 py-3.5 rounded-lg mb-1 transition-all
                ${item.active 
                  ? 'bg-indigo-50 text-indigo-700 font-medium' 
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'}`}
            >
              <item.icon size={20} />
              {sidebarOpen && <span>{item.label}</span>}
            </button>
          ))}
        </nav>

        <div className="absolute bottom-6 w-full px-3">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 text-gray-600 hover:bg-red-50 hover:text-red-700 rounded-lg transition-all"
          >
            <LogOut size={20} />
            {sidebarOpen && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 overflow-auto">
        {/* Top Bar */}
        <header className="bg-white border-b border-gray-200 h-16 flex items-center px-6 justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 rounded-lg hover:bg-gray-100 text-gray-600"
            >
              <ChevronRight size={20} className={`${sidebarOpen ? 'rotate-180' : ''} transition-transform`} />
            </button>
            <h1 className="text-xl font-semibold text-gray-800">Dashboard</h1>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="font-medium text-gray-800">{user?.username || 'Admin'}</p>
              <p className="text-xs text-gray-500">Administrator</p>
            </div>
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-full flex items-center justify-center text-white font-semibold shadow-sm">
              {(user?.username?.[0] || 'A').toUpperCase()}
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="p-6 lg:p-8">
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
            {[
              { title: "Total Products", value: stats.totalProducts || 0, sub: `Stock: ${stats.totalStock || 0}`, icon: Package, color: "blue" },
              { title: "Low Stock Alert", value: stats.lowStock || 0, sub: "Needs attention", icon: Package, color: "orange", urgent: true },
              { title: "Today's Sales", value: `$${(stats.salesToday || 0).toFixed(2)}`, sub: "+12% from yesterday", icon: ShoppingCart, color: "green" },
              { title: "Monthly Revenue", value: `$${(stats.monthlyProfit || 0).toFixed(2)}`, sub: "This month", icon: BarChart3, color: "purple" },
            ].map((stat, i) => (
              <div 
                key={i}
                className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm hover:shadow transition-shadow"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <p className="text-sm font-medium text-gray-500 mb-1">{stat.title}</p>
                    <p className={`text-2xl lg:text-3xl font-bold ${stat.urgent ? 'text-orange-600' : 'text-gray-900'}`}>
                      {stat.value}
                    </p>
                    <p className={`text-sm mt-2 ${stat.urgent ? 'text-orange-600' : 'text-gray-500'}`}>
                      {stat.sub}
                    </p>
                  </div>
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-${stat.color}-100 text-${stat.color}-600`}>
                    <stat.icon size={24} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Recent Sales */}
          <div className="bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden mb-8">
            <div className="px-6 py-5 border-b border-gray-100">
              <h2 className="text-lg font-semibold text-gray-800">Recent Transactions</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px]">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Invoice</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Customer</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Amount</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Date</th>
                    <th className="text-left px-6 py-4 text-sm font-medium text-gray-500">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {recentSales.length > 0 ? (
                    recentSales.map((sale) => (
                      <tr key={sale.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">{sale.invoice_number}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{sale.customer_name || 'Walk-in'}</td>
                        <td className="px-6 py-4 text-sm font-medium text-gray-900">
                          ${sale.grand_total.toFixed(2)}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-500">
                          {new Date(sale.created_at).toLocaleDateString('en-US', {
                            year: 'numeric', month: 'short', day: 'numeric'
                          })}
                        </td>
                        <td className="px-6 py-4">
                          <span className="inline-flex px-3 py-1 text-xs font-medium rounded-full bg-green-100 text-green-800">
                            Completed
                          </span>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={5} className="px-6 py-16 text-center text-gray-500">
                        No recent sales found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: "Manage Products", desc: "Add, edit & organize inventory", icon: Package, color: "blue", path: "/admin/products" },
              { title: "New Sale (POS)", desc: "Process customer transactions", icon: ShoppingCart, color: "green", path: "/admin/pos" },
              { title: "View Reports", desc: "Sales, profit & performance analytics", icon: BarChart3, color: "purple", path: "/admin/reports" },
            ].map((action, i) => (
              <button
                key={i}
                onClick={() => navigate(action.path)}
                className={`group relative bg-gradient-to-br from-${action.color}-600 to-${action.color}-700 text-white rounded-xl p-6 shadow-md hover:shadow-xl transition-all duration-300 hover:-translate-y-1`}
              >
                <div className={`absolute inset-0 bg-${action.color}-500 opacity-0 group-hover:opacity-10 transition-opacity rounded-xl`}></div>
                <div className="relative">
                  <action.icon size={40} className="mb-4 opacity-90" />
                  <h3 className="text-xl font-semibold mb-2">{action.title}</h3>
                  <p className="text-blue-100/90 text-sm">{action.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}

export default AdminDashboard;