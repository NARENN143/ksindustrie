
import React, { useState, useMemo } from 'react';
import {
  Search,
  Printer,
  X,
  Eye,
  Calendar,
  ArrowLeft,
  FileText
} from 'lucide-react';
import { Invoice, AppNotification } from '../types';
import { COMPANY_PROFILE } from '../constants';

interface InvoicesProps {
  invoices: Invoice[];
  notify: (msg: string, type?: AppNotification['type']) => void;
}

const Invoices: React.FC<InvoicesProps> = ({ invoices, notify }) => {
  const [search, setSearch] = useState('');
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv =>
      inv.invoiceNumber.toLowerCase().includes(search.toLowerCase()) ||
      inv.customerName.toLowerCase().includes(search.toLowerCase())
    );
  }, [invoices, search]);

  const handlePrint = () => {
    window.print();
    notify("Sent to printer", "info");
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Billing History</h1>
          <p className="text-slate-500">Track, view and reprint your past tax invoices.</p>
        </div>
      </div>

      <div className="bg-white p-4 rounded-2xl shadow-sm border border-slate-200 flex flex-col md:flex-row gap-4 no-print">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={20} />
          <input
            type="text"
            placeholder="Search by Invoice # or Customer Name..."
            className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Invoice Info</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Recipient</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Payment</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Total Amount</th>
                <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-800 tracking-tight">#{inv.invoiceNumber}</span>
                      <span className="text-[10px] text-slate-400 font-black uppercase flex items-center gap-1">
                        <Calendar size={10} /> {inv.invoiceDate}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col">
                      <span className="font-semibold text-slate-700 uppercase text-xs">{inv.customerName}</span>
                      <span className="text-[10px] text-slate-400 font-bold uppercase">{inv.customerGst || 'Unregistered'}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase ${inv.paymentMode === 'CASH' ? 'bg-emerald-50 text-emerald-600' :
                      inv.paymentMode === 'UPI' ? 'bg-blue-50 text-blue-600' : 'bg-indigo-50 text-indigo-600'
                      }`}>
                      {inv.paymentMode}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <span className="font-black text-slate-800">₹{inv.grandTotal.toFixed(2)}</span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => setSelectedInvoice(inv)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-600 rounded-lg text-xs font-bold hover:bg-indigo-100 transition-colors"
                    >
                      <Eye size={14} /> View & Print
                    </button>
                  </td>
                </tr>
              ))}
              {filteredInvoices.length === 0 && (
                <tr>
                  <td colSpan={5} className="py-20 text-center text-slate-400 font-medium italic">
                    {search ? "No matches found for your search." : "No invoices generated yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Invoice Reprint Modal */}
      {selectedInvoice && (
        <div className="fixed inset-0 bg-slate-900/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[900px] animate-in zoom-in duration-300 relative flex flex-col my-8">
            <div className="p-4 border-b border-slate-100 flex justify-between items-center sticky top-0 bg-white rounded-t-3xl z-10 no-print">
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
                >
                  <ArrowLeft size={20} />
                </button>
                <h2 className="font-black text-slate-800 uppercase tracking-widest text-sm">Invoice Details</h2>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handlePrint}
                  className="flex items-center gap-2 px-6 py-2 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
                >
                  <Printer size={18} /> Print Now
                </button>
                <button
                  onClick={() => setSelectedInvoice(null)}
                  className="p-2 hover:bg-rose-50 text-rose-500 rounded-full transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="p-8 overflow-y-auto">
              {/* REPLICA OF BILLING INVOICE */}
              <div id="printable-invoice" className="bg-white border-[1px] border-black mx-auto p-6 w-full text-black invoice-font text-[12px] leading-tight shadow-none box-border overflow-visible">
                <div className="text-right text-[9px] font-bold uppercase mb-1">DUPLICATE COPY</div>

                <div className="border border-black box-border">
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

                  <div className="grid grid-cols-2 border-b border-black">
                    <div className="border-r border-black">
                      <div className="flex border-b border-black">
                        <div className="w-[140px] p-1.5 border-r border-black font-bold">Vendor Code :</div>
                        <div className="p-1.5">{selectedInvoice.vendorCode}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="w-[140px] p-1.5 border-r border-black font-bold">Bill Supply No :</div>
                        <div className="p-1.5 font-bold">{selectedInvoice.billSupplyNo}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="w-[140px] p-1.5 border-r border-black font-bold">Bill Supply Date :</div>
                        <div className="p-1.5">{selectedInvoice.billSupplyDate}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="w-[140px] p-1.5 border-r border-black font-bold">Service Accounting Code:</div>
                        <div className="p-1.5">{selectedInvoice.serviceAccountingCode}</div>
                      </div>
                      <div className="flex">
                        <div className="w-[140px] p-1.5 border-r border-black font-bold">Vechile No.</div>
                        <div className="p-1.5 font-bold uppercase">{selectedInvoice.vehicleNo}</div>
                      </div>
                    </div>
                    <div>
                      <div className="flex border-b border-black">
                        <div className="w-[160px] p-1.5 border-r border-black font-bold">Purchase Order No:</div>
                        <div className="p-1.5">{selectedInvoice.purchaseOrderNo}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="w-[160px] p-1.5 border-r border-black font-bold">Purchase Order Date :</div>
                        <div className="p-1.5">{selectedInvoice.purchaseOrderDate}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="w-[160px] p-1.5 border-r border-black font-bold">Recipient GST No :</div>
                        <div className="p-1.5 font-bold">{selectedInvoice.customerGst}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="w-[160px] p-1.5 border-r border-black font-bold">Challan No/Date:</div>
                        <div className="p-1.5 font-bold">{selectedInvoice.challanNoDate}</div>
                      </div>
                      <div className="flex">
                        <div className="w-[160px] p-1.5 border-r border-black font-bold">ASN No:</div>
                        <div className="p-1.5">{selectedInvoice.asnNo}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-2 border-b border-black min-h-[110px]">
                    <div className="font-bold underline text-[10px] mb-1 uppercase tracking-tighter">TO</div>
                    <div className="pl-2">
                      <p className="font-bold text-[14px] uppercase">{selectedInvoice.customerName}</p>
                      <p className="whitespace-pre-line text-[11px] leading-relaxed max-w-[400px]">{selectedInvoice.customerAddress}</p>
                      <p className="font-bold mt-2 text-[12px]">{selectedInvoice.customerGst}</p>
                    </div>
                  </div>

                  <table className="w-full border-collapse border-b border-black">
                    <thead>
                      <tr className="border-b border-black text-[10px] font-bold text-center bg-gray-50 uppercase">
                        <th className="border-r border-black p-2 w-12">S.No</th>
                        <th className="border-r border-black p-2 w-28">Part No</th>
                        <th className="border-r border-black p-2">Description</th>
                        <th className="border-r border-black p-2 w-16">UOM</th>
                        <th className="border-r border-black p-2 w-20">QTY.</th>
                        <th className="border-r border-black p-2 w-24">Rate.</th>
                        <th className="p-2 w-28">TOTAL</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selectedInvoice.items.map((item, i) => (
                        <tr key={i} className="text-center text-[11px]">
                          <td className="border-r border-black p-2.5">{i + 1}</td>
                          <td className="border-r border-black p-2.5 font-bold">{item.partNo}</td>
                          <td className="border-r border-black p-2.5 text-left uppercase font-bold">{item.description}</td>
                          <td className="border-r border-black p-2.5">{item.uom}</td>
                          <td className="border-r border-black p-2.5">{item.quantity}</td>
                          <td className="border-r border-black p-2.5 text-right">{item.unitRate.toFixed(2)}</td>
                          <td className="p-2.5 text-right font-black">{item.total.toFixed(2)}</td>
                        </tr>
                      ))}
                      {[...Array(Math.max(0, 10 - selectedInvoice.items.length))].map((_, i) => (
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

                  <div className="flex justify-end border-t border-black">
                    <div className="w-[380px]">
                      <div className="flex border-b border-black">
                        <div className="flex-1 p-2 text-right font-bold uppercase">Total Value</div>
                        <div className="w-28 p-2 text-right font-bold border-l border-black bg-gray-50">{selectedInvoice.subTotal.toFixed(2)}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="flex-1 p-2 text-right font-bold uppercase">SGST (9%)</div>
                        <div className="w-28 p-2 text-right font-bold border-l border-black">{selectedInvoice.sgstAmount.toFixed(2)}</div>
                      </div>
                      <div className="flex border-b border-black">
                        <div className="flex-1 p-2 text-right font-bold uppercase">CGST (9%)</div>
                        <div className="w-28 p-2 text-right font-bold border-l border-black">{selectedInvoice.cgstAmount.toFixed(2)}</div>
                      </div>
                      <div className="flex">
                        <div className="flex-1 p-2 text-right font-black text-[15px] uppercase">Grand Total</div>
                        <div className="w-28 p-2 text-right font-black text-[15px] border-l border-black bg-gray-100">{selectedInvoice.grandTotal.toFixed(2)}</div>
                      </div>
                    </div>
                  </div>

                  <div className="p-3 border-t border-black text-[10px] space-y-1.5 italic">
                    <p><span className="font-bold uppercase not-italic">SGST 9% Rs. In Words :</span> <span className="capitalize">{selectedInvoice.sgstInWords} /-</span></p>
                    <p><span className="font-bold uppercase not-italic">CGST 9% Rs. In Words :</span> <span className="capitalize">{selectedInvoice.cgstInWords} /-</span></p>
                    <p><span className="font-bold uppercase not-italic">Gross Invoice Value in words:</span> <span className="capitalize font-black text-[12px] underline">{selectedInvoice.amountInWords} /-</span></p>
                  </div>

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
                      <div className="font-bold underline text-[11px] mb-4 uppercase tracking-tighter">Digital Signature</div>
                      <div className="w-full mt-auto space-y-4">
                        <div className="text-[10px] font-bold border-t border-black pt-1 w-full uppercase">For {COMPANY_PROFILE.name}</div>
                        <div className="space-y-1 text-left w-full pl-4">
                          <p className="text-[9px]">Name : __________________</p>
                          <p className="text-[9px]">Designation : _______________________</p>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="p-1.5 border-t border-black text-[9px] italic font-bold text-center bg-gray-50 uppercase tracking-tighter">
                    This is a computer generated invoice and requires no physical signature
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Invoices;
