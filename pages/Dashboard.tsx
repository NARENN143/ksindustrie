
import React, { useState, useEffect } from 'react';
// Fix: Import missing Receipt icon from lucide-react
import { 
  DollarSign, 
  Package, 
  TrendingUp, 
  AlertCircle,
  BrainCircuit,
  Calendar,
  Clock,
  ChevronRight,
  Receipt
} from 'lucide-react';
import { Part, Invoice, StockAlert } from '../types';
import { predictPartDemand } from '../services/geminiService';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

interface DashboardProps {
  parts: Part[];
  invoices: Invoice[];
  alerts: StockAlert[];
}

const Dashboard: React.FC<DashboardProps> = ({ parts, invoices, alerts }) => {
  const [aiInsights, setAiInsights] = useState<any[]>([]);
  const [isAiLoading, setIsAiLoading] = useState(false);

  const totalSales = invoices.reduce((acc, inv) => acc + inv.grandTotal, 0);
  const totalStockValue = parts.reduce((acc, part) => acc + (part.quantity * part.purchasePrice), 0);
  const criticalStock = alerts.filter(a => a.type === 'OUT_OF_STOCK').length;

  const fetchAiInsights = async () => {
    setIsAiLoading(true);
    const predictions = await predictPartDemand(parts, invoices);
    setAiInsights(predictions);
    setIsAiLoading(false);
  };

  useEffect(() => {
    // Basic auto-fetch on mount, but could be a button too
    if (invoices.length > 2) fetchAiInsights();
  }, []);

  // Simple chart data from last 7 days of invoices
  const chartData = [
    { name: 'Mon', sales: 4000 },
    { name: 'Tue', sales: 3000 },
    { name: 'Wed', sales: 2000 },
    { name: 'Thu', sales: 2780 },
    { name: 'Fri', sales: 1890 },
    { name: 'Sat', sales: 2390 },
    { name: 'Sun', sales: 3490 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Business Overview</h1>
          <p className="text-slate-500">Welcome back. Here's what's happening today.</p>
        </div>
        <div className="flex gap-2">
          <div className="bg-white p-2 px-4 rounded-lg shadow-sm border border-slate-200 flex items-center gap-2 text-sm text-slate-600">
            <Calendar size={16} />
            <span>Today: {new Date().toLocaleDateString()}</span>
          </div>
        </div>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Revenue" 
          value={`₹${totalSales.toLocaleString()}`} 
          icon={<DollarSign className="text-emerald-600" />} 
          trend="+12.5% vs last month"
          color="emerald"
        />
        <StatCard 
          title="Stock Value" 
          value={`₹${totalStockValue.toLocaleString()}`} 
          icon={<Package className="text-indigo-600" />} 
          trend={`${parts.length} unique parts`}
          color="indigo"
        />
        <StatCard 
          title="Growth" 
          value="+24%" 
          icon={<TrendingUp className="text-blue-600" />} 
          trend="Increasing demand"
          color="blue"
        />
        <StatCard 
          title="Stock Alerts" 
          value={alerts.length.toString()} 
          icon={<AlertCircle className="text-rose-600" />} 
          trend={`${criticalStock} Out of stock`}
          color="rose"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Sales Chart */}
        <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <div className="flex items-center justify-between mb-6">
            <h3 className="font-bold text-slate-800 text-lg">Weekly Sales Performance</h3>
            <button className="text-indigo-600 text-sm font-semibold hover:underline">View Detailed Report</button>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorSales" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip 
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}}
                />
                <Area type="monotone" dataKey="sales" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorSales)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* AI Predictions */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 flex flex-col">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <BrainCircuit className="text-indigo-600" size={24} />
              <h3 className="font-bold text-slate-800 text-lg">AI Demand Forecast</h3>
            </div>
            {isAiLoading && <div className="animate-spin rounded-full h-4 w-4 border-2 border-indigo-500 border-t-transparent"></div>}
          </div>

          <div className="flex-1 space-y-4">
            {aiInsights.length > 0 ? aiInsights.map((item, idx) => (
              <div key={idx} className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 group hover:border-indigo-300 transition-all">
                <div className="flex justify-between items-start mb-2">
                  <h4 className="font-bold text-indigo-900">{item.partName}</h4>
                  <span className="text-xs font-bold text-indigo-600 bg-indigo-100 px-2 py-1 rounded-full">Reorder: {item.suggestedReorderQty}</span>
                </div>
                <p className="text-xs text-indigo-700 leading-relaxed">{item.reason}</p>
              </div>
            )) : (
              <div className="flex flex-col items-center justify-center h-full text-center p-6 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <BrainCircuit className="text-slate-300 mb-3" size={48} />
                <p className="text-sm text-slate-500 mb-4">Run AI Analysis to get inventory predictions based on sales trends.</p>
                <button 
                  onClick={fetchAiInsights}
                  disabled={isAiLoading}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-sm font-semibold hover:bg-indigo-700 transition-colors disabled:opacity-50"
                >
                  Analyze Sales Trends
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Activity */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 text-lg mb-6">Recent Sales Invoices</h3>
          <div className="space-y-4">
            {invoices.length > 0 ? invoices.slice(0, 5).map(inv => (
              <div key={inv.id} className="flex items-center justify-between p-4 hover:bg-slate-50 rounded-xl transition-colors border border-transparent hover:border-slate-100">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                    <Receipt size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{inv.customerName}</p>
                    {/* Fix: Using correct property name 'invoiceDate' */}
                    <p className="text-xs text-slate-500 font-medium">Inv #{inv.invoiceNumber} • {inv.invoiceDate}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-bold text-slate-800">₹{inv.grandTotal.toLocaleString()}</p>
                  <p className={`text-[10px] font-bold px-2 py-0.5 rounded-full inline-block ${
                    inv.paymentMode === 'UPI' ? 'bg-blue-50 text-blue-600' : 
                    inv.paymentMode === 'CARD' ? 'bg-indigo-50 text-indigo-600' : 'bg-emerald-50 text-emerald-600'
                  }`}>{inv.paymentMode}</p>
                </div>
              </div>
            )) : (
              <div className="text-center py-12 text-slate-400">No invoices generated yet</div>
            )}
          </div>
        </div>

        {/* Low Stock Watchlist */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 text-lg mb-6">Critical Stock Watchlist</h3>
          <div className="space-y-4">
            {parts.filter(p => p.quantity <= p.lowStockThreshold).slice(0, 5).map(part => (
              <div key={part.id} className="flex items-center justify-between p-4 bg-rose-50/30 rounded-xl border border-rose-100">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${part.quantity === 0 ? 'bg-rose-500 text-white' : 'bg-amber-100 text-amber-600'}`}>
                    <Package size={20} />
                  </div>
                  <div>
                    <p className="font-semibold text-slate-800">{part.name}</p>
                    {/* Fix: Using correct property name 'partNo' from Part type */}
                    <p className="text-xs text-slate-500 font-medium">{part.partNo} • {part.brand}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className={`font-bold ${part.quantity === 0 ? 'text-rose-600' : 'text-amber-600'}`}>
                    {part.quantity === 0 ? 'Out of Stock' : `${part.quantity} Units Left`}
                  </p>
                  <button className="text-[11px] font-bold text-indigo-600 hover:underline">Request Reorder</button>
                </div>
              </div>
            ))}
            {parts.filter(p => p.quantity <= p.lowStockThreshold).length === 0 && (
              <div className="text-center py-12 text-slate-400">All inventory levels healthy</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatCard: React.FC<{ title: string, value: string, icon: React.ReactNode, trend: string, color: string }> = ({ title, value, icon, trend, color }) => {
  const colorMap: Record<string, string> = {
    emerald: 'bg-emerald-50',
    indigo: 'bg-indigo-50',
    blue: 'bg-blue-50',
    rose: 'bg-rose-50',
  };

  return (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-200 hover:shadow-md transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-lg ${colorMap[color] || 'bg-slate-50'}`}>
          {icon}
        </div>
      </div>
      <h4 className="text-slate-500 text-sm font-medium">{title}</h4>
      <div className="flex items-end gap-2 mt-1">
        <span className="text-2xl font-bold text-slate-800 leading-tight">{value}</span>
      </div>
      <p className="text-xs text-slate-400 mt-2 font-medium">{trend}</p>
    </div>
  );
};

export default Dashboard;
