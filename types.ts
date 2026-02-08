
export enum UserRole {
  ADMIN = 'ADMIN',
  MANAGER = 'MANAGER',
  STAFF = 'STAFF'
}

export type User = {
  id: string;
  name: string;
  role: UserRole;
  email: string;
  password?: string; // Added for authentication
};

export type PartCategory = 'Engine' | 'Brake' | 'Electrical' | 'Body' | 'Accessories';

export interface Part {
  id: string;
  name: string;
  partNo: string;
  brand: string;
  model: string;
  category: PartCategory;
  quantity: number;
  purchasePrice: number;
  sellingPrice: number;
  gstPercent: number;
  supplierId: string;
  lowStockThreshold: number;
  uom: string;
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  gstNumber: string;
  pendingPayment: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  address?: string;
  gstNumber?: string;
  vehicleDetails?: string;
  loyaltyPoints: number;
  purchaseHistory: string[];
}

export interface InvoiceItem {
  partId: string;
  partNo: string;
  description: string;
  uom: string;
  quantity: number;
  unitRate: number;
  total: number;
}

export interface Invoice {
  id: string;
  invoiceNumber: string;
  invoiceDate: string;
  
  // Professional Metadata matching the image
  vendorCode?: string;
  purchaseOrderNo?: string;
  purchaseOrderDate?: string;
  billSupplyNo?: string;
  billSupplyDate?: string;
  serviceAccountingCode?: string;
  vehicleNo?: string;
  challanNoDate?: string;
  asnNo?: string;

  // Buyer Info
  customerId: string;
  customerName: string;
  customerAddress: string;
  customerGst: string;

  // Items and Totals
  items: InvoiceItem[];
  subTotal: number;
  cgstPercent: number;
  cgstAmount: number;
  sgstPercent: number;
  sgstAmount: number;
  grandTotal: number;
  amountInWords: string;
  cgstInWords: string;
  sgstInWords: string;
  paymentMode: 'CASH' | 'UPI' | 'CARD';
}

export interface StockAlert {
  id: string;
  partId: string;
  message: string;
  type: 'LOW_STOCK' | 'OUT_OF_STOCK';
}

export interface AppNotification {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error' | 'warning';
}
