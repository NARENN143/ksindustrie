
import { Part, Supplier, Customer, User, UserRole, PartCategory } from './types';

export const COMPANY_PROFILE = {
  name: 'K S INDUSTRIES',
  gstNo: '33AVBPB3434B1ZJ',
  address: '#507, Srinivasa Nagar, Mannur Road, Nemili, Sriperumbudur – 602105',
  phone: '+91-9600953623',
  email: 'ksindustries@example.com'
};

export const MOCK_USERS: User[] = [
  { id: '1', name: 'Admin User', role: UserRole.ADMIN, email: 'admin@autopartpro.com', password: 'admin123' },
  { id: '2', name: 'Store Manager', role: UserRole.MANAGER, email: 'manager@autopartpro.com', password: 'manager123' },
  { id: '3', name: 'Sales Staff', role: UserRole.STAFF, email: 'sales@autopartpro.com', password: 'staff123' },
];

export const CATEGORIES: PartCategory[] = ['Engine', 'Brake', 'Electrical', 'Body', 'Accessories'];

export const MOCK_SUPPLIERS: Supplier[] = [
  { id: 's1', name: 'Global Engine Spares', contact: '9876543210', email: 'sales@globalspares.com', gstNumber: '29ABCDE1234F1Z5', pendingPayment: 45000 },
  { id: 's2', name: 'Elite Brake Systems', contact: '8765432109', email: 'support@elitebrakes.com', gstNumber: '29FGHIJ5678K2Z6', pendingPayment: 12000 },
];

export const MOCK_PARTS: Part[] = [
  { 
    id: 'p1', name: 'Front Brake Pad Set', partNo: 'BP-1002-HN', brand: 'Honda', model: 'City 2022', 
    category: 'Brake', quantity: 5, purchasePrice: 1200, sellingPrice: 1800, gstPercent: 18, 
    supplierId: 's2', lowStockThreshold: 10, uom: 'Set'
  },
  { 
    id: 'p2', name: 'Engine Oil Filter', partNo: 'OF-552-TT', brand: 'Tata', model: 'Nexon', 
    category: 'Engine', quantity: 45, purchasePrice: 350, sellingPrice: 650, gstPercent: 12, 
    supplierId: 's1', lowStockThreshold: 15, uom: 'Nos'
  },
  { 
    id: 'p3', name: 'LED Headlight Bulb', partNo: 'HL-771-YM', brand: 'Yamaha', model: 'MT-15', 
    category: 'Electrical', quantity: 2, purchasePrice: 800, sellingPrice: 1500, gstPercent: 18, 
    supplierId: 's1', lowStockThreshold: 5, uom: 'Nos'
  },
  { 
    id: 'p4', name: 'Clutch Assembly', partNo: 'CA-220-HN', brand: 'Honda', model: 'Civic', 
    category: 'Engine', quantity: 0, purchasePrice: 4500, sellingPrice: 7200, gstPercent: 28, 
    supplierId: 's1', lowStockThreshold: 3, uom: 'Set'
  },
];

export const MOCK_CUSTOMERS: Customer[] = [
  { 
    id: 'c1', 
    name: 'Rahul Sharma', 
    phone: '9988776655', 
    address: 'Plot No K-2, Mambakkam, Sriperumbudur – 602105',
    gstNumber: '33AAACA4651L1ZT',
    vehicleDetails: 'Honda City White (KA01-MA-1234)', 
    loyaltyPoints: 120, 
    purchaseHistory: [] 
  },
  { 
    id: 'c2', 
    name: 'Priya Singh', 
    phone: '8877665544', 
    address: 'Flat 402, Green Meadows, Chennai – 600001',
    vehicleDetails: 'Tata Nexon Blue (KA02-NB-5678)', 
    loyaltyPoints: 45, 
    purchaseHistory: [] 
  },
];
