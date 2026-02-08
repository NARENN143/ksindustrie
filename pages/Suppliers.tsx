
import React, { useState, useMemo, useEffect } from 'react';
import { Supplier, Part, AppNotification } from '../types';
import {
  Phone,
  Mail,
  Building2,
  CreditCard,
  X,
  Plus,
  History,
  Package,
  ArrowUpRight,
  ChevronRight,
  FileText,
  Download
} from 'lucide-react';

import { supabase } from '../supabaseClient';

interface SuppliersProps {
  suppliers: Supplier[];
  setSuppliers: React.Dispatch<React.SetStateAction<Supplier[]>>;
  parts: Part[];
  notify: (msg: string, type?: AppNotification['type']) => void;
}

const Suppliers: React.FC<SuppliersProps> = ({ suppliers, setSuppliers, parts, notify }) => {
  const [isAddingSupplier] = useState(false);
  const [isAddingSupplierModal, setIsAddingSupplierModal] = useState(false);
  const [viewingLedgerId, setViewingLedgerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch Suppliers
  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('suppliers')
        .select('*');

      if (error) throw error;

      if (data) {
        const mappedSuppliers: Supplier[] = data.map(item => ({
          id: item.id,
          name: item.name,
          contact: item.contact,
          email: item.email,
          gstNumber: item.gst_number,
          pendingPayment: item.pending_payment
        }));
        setSuppliers(mappedSuppliers);
      }
    } catch (error: any) {
      console.error('Error fetching suppliers:', error);
      notify(`Failed to load suppliers: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const [newSupplier, setNewSupplier] = useState<Partial<Supplier>>({
    name: '',
    contact: '',
    email: '',
    gstNumber: '',
    pendingPayment: 0
  });

  const ledgerSupplier = useMemo(() =>
    suppliers.find(s => s.id === viewingLedgerId),
    [viewingLedgerId, suppliers]
  );

  const supplierParts = useMemo(() =>
    parts.filter(p => p.supplierId === viewingLedgerId),
    [viewingLedgerId, parts]
  );

  const ledgerStats = useMemo(() => {
    const totalValue = supplierParts.reduce((acc, p) => acc + (p.purchasePrice * p.quantity), 0);
    const totalQty = supplierParts.reduce((acc, p) => acc + p.quantity, 0);
    return { totalValue, totalQty, skuCount: supplierParts.length };
  }, [supplierParts]);

  // Mock transaction data for the ledger
  const mockTransactions = [
    { id: 'TX-001', date: '2023-11-20', type: 'PURCHASE', desc: 'Batch: Engine Components', amount: 15400, status: 'PAID' },
    { id: 'TX-002', date: '2023-11-25', type: 'PAYMENT', desc: 'Wire Transfer - Ref #4492', amount: -15400, status: 'COMPLETED' },
    { id: 'TX-003', date: '2023-12-02', type: 'PURCHASE', desc: 'Batch: Brake Systems', amount: 28000, status: 'PARTIAL' },
  ];

  const handleAddSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSupplier.name || !newSupplier.gstNumber) {
      notify("Supplier name and GST number are required!", "error");
      return;
    }

    try {
      const dbSupplier = {
        name: newSupplier.name!,
        contact: newSupplier.contact || '',
        email: newSupplier.email || '',
        gst_number: newSupplier.gstNumber!,
        pending_payment: newSupplier.pendingPayment || 0
      };

      const { data, error } = await supabase
        .from('suppliers')
        .insert(dbSupplier)
        .select()
        .single();

      if (error) throw error;

      if (data) {
        const supplier: Supplier = {
          id: data.id,
          name: data.name,
          contact: data.contact,
          email: data.email,
          gstNumber: data.gst_number,
          pendingPayment: data.pending_payment
        };

        setSuppliers(prev => [...prev, supplier]);
        setIsAddingSupplierModal(false);
        setNewSupplier({ name: '', contact: '', email: '', gstNumber: '', pendingPayment: 0 });
        notify(`Supplier "${supplier.name}" registered successfully`);
      }
    } catch (error: any) {
      console.error('Error adding supplier:', error);
      notify(`Error adding supplier: ${error.message}`, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Supplier Management</h1>
          <p className="text-slate-500">Manage vendor profiles and track financial ledgers.</p>
        </div>
        <button
          onClick={() => setIsAddingSupplierModal(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
        >
          <Plus size={20} />
          Add New Supplier
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {suppliers.map(supplier => {
          const sParts = parts.filter(p => p.supplierId === supplier.id);
          return (
            <div key={supplier.id} className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 flex flex-col h-full hover:shadow-md transition-shadow group">
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-600 shrink-0">
                  <Building2 size={24} />
                </div>
                <div className="text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">GST Number</span>
                  <span className="text-xs font-bold text-slate-800">{supplier.gstNumber}</span>
                </div>
              </div>

              <h3 className="text-lg font-bold text-slate-800 mb-1">{supplier.name}</h3>
              <div className="flex flex-col gap-2 mt-4 flex-1">
                <div className="flex items-center gap-3 text-slate-600">
                  <Phone size={16} className="text-slate-400" />
                  <span className="text-sm font-medium">{supplier.contact || 'No contact'}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <Mail size={16} className="text-slate-400" />
                  <span className="text-sm font-medium">{supplier.email || 'No email'}</span>
                </div>
                <div className="flex items-center gap-3 text-slate-600">
                  <CreditCard size={16} className="text-slate-400" />
                  <span className="text-sm font-bold text-rose-600">Balance: ₹{supplier.pendingPayment.toLocaleString()}</span>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-slate-100 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active Catalog</p>
                  <p className="text-sm font-bold text-slate-800">{sParts.length} SKUs</p>
                </div>
                <button
                  onClick={() => setViewingLedgerId(supplier.id)}
                  className="flex items-center gap-1.5 text-indigo-600 text-sm font-bold hover:text-indigo-800 transition-colors group-hover:translate-x-1 duration-200"
                >
                  View Ledger <ChevronRight size={16} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Ledger Modal */}
      {viewingLedgerId && ledgerSupplier && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-slate-50 rounded-3xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden flex flex-col animate-in slide-in-from-bottom duration-300">
            {/* Header */}
            <div className="p-6 bg-white border-b border-slate-200 flex justify-between items-center">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-indigo-600 text-white rounded-2xl flex items-center justify-center">
                  <History size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-800">{ledgerSupplier.name}</h2>
                  <p className="text-xs text-slate-500 font-bold uppercase tracking-wider">Financial Ledger & Inventory</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => notify("Ledger download started", "info")} className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors">
                  <Download size={20} />
                </button>
                <button
                  onClick={() => setViewingLedgerId(null)}
                  className="p-2.5 bg-slate-100 text-slate-600 rounded-xl hover:bg-slate-200 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
              {/* Summary Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3 text-indigo-600 mb-2">
                    <Package size={20} />
                    <span className="text-xs font-bold uppercase tracking-widest">Inventory Value</span>
                  </div>
                  <p className="text-2xl font-black text-slate-800">₹{ledgerStats.totalValue.toLocaleString()}</p>
                  <p className="text-xs text-slate-500 mt-1">{ledgerStats.totalQty} Units across {ledgerStats.skuCount} SKUs</p>
                </div>
                <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                  <div className="flex items-center gap-3 text-rose-600 mb-2">
                    <CreditCard size={20} />
                    <span className="text-xs font-bold uppercase tracking-widest">Pending Dues</span>
                  </div>
                  <p className="text-2xl font-black text-rose-600">₹{ledgerSupplier.pendingPayment.toLocaleString()}</p>
                  <p className="text-xs text-slate-500 mt-1">Last payment: 12 days ago</p>
                </div>
                <div className="bg-indigo-900 p-6 rounded-2xl shadow-xl text-white">
                  <div className="flex items-center gap-3 text-indigo-300 mb-2">
                    <ArrowUpRight size={20} />
                    <span className="text-xs font-bold uppercase tracking-widest">Total Sourcing</span>
                  </div>
                  <p className="text-2xl font-black">₹{(ledgerStats.totalValue + 43400).toLocaleString()}</p>
                  <p className="text-xs text-indigo-300 mt-1">Life-time business value</p>
                </div>
              </div>

              {/* Tabs / Content */}
              <div className="space-y-8">
                {/* Supplied Items */}
                <section>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2">
                      <FileText size={16} className="text-indigo-600" /> Active Supply Catalog
                    </h3>
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Part Info</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Stock</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Unit Cost</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Total Value</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {supplierParts.map(part => (
                          <tr key={part.id} className="text-xs">
                            <td className="px-6 py-4">
                              <p className="font-bold text-slate-800 uppercase">{part.name}</p>
                              <p className="text-[10px] text-slate-400">{part.partNo}</p>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className="font-bold">{part.quantity} {part.uom}</span>
                            </td>
                            <td className="px-6 py-4 text-right font-medium">₹{part.purchasePrice.toLocaleString()}</td>
                            <td className="px-6 py-4 text-right font-bold text-slate-800">₹{(part.purchasePrice * part.quantity).toLocaleString()}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>

                {/* Transaction History */}
                <section>
                  <h3 className="text-sm font-bold text-slate-800 uppercase tracking-widest flex items-center gap-2 mb-4">
                    <History size={16} className="text-indigo-600" /> Transaction Ledger
                  </h3>
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                    <table className="w-full text-left">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest">Description</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Type</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Amount</th>
                          <th className="px-6 py-3 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {mockTransactions.map((tx, idx) => (
                          <tr key={idx} className="text-xs">
                            <td className="px-6 py-4 font-medium text-slate-500">{new Date(tx.date).toLocaleDateString()}</td>
                            <td className="px-6 py-4 font-bold text-slate-800">{tx.desc}</td>
                            <td className="px-6 py-4 text-center">
                              <span className={`px-2 py-1 rounded-lg font-black text-[9px] ${tx.type === 'PURCHASE' ? 'bg-slate-100 text-slate-600' : 'bg-emerald-50 text-emerald-600'}`}>
                                {tx.type}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-right font-bold">
                              <span className={tx.amount < 0 ? 'text-emerald-600' : 'text-slate-800'}>
                                {tx.amount < 0 ? '-' : ''}₹{Math.abs(tx.amount).toLocaleString()}
                              </span>
                            </td>
                            <td className="px-6 py-4 text-center">
                              <span className={`px-2 py-1 rounded-full text-[9px] font-black ${tx.status === 'PAID' || tx.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
                                }`}>
                                {tx.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            </div>

            <div className="p-4 bg-white border-t border-slate-200 flex justify-between items-center text-xs text-slate-400 font-bold uppercase tracking-widest">
              <span>Ledger ID: LDG-{ledgerSupplier.id.toUpperCase()}</span>
              <span>Last Synchronized: Just Now</span>
            </div>
          </div>
        </div>
      )}

      {/* Add Supplier Modal */}
      {isAddingSupplierModal && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-white">
              <h2 className="text-xl font-bold text-slate-800">Register New Supplier</h2>
              <button onClick={() => setIsAddingSupplierModal(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={20} /></button>
            </div>
            <form onSubmit={handleAddSupplier} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Supplier Name*</label>
                <input
                  required
                  type="text"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none font-bold"
                  placeholder="Enter business name"
                  value={newSupplier.name}
                  onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">GST Number*</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none font-bold uppercase"
                    placeholder="e.g. 33AVBP..."
                    value={newSupplier.gstNumber}
                    onChange={(e) => setNewSupplier({ ...newSupplier, gstNumber: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Contact No.</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none font-bold"
                    placeholder="Enter phone number"
                    value={newSupplier.contact}
                    onChange={(e) => setNewSupplier({ ...newSupplier, contact: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">Email Address</label>
                <input
                  type="email"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:outline-none font-bold"
                  placeholder="vendor@example.com"
                  value={newSupplier.email}
                  onChange={(e) => setNewSupplier({ ...newSupplier, email: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => setIsAddingSupplierModal(false)}
                  className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors uppercase text-xs tracking-widest"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all uppercase text-xs tracking-widest"
                >
                  Register Supplier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Suppliers;
