
import React, { useState, useEffect, useMemo } from 'react';
import { HashRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  Users,
  Truck,
  Receipt,
  BarChart3,
  Settings,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
  Plus,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Info,
  History,
  Lock,
  Mail,
  Eye,
  EyeOff
} from 'lucide-react';

import { User, UserRole, Part, Supplier, Customer, Invoice, StockAlert, AppNotification } from './types';
import { MOCK_USERS, MOCK_PARTS, MOCK_SUPPLIERS, MOCK_CUSTOMERS } from './constants';

// Pages
import Dashboard from './pages/Dashboard';
import Inventory from './pages/Inventory';
import Billing from './pages/Billing';
import Suppliers from './pages/Suppliers';
import Customers from './pages/Customers';
import Reports from './pages/Reports';
import Invoices from './pages/Invoices';

import { supabase } from './supabaseClient';

const App: React.FC = () => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [parts, setParts] = useState<Part[]>([]);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  // Data fetching is now triggered by fetchUserProfile after login


  const fetchAllData = async () => {
    setLoading(true);
    try {
      // 1. Fetch Suppliers
      const { data: dbSuppliers, error: supplierError } = await supabase.from('suppliers').select('*');
      if (supplierError) throw supplierError;

      const mappedSuppliers: Supplier[] = (dbSuppliers || []).map(s => ({
        id: s.id,
        name: s.name,
        contact: s.contact,
        email: s.email,
        gstNumber: s.gst_number,
        pendingPayment: s.pending_payment
      }));
      setSuppliers(mappedSuppliers);

      // 2. Fetch Parts
      const { data: dbParts, error: partError } = await supabase.from('parts').select('*');
      if (partError) throw partError;

      const mappedParts: Part[] = (dbParts || []).map(p => ({
        id: p.id,
        name: p.name,
        partNo: p.part_no,
        brand: p.brand,
        model: p.model,
        category: p.category as any,
        quantity: p.quantity,
        purchasePrice: p.purchase_price,
        sellingPrice: p.selling_price,
        gstPercent: p.gst_percent,
        supplierId: p.supplier_id,
        lowStockThreshold: p.low_stock_threshold,
        uom: p.uom
      }));
      setParts(mappedParts);

      // 3. Fetch Customers
      const { data: dbCustomers, error: customerError } = await supabase.from('customers').select('*');
      if (customerError) throw customerError;

      const mappedCustomers: Customer[] = (dbCustomers || []).map(c => ({
        id: c.id,
        name: c.name,
        phone: c.phone,
        address: c.address,
        gstNumber: c.gst_number,
        vehicleDetails: c.vehicle_details,
        loyaltyPoints: c.loyalty_points,
        purchaseHistory: []
      }));
      setCustomers(mappedCustomers);

      // 4. Fetch Invoices with Items
      // Note: We need to define the type for the joined query result or cast it
      const { data: dbInvoices, error: invoiceError } = await supabase
        .from('invoices')
        .select(`
          *,
          items:invoice_items(*)
        `);

      if (invoiceError) throw invoiceError;

      const formatDate = (dateStr: string) => {
        if (!dateStr) return '';
        return new Date(dateStr).toLocaleDateString('en-GB'); // Formats to DD/MM/YYYY
      };

      const mappedInvoices: Invoice[] = (dbInvoices || []).map(inv => ({
        id: inv.id,
        invoiceNumber: inv.invoice_number,
        invoiceDate: formatDate(inv.invoice_date),
        customerId: inv.customer_id,
        customerName: inv.customer_name,
        customerAddress: inv.customer_address,
        customerGst: inv.customer_gst,
        subTotal: inv.sub_total,
        cgstPercent: inv.cgst_percent,
        cgstAmount: inv.cgst_amount,
        sgstPercent: inv.sgst_percent,
        sgstAmount: inv.sgst_amount,
        grandTotal: inv.grand_total,
        amountInWords: inv.amount_in_words,
        cgstInWords: inv.cgst_in_words,
        sgstInWords: inv.sgst_in_words,
        paymentMode: inv.payment_mode,
        items: (inv.items || []).map((item: any) => ({
          partId: item.part_id,
          partNo: item.part_no,
          description: item.description,
          uom: item.uom,
          quantity: item.quantity,
          unitRate: item.unit_rate,
          total: item.total
        })),
        // Map metadata fields if they exist in types.ts
        vendorCode: inv.vendor_code,
        purchaseOrderNo: inv.purchase_order_no,
        purchaseOrderDate: formatDate(inv.purchase_order_date),
        billSupplyNo: inv.bill_supply_no,
        billSupplyDate: formatDate(inv.bill_supply_date),
        serviceAccountingCode: inv.service_accounting_code,
        vehicleNo: inv.vehicle_no,
        challanNoDate: inv.challan_no_date,
        asnNo: inv.asn_no
      }));
      setInvoices(mappedInvoices);

      console.log('Supabase data loaded successfully');
    } catch (error: any) {
      console.error('Error fetching initial data:', error);
      notify(`Failed to load data: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  // Login Form States
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');

  const notify = (message: string, type: AppNotification['type'] = 'success') => {
    const id = Math.random().toString(36).substr(2, 9);
    const newNotification = { id, message, type };
    setNotifications(prev => [...prev, newNotification]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 4000);
  };

  const stockAlerts = useMemo(() => {
    return parts
      .filter(p => p.quantity <= p.lowStockThreshold)
      .map(p => ({
        id: `alert-${p.id}`,
        partId: p.id,
        message: p.quantity === 0 ? `Critical: ${p.name} is out of stock!` : `Warning: ${p.name} stock is low (${p.quantity} left)`,
        type: p.quantity === 0 ? 'OUT_OF_STOCK' : 'LOW_STOCK'
      })) as StockAlert[];
  }, [parts]);

  useEffect(() => {
    // Check active session
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session?.user) {
        fetchUserProfile(session.user.id, session.user.email!);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        fetchUserProfile(session.user.id, session.user.email!);
      } else {
        setCurrentUser(null);
        setParts([]);
        setSuppliers([]);
        setCustomers([]);
        setInvoices([]);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchUserProfile = async (userId: string, email: string) => {
    try {
      // Get profile for role
      const { data: profile, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching profile:', error);
      }

      // Construct user object
      const user: User = {
        id: userId,
        name: profile?.full_name || email.split('@')[0],
        email: email,
        role: (profile?.role as UserRole) || UserRole.STAFF, // Default to STAFF if no role
        avatar: `https://ui-avatars.com/api/?name=${email}&background=random`
      };

      setCurrentUser(user);
      fetchAllData(); // Fetch application data after successful login
      notify(`Welcome back, ${user.name}!`, "success");
    } catch (error) {
      console.error('Profile fetch error:', error);
      // Fallback if profile fetch fails
      const fallbackUser: User = {
        id: userId,
        name: email.split('@')[0],
        email: email,
        role: UserRole.STAFF,
        avatar: `https://ui-avatars.com/api/?name=${email}&background=random`
      };
      setCurrentUser(fallbackUser);
      fetchAllData();
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) throw error;
      // onAuthStateChange will handle the rest
    } catch (error: any) {
      console.error('Login error:', error);
      setLoginError(error.message || 'Invalid email or password.');
      notify("Login failed", "error");
      setLoading(false);
    }
  };

  const handleDemoLogin = (user: User) => {
    setEmail(user.email);
    setPassword(user.password || '');
    // Small delay to show the form being filled
    setTimeout(() => {
      setCurrentUser(user);
      notify(`Logged in as ${user.role}`, "success");
    }, 300);
  };

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden">
        {/* Background Decorative Elements */}
        <div className="absolute top-0 -left-20 w-80 h-80 bg-indigo-600/20 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 -right-20 w-80 h-80 bg-blue-600/20 rounded-full blur-3xl"></div>

        <div className="bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl p-8 w-full max-w-md border border-slate-200 z-10 animate-in fade-in zoom-in duration-300">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-indigo-200">
              <span className="text-white text-3xl font-black">N</span>
            </div>
            <h1 className="text-3xl font-black text-slate-800 tracking-tight">NarenNet</h1>
            <p className="text-slate-500 font-medium mt-1">Management Console Login</p>
          </div>

          <form onSubmit={handleLogin} className="space-y-5">
            <div className="space-y-2">
              <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1">Work Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-700"
                  placeholder="name@company.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between items-center ml-1">
                <label className="text-xs font-black text-slate-400 uppercase tracking-widest">Password</label>
                <button type="button" className="text-[10px] font-black text-indigo-600 uppercase tracking-widest hover:underline">Forgot?</button>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input
                  required
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-12 py-3 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all font-medium text-slate-700"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            {loginError && (
              <div className="p-3 bg-rose-50 border border-rose-100 rounded-xl flex items-center gap-2 text-rose-600 text-xs font-bold animate-in slide-in-from-top-2">
                <AlertCircle size={16} />
                {loginError}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-4 bg-indigo-600 text-white rounded-xl font-black uppercase tracking-widest text-sm shadow-xl shadow-indigo-200 hover:bg-indigo-700 transition-all active:scale-[0.98]"
            >
              Sign In to Dashboard
            </button>
          </form>

          <div className="mt-10 pt-8 border-t border-slate-100 text-center">
            <p className="text-xs text-slate-400">Don't have an account? Contact your administrator.</p>
          </div>
        </div>

        <p className="absolute bottom-6 text-slate-500 text-[10px] font-bold uppercase tracking-[0.2em]">
          &copy; 2026 NarenNet • Secure Industrial Infrastructure
        </p>
      </div>
    );
  }

  return (
    <HashRouter>
      <div className="flex h-screen overflow-hidden bg-slate-50">
        {/* Toast Notification Container */}
        <div className="fixed top-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none">
          {notifications.map(n => (
            <div
              key={n.id}
              className={`pointer-events-auto flex items-center gap-3 px-5 py-4 rounded-xl shadow-2xl border-l-4 animate-in slide-in-from-right duration-300 ${n.type === 'success' ? 'bg-white border-emerald-500 text-slate-800' :
                n.type === 'error' ? 'bg-white border-rose-500 text-slate-800' :
                  n.type === 'warning' ? 'bg-white border-amber-500 text-slate-800' :
                    'bg-white border-indigo-500 text-slate-800'
                }`}
            >
              <div className={
                n.type === 'success' ? 'text-emerald-500' :
                  n.type === 'error' ? 'text-rose-500' :
                    n.type === 'warning' ? 'text-amber-500' :
                      'text-indigo-500'
              }>
                {n.type === 'success' && <CheckCircle size={24} />}
                {n.type === 'error' && <AlertCircle size={24} />}
                {n.type === 'warning' && <AlertCircle size={24} />}
                {n.type === 'info' && <Info size={24} />}
              </div>
              <p className="font-bold text-sm tracking-tight">{n.message}</p>
              <button onClick={() => setNotifications(prev => prev.filter(item => item.id !== n.id))} className="ml-2 text-slate-300 hover:text-slate-500 transition-colors">
                <X size={16} />
              </button>
            </div>
          ))}
        </div>

        {/* Sidebar */}
        <aside className={`${isSidebarOpen ? 'w-64' : 'w-20'} transition-all duration-300 bg-slate-900 text-slate-300 flex flex-col hidden md:flex z-50`}>
          <div className="p-6 flex items-center gap-4">
            <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center shrink-0">
              <span className="text-white font-black text-xl">N</span>
            </div>
            {isSidebarOpen && <span className="text-xl font-bold text-white">NarenNet</span>}
          </div>

          <nav className="flex-1 mt-6 px-4 space-y-2">
            <NavItem to="/" icon={<LayoutDashboard size={22} />} label="Dashboard" expanded={isSidebarOpen} />
            <NavItem to="/inventory" icon={<Package size={22} />} label="Inventory" expanded={isSidebarOpen} />
            <NavItem to="/billing" icon={<Receipt size={22} />} label="Billing" expanded={isSidebarOpen} />
            <NavItem to="/invoices" icon={<History size={22} />} label="Bills History" expanded={isSidebarOpen} />
            <NavItem to="/suppliers" icon={<Truck size={22} />} label="Suppliers" expanded={isSidebarOpen} />
            <NavItem to="/customers" icon={<Users size={22} />} label="Customers" expanded={isSidebarOpen} />
            <NavItem to="/reports" icon={<BarChart3 size={22} />} label="Reports" expanded={isSidebarOpen} />
          </nav>

          <div className="p-4 border-t border-slate-800 space-y-4">
            {isSidebarOpen && (
              <div className="px-2">
                <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center">
                  &copy; 2026 NarenNet
                </p>
              </div>
            )}
            <button
              onClick={async () => {
                await supabase.auth.signOut();
                setCurrentUser(null);
                notify("Logged out successfully", "info");
              }}
              className="flex items-center gap-3 w-full p-3 rounded-lg hover:bg-red-500/10 hover:text-red-400 transition-colors"
            >
              <LogOut size={22} />
              {isSidebarOpen && <span>Logout</span>}
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 md:px-8">
            <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-slate-100 rounded-lg hidden md:block">
              <Menu size={20} className="text-slate-600" />
            </button>

            <div className="flex items-center gap-6">
              <div className="relative group">
                <button className="p-2 hover:bg-slate-100 rounded-full relative">
                  <Bell size={20} className="text-slate-600" />
                  {stockAlerts.length > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
                  )}
                </button>
                <div className="absolute right-0 top-12 w-80 bg-white shadow-xl rounded-xl border border-slate-200 opacity-0 group-hover:opacity-100 transition-all invisible group-hover:visible pointer-events-none group-hover:pointer-events-auto z-[60]">
                  <div className="p-4 border-b border-slate-100 flex justify-between items-center">
                    <h3 className="font-semibold text-slate-800">Notifications</h3>
                    <span className="text-xs font-bold text-red-500 bg-red-50 px-2 py-1 rounded-full">{stockAlerts.length} New</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {stockAlerts.length > 0 ? stockAlerts.map(alert => (
                      <div key={alert.id} className="p-3 border-b border-slate-50 hover:bg-slate-50 cursor-pointer">
                        <p className={`text-sm ${alert.type === 'OUT_OF_STOCK' ? 'text-red-600 font-medium' : 'text-amber-600'}`}>{alert.message}</p>
                      </div>
                    )) : (
                      <div className="p-8 text-center text-slate-400 text-sm">No new notifications</div>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 border-l pl-6 border-slate-200">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-semibold text-slate-800 leading-none">{currentUser.name}</p>
                  <p className="text-xs text-slate-500 font-bold uppercase mt-1">{currentUser.role}</p>
                </div>
                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center font-bold text-indigo-600 border border-indigo-200">
                  {currentUser.name.split(' ').map(n => n[0]).join('')}
                </div>
              </div>
            </div>
          </header>

          <div className="flex-1 overflow-y-auto p-4 md:p-8">
            <Routes>
              <Route path="/" element={<Dashboard parts={parts} invoices={invoices} alerts={stockAlerts} />} />
              <Route path="/inventory" element={<Inventory parts={parts} setParts={setParts} suppliers={suppliers} currentUser={currentUser} notify={notify} />} />
              <Route path="/billing" element={<Billing parts={parts} setParts={setParts} customers={customers} setInvoices={setInvoices} invoices={invoices} notify={notify} />} />
              <Route path="/invoices" element={<Invoices invoices={invoices} notify={notify} />} />
              <Route path="/suppliers" element={<Suppliers suppliers={suppliers} setSuppliers={setSuppliers} parts={parts} notify={notify} />} />
              <Route path="/customers" element={<Customers customers={customers} setCustomers={setCustomers} invoices={invoices} notify={notify} />} />
              <Route path="/reports" element={<Reports parts={parts} invoices={invoices} />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </div>
        </main>
      </div>
    </HashRouter>
  );
};

const NavItem: React.FC<{ to: string, icon: React.ReactNode, label: string, expanded: boolean }> = ({ to, icon, label, expanded }) => {
  const location = useLocation();
  const isActive = location.pathname === to;

  return (
    <Link
      to={to}
      className={`flex items-center gap-3 p-3 rounded-lg transition-all duration-200 group ${isActive
        ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/20'
        : 'hover:bg-slate-800 hover:text-indigo-400'
        }`}
    >
      <span className={`${isActive ? 'text-white' : 'text-slate-400 group-hover:text-indigo-400'}`}>{icon}</span>
      {expanded && <span className="font-medium">{label}</span>}
    </Link>
  );
};

export default App;
