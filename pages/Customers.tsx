
import React, { useState, useEffect } from 'react';
import { Customer, Invoice, AppNotification } from '../types';
import {
  Users,
  Phone,
  Car,
  Star,
  Plus,
  X,
  MapPin,
  Building2
} from 'lucide-react';

import { supabase } from '../supabaseClient';

interface CustomersProps {
  customers: Customer[];
  setCustomers: React.Dispatch<React.SetStateAction<Customer[]>>;
  invoices: Invoice[];
  notify: (msg: string, type?: AppNotification['type']) => void;
}

const Customers: React.FC<CustomersProps> = ({ customers, setCustomers, invoices, notify }) => {
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const [loading, setLoading] = useState(true);

  // Fetch Customers
  useEffect(() => {
    fetchCustomers();
  }, []);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('customers')
        .select('*');

      if (error) throw error;

      if (data) {
        const mappedCustomers: Customer[] = data.map(item => ({
          id: item.id,
          name: item.name,
          phone: item.phone,
          address: item.address,
          gstNumber: item.gst_number,
          vehicleDetails: item.vehicle_details,
          loyaltyPoints: item.loyalty_points,
          purchaseHistory: [] // Can be populated if needed
        }));
        setCustomers(mappedCustomers);
      }
    } catch (error: any) {
      console.error('Error fetching customers:', error);
      notify(`Failed to load customers: ${error.message}`, 'error');
    } finally {
      setLoading(false);
    }
  };

  const [newCustomer, setNewCustomer] = useState<Partial<Customer>>({
    name: '',
    phone: '',
    address: '',
    gstNumber: '',
    vehicleDetails: '',
    loyaltyPoints: 0,
    purchaseHistory: []
  });

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCustomer.name || !newCustomer.phone) {
      notify("Name and Phone are required!", "error");
      return;
    }

    try {
      const dbCustomer = {
        name: newCustomer.name!,
        phone: newCustomer.phone!,
        address: newCustomer.address || '',
        gst_number: newCustomer.gstNumber || '',
        vehicle_details: newCustomer.vehicleDetails || '',
        loyalty_points: 0
      };

      const { data, error } = await supabase
        .from('customers')
        .insert(dbCustomer)
        .select()
        .single();

      if (error) throw error;

      if (data) {
        const customer: Customer = {
          id: data.id,
          name: data.name,
          phone: data.phone,
          address: data.address,
          gstNumber: data.gst_number,
          vehicleDetails: data.vehicle_details,
          loyaltyPoints: data.loyalty_points,
          purchaseHistory: []
        };

        setCustomers(prev => [...prev, customer]);
        setIsAddingCustomer(false);
        setNewCustomer({ name: '', phone: '', address: '', gstNumber: '', vehicleDetails: '', loyaltyPoints: 0, purchaseHistory: [] });
        notify(`Customer profile for "${customer.name}" saved successfully`);
      }
    } catch (error: any) {
      console.error('Error adding customer:', error);
      notify(`Error adding customer: ${error.message}`, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Customer Profiles</h1>
          <p className="text-slate-500">Manage your recurring customers and loyalty rewards.</p>
        </div>
        <button
          onClick={() => setIsAddingCustomer(true)}
          className="flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100"
        >
          <Plus size={20} />
          New Customer
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Recipient Name</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">Contact</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest">GST Number</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-center">Loyalty</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-400 uppercase tracking-widest text-right">Activity</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map(customer => {
                const customerInvoices = invoices.filter(inv => inv.customerId === customer.id);
                return (
                  <tr key={customer.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 font-bold border border-indigo-100">
                          {customer.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-800 uppercase text-sm">{customer.name}</p>
                          <p className="text-[10px] text-slate-400 font-bold uppercase">{customer.vehicleDetails || 'No Vehicle Info'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-600">
                        <Phone size={14} />
                        <span className="text-sm font-medium">{customer.phone}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs font-bold text-slate-700 font-mono tracking-tighter">
                        {customer.gstNumber || 'UNREGISTERED'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className="px-3 py-1 bg-amber-50 text-amber-600 rounded-full text-[10px] font-black border border-amber-100 inline-flex items-center gap-1.5 uppercase tracking-widest">
                        <Star size={10} fill="currentColor" /> {customer.loyaltyPoints} PTS
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-indigo-600 font-black text-[10px] hover:underline uppercase tracking-widest">
                        Invoices: {customerInvoices.length}
                      </button>
                    </td>
                  </tr>
                );
              })}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-20 text-center">
                    <Users size={48} className="mx-auto text-slate-200 mb-4" />
                    <p className="text-slate-400 font-medium">No customers registered yet.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Customer Modal */}
      {isAddingCustomer && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center">
              <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
                <UserPlus size={22} className="text-indigo-600" />
                New Recipient Profile
              </h2>
              <button onClick={() => setIsAddingCustomer(false)} className="p-2 hover:bg-slate-100 rounded-full transition-colors"><X size={20} /></button>
            </div>
            <form onSubmit={handleAddCustomer} className="p-6 space-y-4">
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Name*</label>
                <input
                  required
                  type="text"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 outline-none text-sm font-bold"
                  placeholder="Enter customer or business name"
                  value={newCustomer.name}
                  onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone Number*</label>
                  <input
                    required
                    type="tel"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 outline-none text-sm font-bold"
                    placeholder="998877..."
                    value={newCustomer.phone}
                    onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">GST Number</label>
                  <input
                    type="text"
                    className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 outline-none text-sm font-bold"
                    placeholder="e.g. 33AAAC..."
                    value={newCustomer.gstNumber}
                    onChange={(e) => setNewCustomer({ ...newCustomer, gstNumber: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Full Address</label>
                <textarea
                  rows={3}
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 outline-none text-sm font-bold resize-none"
                  placeholder="Street, City, Pincode"
                  value={newCustomer.address}
                  onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vehicle / Model Details</label>
                <input
                  type="text"
                  className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500/10 outline-none text-sm font-bold"
                  placeholder="e.g. Honda City (TN23...)"
                  value={newCustomer.vehicleDetails}
                  onChange={(e) => setNewCustomer({ ...newCustomer, vehicleDetails: e.target.value })}
                />
              </div>
              <div className="flex justify-end gap-3 pt-6">
                <button
                  type="button"
                  onClick={() => setIsAddingCustomer(false)}
                  className="px-6 py-2.5 text-slate-500 font-black uppercase text-xs tracking-widest hover:bg-slate-100 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-8 py-2.5 bg-indigo-600 text-white font-black uppercase text-xs tracking-widest rounded-xl shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all"
                >
                  Save Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

// Helper for icon consistency
const UserPlus = ({ size, className }: { size: number, className?: string }) => (
  <Plus size={size} className={className} />
);

export default Customers;
