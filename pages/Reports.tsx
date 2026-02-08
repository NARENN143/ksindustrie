
import React from 'react';
import { Part, Invoice } from '../types';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

interface ReportsProps {
  parts: Part[];
  invoices: Invoice[];
}

const Reports: React.FC<ReportsProps> = ({ parts, invoices }) => {
  // Sales by payment mode
  const paymentModeData = [
    { name: 'CASH', value: invoices.filter(i => i.paymentMode === 'CASH').length },
    { name: 'UPI', value: invoices.filter(i => i.paymentMode === 'UPI').length },
    { name: 'CARD', value: invoices.filter(i => i.paymentMode === 'CARD').length },
  ];

  // Stock distribution by category
  const categoryStock = parts.reduce((acc: any, part) => {
    acc[part.category] = (acc[part.category] || 0) + 1;
    return acc;
  }, {});
  const categoryData = Object.keys(categoryStock).map(key => ({ name: key, value: categoryStock[key] }));

  const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="space-y-8 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Reports & Analytics</h1>
        <p className="text-slate-500">Visual insights into your business performance.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 text-lg mb-8">Inventory by Category</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <h3 className="font-bold text-slate-800 text-lg mb-8">Payment Mode Preference</h3>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentModeData}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip cursor={{fill: '#f8fafc'}} />
                <Bar dataKey="value" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
        <h3 className="font-bold text-slate-800 text-lg mb-6">Valuation Summary</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Total Stock Value</p>
            <p className="text-2xl font-bold text-slate-800">₹{parts.reduce((a, b) => a + (b.purchasePrice * b.quantity), 0).toLocaleString()}</p>
          </div>
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Potential Revenue</p>
            <p className="text-2xl font-bold text-indigo-600">₹{parts.reduce((a, b) => a + (b.sellingPrice * b.quantity), 0).toLocaleString()}</p>
          </div>
          <div className="p-6 bg-slate-50 rounded-2xl border border-slate-100">
            <p className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">Net Expected Profit</p>
            <p className="text-2xl font-bold text-emerald-600">₹{parts.reduce((a, b) => a + ((b.sellingPrice - b.purchasePrice) * b.quantity), 0).toLocaleString()}</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Reports;
