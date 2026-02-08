
import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Plus,
  Filter,
  MoreVertical,
  Edit2,
  Trash2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Mic,
  X
} from 'lucide-react';
import { Part, PartCategory, User, UserRole, Supplier, AppNotification } from '../types';
import { CATEGORIES } from '../constants';
import { voiceSearchQuery } from '../services/geminiService';

import { supabase } from '../supabaseClient';

interface InventoryProps {
  parts: Part[];
  setParts: React.Dispatch<React.SetStateAction<Part[]>>;
  suppliers: Supplier[];
  currentUser: User;
  notify: (msg: string, type?: AppNotification['type']) => void;
}

const Inventory: React.FC<InventoryProps> = ({ parts, setParts, suppliers, currentUser, notify }) => {
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPartId, setEditingPartId] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch Parts from Supabase
  useEffect(() => {
    fetchParts();
  }, []);

  const fetchParts = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('parts')
        .select('*');

      if (error) throw error;

      if (data) {
        // Map database fields to frontend model if necessary (snake_case to camelCase)
        const mappedParts: Part[] = data.map(item => ({
          id: item.id,
          name: item.name,
          partNo: item.part_no,
          brand: item.brand,
          model: item.model,
          category: item.category as PartCategory,
          quantity: item.quantity,
          purchasePrice: item.purchase_price,
          sellingPrice: item.selling_price,
          gstPercent: item.gst_percent,
          supplierId: item.supplier_id,
          lowStockThreshold: item.low_stock_threshold,
          uom: item.uom
        }));
        setParts(mappedParts);
      }
    } catch (error: any) {
      console.error('Error fetching parts:', error);
      notify(`Failed to load inventory: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const initialPartState: Partial<Part> = {
    name: '',
    partNo: '',
    brand: '',
    model: '',
    category: 'Engine',
    quantity: 0,
    purchasePrice: 0,
    sellingPrice: 0,
    gstPercent: 18,
    supplierId: suppliers.length > 0 ? suppliers[0].id : '',
    lowStockThreshold: 5,
    uom: 'Nos'
  };

  const [formData, setFormData] = useState<Partial<Part>>(initialPartState);

  // Handle opening modal for adding
  const openAddModal = () => {
    setEditingPartId(null);
    setFormData(initialPartState);
    setIsModalOpen(true);
  };

  // Handle opening modal for editing
  const openEditModal = (part: Part) => {
    setEditingPartId(part.id);
    setFormData(part);
    setIsModalOpen(true);
  };

  const filteredParts = useMemo(() => {
    return parts.filter(p => {
      const matchesSearch =
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.partNo.toLowerCase().includes(search.toLowerCase()) ||
        p.brand.toLowerCase().includes(search.toLowerCase()) ||
        p.model.toLowerCase().includes(search.toLowerCase());

      const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;

      return matchesSearch && matchesCategory;
    });
  }, [parts, search, selectedCategory]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.partNo || !formData.supplierId) {
      notify("Required fields missing!", "error");
      return;
    }

    try {
      const dbPart = {
        name: formData.name,
        part_no: formData.partNo,
        brand: formData.brand,
        model: formData.model,
        category: formData.category,
        quantity: formData.quantity,
        purchase_price: formData.purchasePrice,
        selling_price: formData.sellingPrice,
        gst_percent: formData.gstPercent,
        supplier_id: formData.supplierId,
        low_stock_threshold: formData.lowStockThreshold,
        uom: formData.uom
      };

      if (editingPartId) {
        // Update existing part
        const { error } = await supabase
          .from('parts')
          .update(dbPart)
          .eq('id', editingPartId);

        if (error) throw error;

        setParts(prev => prev.map(p =>
          p.id === editingPartId ? { ...p, ...formData } as Part : p
        ));
        notify(`Part "${formData.name}" updated successfully`);
      } else {
        // Add new part
        const { data, error } = await supabase
          .from('parts')
          .insert(dbPart)
          .select()
          .single();

        if (error) throw error;

        if (data) {
          const newPart: Part = {
            id: data.id,
            name: data.name,
            partNo: data.part_no,
            brand: data.brand,
            model: data.model,
            category: data.category as PartCategory,
            quantity: data.quantity,
            purchasePrice: data.purchase_price,
            sellingPrice: data.selling_price,
            gstPercent: data.gst_percent,
            supplierId: data.supplier_id,
            lowStockThreshold: data.low_stock_threshold,
            uom: data.uom
          };
          setParts(prev => [...prev, newPart]);
          notify(`New part "${formData.name}" added to inventory`);
        }
      }

      setIsModalOpen(false);
      setFormData(initialPartState);
      setEditingPartId(null);
    } catch (error: any) {
      console.error('Error saving part:', error);
      notify(`Error saving part: ${error.message}`, 'error');
    }
  };

  const handleDeletePart = async (id: string) => {
    if (currentUser.role === UserRole.STAFF) {
      notify("Unauthorized to delete inventory", "error");
      return;
    }
    const partToDelete = parts.find(p => p.id === id);
    if (confirm(`Are you sure you want to permanently delete "${partToDelete?.name}"?`)) {
      try {
        const { error } = await supabase
          .from('parts')
          .delete()
          .eq('id', id);

        if (error) throw error;

        setParts(prev => prev.filter(p => p.id !== id));
        notify(`Part "${partToDelete?.name}" deleted successfully`, "warning");
      } catch (error: any) {
        console.error('Error deleting part:', error);
        notify(`Error deleting part: ${error.message}`, 'error');
      }
    }
  };

  const handleVoiceSearch = () => {
    const recognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!recognition) {
      notify("Speech recognition not supported in this browser.", "error");
      return;
    }

    const reco = new recognition();
    reco.lang = 'en-US';
    reco.start();
    setIsListening(true);
    notify("Listening for part name...", "info");

    reco.onresult = async (event: any) => {
      const speechToText = event.results[0][0].transcript;
      setIsListening(false);
      const aiResponse = await voiceSearchQuery(speechToText);
      setSearch(aiResponse.query);
      if (aiResponse.category) setSelectedCategory(aiResponse.category);
      notify(`Search query: "${aiResponse.query}"`, "info");
    };

    reco.onerror = () => {
      setIsListening(false);
      notify("Voice recognition failed", "error");
    };
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Inventory Management</h1>
          <p className="text-slate-500">Track and manage your spare parts stock accurately.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={openAddModal}
            className="flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl font-semibold shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
          >
            <Plus size={20} />
            <span>Add New Part</span>
          </button>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Search by part name, number, brand, or model..."
            className="w-full pl-10 pr-12 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button
            onClick={handleVoiceSearch}
            className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg transition-colors ${isListening ? 'bg-red-100 text-red-600 animate-pulse' : 'hover:bg-slate-200 text-slate-500'}`}
          >
            <Mic size={18} />
          </button>
        </div>
        <div className="flex items-center gap-2">
          <Filter size={20} className="text-slate-400 shrink-0" />
          <select
            className="bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          >
            <option value="All">All Categories</option>
            {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>
      </div>

      {/* Parts Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Part Info</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Category</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Qty</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Pricing</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredParts.map((part) => (
                <tr key={part.id} className="hover:bg-slate-50/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-800 uppercase">{part.name}</span>
                      <span className="text-xs text-slate-400 font-bold">{part.partNo} • {part.brand}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="px-2.5 py-1 bg-slate-100 text-slate-600 rounded-lg text-xs font-bold uppercase">{part.category}</span>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <div className="flex flex-col items-center">
                      <span className="font-bold text-slate-700">{part.quantity} {part.uom}</span>
                      {part.quantity === 0 ? (
                        <span className="text-[9px] font-bold text-red-500 uppercase mt-1">Out of Stock</span>
                      ) : part.quantity <= part.lowStockThreshold && (
                        <span className="text-[9px] font-bold text-amber-500 uppercase mt-1">Low Stock</span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-slate-800">₹{part.sellingPrice.toFixed(2)}</span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">M.R.P</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={() => openEditModal(part)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit Part"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDeletePart(part.id)}
                        className="p-2 text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                        title="Delete Part"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filteredParts.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-20 text-center text-slate-400 font-medium italic">
                    No parts found matching your criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Part Modal (Add / Edit) */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white">
              <h2 className="text-xl font-bold text-slate-800">
                {editingPartId ? 'Update Part Details' : 'Add New Spare Part'}
              </h2>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Part Name*</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all"
                    placeholder="e.g. Front Shock Absorber"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Part Number*</label>
                  <input
                    required
                    type="text"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none transition-all uppercase"
                    placeholder="e.g. SA-55-HN"
                    value={formData.partNo}
                    onChange={(e) => setFormData({ ...formData, partNo: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Vehicle Brand/Model</label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      className="w-1/2 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      placeholder="Brand"
                      value={formData.brand}
                      onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    />
                    <input
                      type="text"
                      className="w-1/2 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      placeholder="Model"
                      value={formData.model}
                      onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Category</label>
                  <select
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value as PartCategory })}
                  >
                    {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Current Stock Level</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      className="flex-1 px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      value={formData.quantity}
                      onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                    />
                    <select
                      className="w-24 px-2 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                      value={formData.uom}
                      onChange={(e) => setFormData({ ...formData, uom: e.target.value })}
                    >
                      <option value="Nos">Nos</option>
                      <option value="Set">Set</option>
                      <option value="Kgs">Kgs</option>
                      <option value="Ltr">Ltr</option>
                    </select>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Select Supplier*</label>
                  <select
                    required
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    value={formData.supplierId}
                    onChange={(e) => setFormData({ ...formData, supplierId: e.target.value })}
                  >
                    <option value="">Select a vendor</option>
                    {suppliers.map(s => (
                      <option key={s.id} value={s.id}>{s.name} ({s.gstNumber})</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Purchase Price (₹)</label>
                  <input
                    type="number"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    placeholder="0.00"
                    value={formData.purchasePrice}
                    onChange={(e) => setFormData({ ...formData, purchasePrice: parseFloat(e.target.value) || 0 })}
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-slate-700">Selling Price (₹)</label>
                  <input
                    type="number"
                    className="w-full px-4 py-2 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/20 outline-none"
                    placeholder="0.00"
                    value={formData.sellingPrice}
                    onChange={(e) => setFormData({ ...formData, sellingPrice: parseFloat(e.target.value) || 0 })}
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-6 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2.5 text-slate-600 font-bold hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-indigo-600 text-white font-bold rounded-xl shadow-lg shadow-indigo-200 hover:bg-indigo-700 transition-all"
                >
                  {editingPartId ? 'Save Changes' : 'Register Part'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
