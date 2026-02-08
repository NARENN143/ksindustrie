
import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  ShoppingCart,
  Trash2,
  Plus,
  Minus,
  UserPlus,
  CreditCard,
  CheckCircle,
  Printer,
  X,
  Calendar,
  Truck,
  FileText,
  ClipboardList,
  Users,
  Zap,
  ChevronDown,
  ChevronUp,
  User
} from 'lucide-react';
import { Part, Customer, Invoice, InvoiceItem, AppNotification } from '../types';
import { COMPANY_PROFILE } from '../constants';
import { supabase } from '../supabaseClient';

interface BillingProps {
  parts: Part[];
  setParts: React.Dispatch<React.SetStateAction<Part[]>>;
  customers: Customer[];
  setInvoices: React.Dispatch<React.SetStateAction<Invoice[]>>;
  invoices: Invoice[];
  notify: (msg: string, type?: AppNotification['type']) => void;
}

function numberToWords(num: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];
  const teens = ["Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];

  const convert_thousands = (n: number): string => {
    if (n >= 1000) return convert_thousands(Math.floor(n / 1000)) + " Thousand " + convert_hundreds(n % 1000);
    else return convert_hundreds(n);
  };

  const convert_hundreds = (n: number): string => {
    if (n > 99) return ones[Math.floor(n / 100)] + " Hundred " + convert_tens(n % 100);
    else return convert_tens(n);
  };

  const convert_tens = (n: number): string => {
    if (n < 10) return ones[n];
    else if (n >= 10 && n < 20) return teens[n - 10];
    else return tens[Math.floor(n / 10)] + " " + ones[n % 10];
  };

  if (num === 0) return "Zero";
  const fixedNum = parseFloat(num.toFixed(2));
  const rupees = Math.floor(fixedNum);
  const paise = Math.round((fixedNum - rupees) * 100);

  let result = convert_thousands(rupees) + " ruppes";
  if (paise > 0) result += " and " + convert_tens(paise) + " paise";
  return result + " only";
}

const Billing: React.FC<BillingProps> = ({ parts, setParts, customers, setInvoices, invoices, notify }) => {
  const [cart, setCart] = useState<InvoiceItem[]>([]);
  const [search, setSearch] = useState('');
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>('');
  const [oneTimeCustomerName, setOneTimeCustomerName] = useState<string>('');
  const [isOneTimeMode, setIsOneTimeMode] = useState(false);
  const [paymentMode, setPaymentMode] = useState<'CASH' | 'UPI' | 'CARD'>('CASH');
  const [isSuccess, setIsSuccess] = useState(false);
  const [lastInvoice, setLastInvoice] = useState<Invoice | null>(null);
  const [isFastMode, setIsFastMode] = useState(false);
  const [isMetaExpanded, setIsMetaExpanded] = useState(true);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const [meta, setMeta] = useState({
    vendorCode: '8550185',
    purchaseOrderNo: '6020004700',
    purchaseOrderDate: '24.07.2023',
    billSupplyNo: `${invoices.length + 668}/2025-26`,
    billSupplyDate: new Date().toLocaleDateString('en-GB').replace(/\//g, '.'),
    serviceAccountingCode: '998876',
    vehicleNo: 'TN23AP5569',
    challanNoDate: `91508850 / ${new Date().toLocaleDateString('en-GB')}`,
    asnNo: '1359358370'
  });

  // Handle Fast Mode toggle side-effects
  useEffect(() => {
    if (isFastMode) {
      // Auto-select "Walk-in" or first customer if exists
      const walkIn = customers.find(c => c.name.toLowerCase().includes('walk-in')) || customers[0];
      if (walkIn) {
        setSelectedCustomerId(walkIn.id);
        setIsOneTimeMode(false);
      }
      setIsMetaExpanded(false);
      notify("Fast Mode Enabled: Simplified Billing Active", "info");
      searchInputRef.current?.focus();
    } else {
      setIsMetaExpanded(true);
    }
  }, [isFastMode, customers]);

  const selectedCustomer = useMemo(() => customers.find(c => c.id === selectedCustomerId), [selectedCustomerId, customers]);

  const filteredParts = useMemo(() => {
    if (!search) return [];
    return parts.filter(p =>
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.partNo.toLowerCase().includes(search.toLowerCase())
    ).slice(0, 5);
  }, [parts, search]);

  const addToCart = (part: Part) => {
    if (part.quantity <= 0) {
      notify(`Out of stock: ${part.name}`, "error");
      return;
    }

    const existing = cart.find(item => item.partId === part.id);
    if (existing) {
      if (existing.quantity >= part.quantity) {
        notify("Insufficient stock for more!", "warning");
        return;
      }
      setCart(cart.map(item =>
        item.partId === part.id ? { ...item, quantity: item.quantity + 1, total: (item.quantity + 1) * item.unitRate } : item
      ));
    } else {
      setCart([...cart, {
        partId: part.id,
        partNo: part.partNo,
        description: part.name,
        uom: part.uom,
        quantity: 1,
        unitRate: part.sellingPrice,
        total: part.sellingPrice
      }]);
    }
    setSearch('');
    // Re-focus search for next item in fast mode
    if (isFastMode) {
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  };

  const handleCartItemChange = (partId: string, updates: Partial<InvoiceItem>) => {
    setCart(prev => prev.map(item => {
      if (item.partId === partId) {
        const updatedItem = { ...item, ...updates };
        // Ensure quantity doesn't exceed stock if we have the reference part
        const referencePart = parts.find(p => p.id === partId);
        if (referencePart && updates.quantity !== undefined) {
          if (updates.quantity > referencePart.quantity) {
            notify(`Limited stock: Only ${referencePart.quantity} units available`, "warning");
            updatedItem.quantity = referencePart.quantity;
          }
        }

        // Final recalculation of item total
        updatedItem.total = updatedItem.quantity * updatedItem.unitRate;
        return updatedItem;
      }
      return item;
    }));
  };

  const removeFromCart = (partId: string) => {
    setCart(cart.filter(item => item.partId !== partId));
  };

  const totals = useMemo(() => {
    const subTotal = cart.reduce((acc, item) => acc + item.total, 0);
    const cgstAmount = subTotal * 0.09;
    const sgstAmount = subTotal * 0.09;
    const grandTotal = subTotal + cgstAmount + sgstAmount;
    return { subTotal, cgstAmount, sgstAmount, grandTotal };
  }, [cart]);

  const handleCheckout = async () => {
    const customerName = isOneTimeMode ? oneTimeCustomerName : (selectedCustomer?.name || '');

    if (cart.length === 0) {
      notify("Cart is empty", "warning");
      return;
    }

    if (!customerName) {
      notify("Customer name is required!", "warning");
      return;
    }

    const newInvoice: Invoice = {
      id: `inv-${Date.now()}`,
      invoiceNumber: `INV-${invoices.length + 1001}`,
      invoiceDate: new Date().toLocaleDateString('en-GB'),
      ...meta,
      customerId: isOneTimeMode ? 'one-time' : selectedCustomerId,
      customerName: customerName,
      customerAddress: isOneTimeMode ? 'Direct Sale / No Address Provided' : (selectedCustomer?.address || ''),
      customerGst: isOneTimeMode ? 'UNREGISTERED' : (selectedCustomer?.gstNumber || ''),
      items: cart,
      subTotal: totals.subTotal,
      cgstPercent: 9,
      cgstAmount: totals.cgstAmount,
      sgstPercent: 9,
      sgstAmount: totals.sgstAmount,
      grandTotal: totals.grandTotal,
      amountInWords: numberToWords(totals.grandTotal),
      cgstInWords: numberToWords(totals.cgstAmount),
      sgstInWords: numberToWords(totals.sgstAmount),
      paymentMode
    };

    // Helper to convert DD.MM.YYYY or DD/MM/YYYY to YYYY-MM-DD for Database
    const formatDateForDB = (dateStr: string) => {
      if (!dateStr) return null;
      // Handle "24.07.2023" or "24/07/2023"
      const parts = dateStr.replace(/\./g, '/').split('/');
      if (parts.length === 3) {
        const [day, month, year] = parts;
        return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
      }
      return null;
    };

    // Prepare data for Supabase
    const invoiceData = {
      invoice_number: newInvoice.invoiceNumber,
      invoice_date: new Date().toISOString(), // Use proper ISO format for timestamptz
      customer_id: newInvoice.customerId === 'one-time' ? null : newInvoice.customerId,
      customer_name: newInvoice.customerName,
      customer_address: newInvoice.customerAddress,
      customer_gst: newInvoice.customerGst,
      sub_total: newInvoice.subTotal,
      cgst_percent: newInvoice.cgstPercent,
      cgst_amount: newInvoice.cgstAmount,
      sgst_percent: newInvoice.sgstPercent,
      sgst_amount: newInvoice.sgstAmount,
      grand_total: newInvoice.grandTotal,
      amount_in_words: newInvoice.amountInWords,
      cgst_in_words: newInvoice.cgstInWords,
      sgst_in_words: newInvoice.sgstInWords,
      payment_mode: newInvoice.paymentMode,
      // Metadata
      vendor_code: meta.vendorCode,
      purchase_order_no: meta.purchaseOrderNo,
      purchase_order_date: formatDateForDB(meta.purchaseOrderDate),
      bill_supply_no: meta.billSupplyNo,
      bill_supply_date: formatDateForDB(meta.billSupplyDate),
      service_accounting_code: meta.serviceAccountingCode,
      vehicle_no: meta.vehicleNo,
      challan_no_date: meta.challanNoDate,
      asn_no: meta.asnNo
    };

    try {
      // 1. Insert Invoice
      const { data: insertedInvoice, error: invError } = await supabase
        .from('invoices')
        .insert(invoiceData)
        .select()
        .single();

      if (invError) throw invError;

      // 2. Insert Invoice Items
      const invoiceItems = cart.map(item => ({
        invoice_id: insertedInvoice.id,
        part_id: item.partId,
        part_no: item.partNo,
        description: item.description,
        uom: item.uom,
        quantity: item.quantity,
        unit_rate: item.unitRate,
        total: item.total
      }));

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(invoiceItems);

      if (itemsError) throw itemsError;

      // 3. Update Part Stock (Optional/Recommended)
      for (const item of cart) {
        // Fallback manual update
        const part = parts.find(p => p.id === item.partId);
        if (part) {
          await supabase
            .from('parts')
            .update({ quantity: part.quantity - item.quantity })
            .eq('id', item.partId);
        }
      }

      // Update Local State with ID from DB
      const finalizedInvoice = { ...newInvoice, id: insertedInvoice.id };

      setParts(prev => prev.map(p => {
        const cartItem = cart.find(ci => ci.partId === p.id);
        return cartItem ? { ...p, quantity: p.quantity - cartItem.quantity } : p;
      }));

      setInvoices(prev => [finalizedInvoice, ...prev]);
      setLastInvoice(finalizedInvoice);
      setIsSuccess(true);
      setCart([]);
      notify(`Invoice ${newInvoice.invoiceNumber} billed successfully!`);

      // Auto-trigger print if in fast mode
      if (isFastMode) {
        setTimeout(() => window.print(), 500);
      }
    } catch (error: any) {
      console.error('Billing Error:', error);
      notify(`Billing failed: ${error.message}`, 'error');
    }
  };

  if (isSuccess && lastInvoice) {
    return (
      <div className="animate-in zoom-in duration-300 space-y-8 pb-20">
        <div className="flex items-center justify-between bg-white p-6 rounded-2xl shadow-sm border border-slate-200 no-print">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
              <CheckCircle size={28} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-800">Tax Invoice Generated</h2>
              <p className="text-slate-500">The invoice is ready for professional printing.</p>
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => window.print()} className="flex items-center gap-2 px-6 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-100">
              <Printer size={20} /> Print Document
            </button>
            <button onClick={() => setIsSuccess(false)} className="px-6 py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold hover:bg-slate-200 transition-all">
              New Invoice
            </button>
          </div>
        </div>

        {/* PRINT REPLICA */}
        <div id="printable-invoice" className="bg-white border-[1px] border-black mx-auto p-6 w-full max-w-[850px] text-black invoice-font text-[12px] leading-tight shadow-none box-border overflow-visible">
          <div className="text-right text-[9px] font-bold uppercase mb-1">ORIGINAL FOR RECIPIENT</div>

          <div className="border border-black box-border">
            {/* Header */}
            <div className="flex border-b border-black">
              <div className="w-1/2 p-1.5 border-r border-black font-bold">GST No : {COMPANY_PROFILE.gstNo}</div>
              <div className="w-1/2 p-1.5 text-right font-bold">Cell No : {COMPANY_PROFILE.phone}</div>
            </div>

            <div className="text-center p-3 border-b border-black">
              <h1 className="text-3xl font-black tracking-tighter mb-1 uppercase">{COMPANY_PROFILE.name}</h1>
              <p className="uppercase text-[10px] italic font-bold">{COMPANY_PROFILE.address}</p>
            </div>

            <div className="text-center font-bold text-sm bg-gray-50 border-b border-black py-1.5 uppercase tracking-widest">
              Tax Invoice
            </div>

            {/* Metadata Grid */}
            <div className="grid grid-cols-2 border-b border-black">
              <div className="border-r border-black">
                <div className="flex border-b border-black">
                  <div className="w-[140px] p-1.5 border-r border-black font-bold">Vendor Code :</div>
                  <div className="p-1.5">{lastInvoice.vendorCode}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-[140px] p-1.5 border-r border-black font-bold">Bill Supply No :</div>
                  <div className="p-1.5 font-bold">{lastInvoice.billSupplyNo}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-[140px] p-1.5 border-r border-black font-bold">Bill Supply Date :</div>
                  <div className="p-1.5">{lastInvoice.billSupplyDate}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-[140px] p-1.5 border-r border-black font-bold">Service Accounting Code:</div>
                  <div className="p-1.5">{lastInvoice.serviceAccountingCode}</div>
                </div>
                <div className="flex">
                  <div className="w-[140px] p-1.5 border-r border-black font-bold">Vechile No.</div>
                  <div className="p-1.5 font-bold uppercase">{lastInvoice.vehicleNo}</div>
                </div>
              </div>
              <div>
                <div className="flex border-b border-black">
                  <div className="w-[160px] p-1.5 border-r border-black font-bold">Purchase Order No:</div>
                  <div className="p-1.5">{lastInvoice.purchaseOrderNo}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-[160px] p-1.5 border-r border-black font-bold">Purchase Order Date :</div>
                  <div className="p-1.5">{lastInvoice.purchaseOrderDate}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-[160px] p-1.5 border-r border-black font-bold">Recipient GST No :</div>
                  <div className="p-1.5 font-bold">{lastInvoice.customerGst}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="w-[160px] p-1.5 border-r border-black font-bold">Challan No/Date:</div>
                  <div className="p-1.5 font-bold">{lastInvoice.challanNoDate}</div>
                </div>
                <div className="flex">
                  <div className="w-[160px] p-1.5 border-r border-black font-bold">ASN No:</div>
                  <div className="p-1.5">{lastInvoice.asnNo}</div>
                </div>
              </div>
            </div>

            {/* Recipient Section */}
            <div className="p-2 border-b border-black min-h-[110px]">
              <div className="font-bold underline text-[10px] mb-1">TO</div>
              <div className="pl-2">
                <p className="font-bold text-[14px] uppercase">{lastInvoice.customerName}</p>
                <p className="whitespace-pre-line text-[11px] leading-relaxed max-w-[400px]">{lastInvoice.customerAddress}</p>
                <p className="font-bold mt-2 text-[12px]">{lastInvoice.customerGst}</p>
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full border-collapse border-b border-black">
              <thead>
                <tr className="border-b border-black text-[10px] font-bold text-center bg-gray-50 uppercase">
                  <th className="border-r border-black p-2 w-12">S.No</th>
                  <th className="border-r border-black p-2 w-28">Part No</th>
                  <th className="border-r border-black p-2">Description of Service</th>
                  <th className="border-r border-black p-2 w-16">UOM</th>
                  <th className="border-r border-black p-2 w-20">UNIT QTY.</th>
                  <th className="border-r border-black p-2 w-24">UNIT Rate.</th>
                  <th className="p-2 w-28">TOTAL</th>
                </tr>
              </thead>
              <tbody>
                {lastInvoice.items.map((item, i) => (
                  <tr key={i} className="text-center text-[11px] border-b border-gray-100 last:border-0">
                    <td className="border-r border-black p-2.5">{i + 1}</td>
                    <td className="border-r border-black p-2.5 font-bold">{item.partNo}</td>
                    <td className="border-r border-black p-2.5 text-left uppercase font-bold">{item.description}</td>
                    <td className="border-r border-black p-2.5">{item.uom}</td>
                    <td className="border-r border-black p-2.5">{item.quantity}</td>
                    <td className="border-r border-black p-2.5 text-right">{item.unitRate.toFixed(2)}</td>
                    <td className="p-2.5 text-right font-black">{item.total.toFixed(2)}</td>
                  </tr>
                ))}
                {[...Array(Math.max(0, 10 - lastInvoice.items.length))].map((_, i) => (
                  <tr key={`empty-${i}`} className="h-8">
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td className="border-r border-black"></td>
                    <td></td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Totals Section */}
            <div className="flex justify-end border-t border-black">
              <div className="w-[380px]">
                <div className="flex border-b border-black">
                  <div className="flex-1 p-2 text-right font-bold">Total</div>
                  <div className="w-28 p-2 text-right font-bold border-l border-black bg-gray-50">{lastInvoice.subTotal.toFixed(2)}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="flex-1 p-2 text-right font-bold uppercase">SGST (9%)</div>
                  <div className="w-28 p-2 text-right font-bold border-l border-black">{lastInvoice.sgstAmount.toFixed(2)}</div>
                </div>
                <div className="flex border-b border-black">
                  <div className="flex-1 p-2 text-right font-bold uppercase">CGST (9%)</div>
                  <div className="w-28 p-2 text-right font-bold border-l border-black">{lastInvoice.cgstAmount.toFixed(2)}</div>
                </div>
                <div className="flex">
                  <div className="flex-1 p-2 text-right font-black text-[15px] uppercase">Grand Total</div>
                  <div className="w-28 p-2 text-right font-black text-[15px] border-l border-black bg-gray-100">{lastInvoice.grandTotal.toFixed(2)}</div>
                </div>
              </div>
            </div>

            {/* Amount In Words Section */}
            <div className="p-3 border-t border-black text-[10px] space-y-1.5 italic">
              <p><span className="font-bold uppercase not-italic">SGST 9% Rs. In Words :</span> <span className="capitalize">{lastInvoice.sgstInWords} /-</span></p>
              <p><span className="font-bold uppercase not-italic">CGST 9% Rs. In Words :</span> <span className="capitalize">{lastInvoice.cgstInWords} /-</span></p>
              <p><span className="font-bold uppercase not-italic">Gross Invoice Value in words:</span> <span className="capitalize font-black text-[12px] underline">{lastInvoice.amountInWords} /-</span></p>
            </div>

            {/* Footer */}
            <div className="grid grid-cols-2 border-t border-black min-h-[160px]">
              <div className="p-3 border-r border-black">
                <div className="font-bold underline text-[10px] mb-2 uppercase">Declaration / Terms and Conditions</div>
                <p className="text-[9px] leading-relaxed text-gray-700 italic">
                  1. Goods once sold will not be taken back.<br />
                  2. All disputes are subject to Sriperumbudur Jurisdiction.<br />
                  3. Interest at 18% will be charged if payment is not made within 30 days.
                </p>
              </div>
              <div className="p-3 flex flex-col justify-between items-center text-center">
                <div className="font-bold underline text-[11px] mb-4">Signature or Digital Signature</div>
                <div className="w-full mt-auto space-y-4">
                  <div className="text-[10px] font-bold border-t border-black pt-1 w-full uppercase">For {COMPANY_PROFILE.name}</div>
                  <div className="space-y-1 text-left w-full pl-4">
                    <p className="text-[9px]">Name of Signatory : __________________</p>
                    <p className="text-[9px]">Designation : _______________________</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-1.5 border-t border-black text-[9px] italic font-bold text-center bg-gray-50">
              Certified that particulars given above are true and correct
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 pb-20 no-print">
      <div className="lg:col-span-2 space-y-6">
        {/* Shopping Cart / Search */}
        <div className={`bg-white p-6 rounded-2xl shadow-sm border ${isFastMode ? 'border-indigo-400 ring-2 ring-indigo-500/10' : 'border-slate-200'} transition-all`}>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <ShoppingCart className={isFastMode ? 'text-indigo-500' : 'text-slate-400'} size={24} />
              {isFastMode ? 'High-Speed Billing' : 'Invoice Generator'}
            </h2>
            <div className="flex items-center gap-3">
              <label className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Fast Mode</label>
              <button
                onClick={() => setIsFastMode(!isFastMode)}
                className={`w-12 h-6 rounded-full p-1 transition-colors ${isFastMode ? 'bg-indigo-600' : 'bg-slate-200'}`}
              >
                <div className={`w-4 h-4 bg-white rounded-full transition-transform ${isFastMode ? 'translate-x-6' : 'translate-x-0'}`} />
              </button>
            </div>
          </div>

          <div className="relative mb-6">
            <Search className={`absolute left-4 top-1/2 -translate-y-1/2 ${isFastMode ? 'text-indigo-400' : 'text-slate-400'}`} size={20} />
            <input
              ref={searchInputRef}
              type="text"
              placeholder={isFastMode ? "Scan Barcode or Type Part #..." : "Search by part number or name..."}
              className={`w-full pl-12 pr-4 py-3.5 border rounded-xl focus:outline-none focus:ring-4 transition-all text-lg font-medium ${isFastMode ? 'bg-indigo-50/30 border-indigo-200 focus:ring-indigo-500/10' : 'bg-slate-50 border-slate-200 focus:ring-slate-500/5'
                }`}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {filteredParts.length > 0 && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-xl shadow-2xl border border-slate-200 overflow-hidden z-20">
                {filteredParts.map(part => (
                  <button
                    key={part.id}
                    onClick={() => addToCart(part)}
                    className="w-full flex items-center justify-between p-4 hover:bg-indigo-50 transition-colors border-b border-slate-50 text-left last:border-0"
                  >
                    <div>
                      <p className="font-bold text-slate-800 uppercase">{part.name}</p>
                      <p className="text-xs text-slate-500 font-bold">{part.partNo} • {part.brand}</p>
                    </div>
                    <div className="text-right flex items-center gap-4">
                      <div className="text-right">
                        <p className="font-bold text-indigo-600">₹{part.sellingPrice.toFixed(2)}</p>
                        <p className="text-[10px] text-slate-400 font-bold uppercase">{part.quantity} In Stock</p>
                      </div>
                      <Plus className="text-indigo-400" size={16} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-slate-100">
                <tr>
                  <th className="py-4 text-left text-xs font-bold text-slate-400 uppercase tracking-widest">Item</th>
                  <th className="py-4 text-center text-xs font-bold text-slate-400 uppercase tracking-widest w-40">Qty</th>
                  <th className="py-4 text-right text-xs font-bold text-slate-400 uppercase tracking-widest w-32">Rate (₹)</th>
                  <th className="py-4 text-right text-xs font-bold text-slate-400 uppercase tracking-widest w-32">Total</th>
                  <th className="py-4 w-12"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {cart.map((item, idx) => (
                  <tr key={idx} className="group hover:bg-slate-50 transition-colors">
                    <td className="py-4">
                      <p className="font-bold text-slate-800 uppercase text-sm">{item.description}</p>
                      <p className="text-[10px] text-slate-400 font-bold tracking-wider">{item.partNo}</p>
                    </td>
                    <td className="py-4">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => {
                            if (item.quantity > 1) {
                              handleCartItemChange(item.partId, { quantity: item.quantity - 1 });
                            }
                          }}
                          className="w-7 h-7 flex items-center justify-center bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors text-slate-500 shrink-0"
                        >
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          min="1"
                          className="w-16 px-1 py-1 bg-slate-50 border border-slate-200 rounded-lg text-center font-bold text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                          value={item.quantity}
                          onChange={(e) => handleCartItemChange(item.partId, { quantity: parseInt(e.target.value) || 0 })}
                        />
                        <button
                          onClick={() => addToCart(parts.find(p => p.id === item.partId)!)}
                          className="w-7 h-7 flex items-center justify-center bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors text-slate-500 shrink-0"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </td>
                    <td className="py-4 text-right">
                      <input
                        type="number"
                        step="0.01"
                        className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-right font-semibold text-sm focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 outline-none"
                        value={item.unitRate}
                        onChange={(e) => handleCartItemChange(item.partId, { unitRate: parseFloat(e.target.value) || 0 })}
                      />
                    </td>
                    <td className="py-4 text-right font-bold text-sm text-slate-800">
                      ₹{item.total.toFixed(2)}
                    </td>
                    <td className="py-4 text-right">
                      <button
                        onClick={() => removeFromCart(item.partId)}
                        className="p-2 text-slate-300 hover:text-rose-500 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
                {cart.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-slate-300 font-medium italic">
                      Cart is empty. Scan or search for parts to begin.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Professional Metadata Form */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden transition-all">
          <button
            onClick={() => setIsMetaExpanded(!isMetaExpanded)}
            className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors"
          >
            <h3 className="font-bold text-slate-800 flex items-center gap-2 uppercase tracking-widest text-[11px]">
              <ClipboardList size={18} className="text-indigo-600" />
              {isFastMode ? 'Simplified Sale Metadata' : 'Full Invoice Metadata'}
            </h3>
            {isMetaExpanded ? <ChevronUp size={18} className="text-slate-400" /> : <ChevronDown size={18} className="text-slate-400" />}
          </button>

          {isMetaExpanded && (
            <div className="p-6 border-t border-slate-100 animate-in slide-in-from-top duration-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vendor Code</label>
                  <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500/10 outline-none" value={meta.vendorCode} onChange={e => setMeta({ ...meta, vendorCode: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Vechile No.</label>
                  <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500/10 outline-none" value={meta.vehicleNo} onChange={e => setMeta({ ...meta, vehicleNo: e.target.value })} />
                </div>
                {!isFastMode && (
                  <>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">ASN No</label>
                      <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500/10 outline-none" value={meta.asnNo} onChange={e => setMeta({ ...meta, asnNo: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PO Number</label>
                      <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500/10 outline-none" value={meta.purchaseOrderNo} onChange={e => setMeta({ ...meta, purchaseOrderNo: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">PO Date</label>
                      <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500/10 outline-none" value={meta.purchaseOrderDate} onChange={e => setMeta({ ...meta, purchaseOrderDate: e.target.value })} />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Challan No / Date</label>
                      <input type="text" className="w-full px-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold focus:ring-2 focus:ring-indigo-500/10 outline-none" value={meta.challanNoDate} onChange={e => setMeta({ ...meta, challanNoDate: e.target.value })} />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-6">
        {/* Recipient Selection */}
        <div className={`bg-white p-6 rounded-2xl shadow-sm border transition-all ${isFastMode ? 'border-indigo-100 bg-indigo-50/10' : 'border-slate-200'}`}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Users size={20} className="text-slate-400" />
              Recipient Selection
            </h3>
            <div className="flex items-center gap-2">
              <span className={`text-[9px] font-black uppercase tracking-widest ${!isOneTimeMode ? 'text-indigo-600' : 'text-slate-400'}`}>Saved</span>
              <button
                onClick={() => {
                  setIsOneTimeMode(!isOneTimeMode);
                  if (!isOneTimeMode) setSelectedCustomerId('');
                }}
                className={`w-8 h-4 rounded-full p-0.5 transition-colors ${isOneTimeMode ? 'bg-indigo-600' : 'bg-slate-200'}`}
              >
                <div className={`w-3 h-3 bg-white rounded-full transition-transform ${isOneTimeMode ? 'translate-x-4' : 'translate-x-0'}`} />
              </button>
              <span className={`text-[9px] font-black uppercase tracking-widest ${isOneTimeMode ? 'text-indigo-600' : 'text-slate-400'}`}>Quick Name</span>
            </div>
          </div>

          {isOneTimeMode ? (
            <div className="animate-in slide-in-from-top-1 duration-200">
              <div className="relative group">
                <input
                  type="text"
                  placeholder="Type Customer Name..."
                  className="w-full pl-10 pr-4 py-3 bg-indigo-50/50 border border-indigo-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/10 transition-all font-bold text-slate-700"
                  value={oneTimeCustomerName}
                  onChange={(e) => setOneTimeCustomerName(e.target.value)}
                />
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-indigo-400 group-focus-within:text-indigo-600 transition-colors" />
              </div>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-2 ml-1 italic">
                * Quick Bill: Just type name to proceed without details.
              </p>
            </div>
          ) : (
            <div className="animate-in slide-in-from-bottom-1 duration-200">
              <select
                className={`w-full px-4 py-3 bg-slate-50 border rounded-xl mb-4 font-bold text-slate-700 focus:outline-none transition-all ${isFastMode ? 'border-indigo-200 focus:border-indigo-400' : 'border-slate-200 focus:border-slate-400'
                  }`}
                value={selectedCustomerId}
                onChange={(e) => setSelectedCustomerId(e.target.value)}
              >
                <option value="">Select Recipient (TO)</option>
                {customers.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              {selectedCustomer && (
                <div className={`p-4 rounded-xl border transition-all ${isFastMode ? 'bg-white border-indigo-100 shadow-sm' : 'bg-slate-50 border-slate-100'} text-[11px] space-y-2`}>
                  <div className="flex justify-between items-center">
                    <p className="font-black text-slate-400 uppercase tracking-widest">Selected Profile</p>
                    {selectedCustomer.name.toLowerCase().includes('walk-in') && <Zap size={12} className="text-amber-500" />}
                  </div>
                  <p className="font-bold text-slate-800 text-xs uppercase">{selectedCustomer.name}</p>
                  <p className="text-slate-500 leading-relaxed italic line-clamp-2">{selectedCustomer.address}</p>
                  <p className="font-black text-indigo-600 tracking-tighter">GSTIN: {selectedCustomer.gstNumber || 'N/A'}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Payment & Action */}
        <div className={`p-6 rounded-2xl shadow-xl text-white transition-all ${isFastMode ? 'bg-gradient-to-br from-indigo-900 via-slate-900 to-indigo-900' : 'bg-slate-900'}`}>
          <h3 className="font-bold text-lg mb-6 border-b border-white/10 pb-4 flex items-center justify-between">
            <span>Billing Summary</span>
            <div className="text-right">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest block leading-none">Net Payable</span>
            </div>
          </h3>
          <div className="space-y-4 mb-8">
            <div className="flex justify-between text-slate-400 text-[10px] font-black uppercase tracking-widest">
              <span>Subtotal</span>
              <span>₹{totals.subTotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between text-slate-400 text-[10px] font-black uppercase tracking-widest">
              <span>Tax (GST 18%)</span>
              <span>₹{(totals.sgstAmount + totals.cgstAmount).toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center pt-5 border-t border-white/10">
              <span className="text-xs font-black uppercase tracking-widest text-indigo-300">Total Payable</span>
              <span className="text-3xl font-black text-white">₹{totals.grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 mb-6">
            {(['CASH', 'UPI', 'CARD'] as const).map(mode => (
              <button
                key={mode}
                onClick={() => setPaymentMode(mode)}
                className={`py-2.5 rounded-lg text-[10px] font-black tracking-widest transition-all ${paymentMode === mode ? 'bg-indigo-600 text-white shadow-lg' : 'bg-white/5 text-slate-400 hover:bg-white/10'}`}
              >
                {mode}
              </button>
            ))}
          </div>

          <button
            disabled={cart.length === 0 || (!selectedCustomerId && !oneTimeCustomerName)}
            onClick={async () => handleCheckout()}
            className={`w-full py-4 rounded-xl font-bold flex items-center justify-center gap-3 transition-all disabled:opacity-50 shadow-xl shadow-black/20 ${isFastMode ? 'bg-indigo-500 hover:bg-indigo-400 text-white' : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
          >
            {isFastMode ? (
              <><Zap size={20} className="fill-current" /> Instant Checkout & Print</>
            ) : (
              <><FileText size={20} /> Finalize & Preview</>
            )}
          </button>

          {isFastMode && (
            <p className="text-center text-[9px] font-black text-indigo-400/60 uppercase tracking-widest mt-4">
              * Fast Mode: Auto-Printing Enabled
            </p>
          )}
        </div>
      </div>

      <style>{`
        @media print {
          body * { visibility: hidden; }
          #printable-invoice, #printable-invoice * { visibility: visible; }
          #printable-invoice { 
            position: absolute; 
            left: 0; 
            top: 0; 
            width: 100%; 
            padding: 10mm;
            margin: 0;
            box-shadow: none;
            border: none;
            box-sizing: border-box;
          }
          .no-print { display: none !important; }
        }
      `}</style>
    </div>
  );
};

export default Billing;
