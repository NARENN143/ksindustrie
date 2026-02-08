import { createClient } from '@supabase/supabase-js'

// --- CONFIGURATION ---
// We read from .env.local usually, but for a standalone script we might need to rely on the user having set them 
// or hardcode them temporarily if the file reading is complex (Vite handles .env).
// I will verify if I can read .env.local using 'dotenv' if available, otherwise I'll ask user to ensure variables are set or copy them.
// Since 'dotenv' might not be installed, I will try to read the file manually or use the known values from previous context.
// Re-using the known values for this user session:
const SUPABASE_URL = 'https://qjgtrckslgdlpdsnsxvs.supabase.co'
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFqZ3RyY2tzbGdkbHBkc25zeHZzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzA1NTIzODksImV4cCI6MjA4NjEyODM4OX0.umMy-n6fWDgGcw_3zxOBW4mzjyYPAsQ1nMJ2dGpRnsY'

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// --- MOCK DATA (mirrored from constants.tsx) ---
const MOCK_SUPPLIERS = [
    { id: 's1', name: 'Global Engine Spares', contact: '9876543210', email: 'sales@globalspares.com', gst_number: '29ABCDE1234F1Z5', pending_payment: 45000 },
    { id: 's2', name: 'Elite Brake Systems', contact: '8765432109', email: 'support@elitebrakes.com', gst_number: '29FGHIJ5678K2Z6', pending_payment: 12000 },
];

const MOCK_CUSTOMERS = [
    {
        id: 'c1',
        name: 'Rahul Sharma',
        phone: '9988776655',
        address: 'Plot No K-2, Mambakkam, Sriperumbudur – 602105',
        gst_number: '33AAACA4651L1ZT',
        vehicle_details: 'Honda City White (KA01-MA-1234)',
        loyalty_points: 120
    },
    {
        id: 'c2',
        name: 'Priya Singh',
        phone: '8877665544',
        address: 'Flat 402, Green Meadows, Chennai – 600001',
        vehicle_details: 'Tata Nexon Blue (KA02-NB-5678)',
        loyalty_points: 45
    },
];

const MOCK_PARTS = [
    {
        name: 'Front Brake Pad Set', part_no: 'BP-1002-HN', brand: 'Honda', model: 'City 2022',
        category: 'Brake', quantity: 5, purchase_price: 1200, selling_price: 1800, gst_percent: 18,
        _supplierId: 's2', low_stock_threshold: 10, uom: 'Set' // _supplierId matches MOCK_SUPPLIERS id
    },
    {
        name: 'Engine Oil Filter', part_no: 'OF-552-TT', brand: 'Tata', model: 'Nexon',
        category: 'Engine', quantity: 45, purchase_price: 350, selling_price: 650, gst_percent: 12,
        _supplierId: 's1', low_stock_threshold: 15, uom: 'Nos'
    },
    {
        name: 'LED Headlight Bulb', part_no: 'HL-771-YM', brand: 'Yamaha', model: 'MT-15',
        category: 'Electrical', quantity: 2, purchase_price: 800, selling_price: 1500, gst_percent: 18,
        _supplierId: 's1', low_stock_threshold: 5, uom: 'Nos'
    },
    {
        name: 'Clutch Assembly', part_no: 'CA-220-HN', brand: 'Honda', model: 'Civic',
        category: 'Engine', quantity: 0, purchase_price: 4500, selling_price: 7200, gst_percent: 28,
        _supplierId: 's1', low_stock_threshold: 3, uom: 'Set'
    },
];

async function seed() {
    console.log('🌱 Starting database seed...')

    // 1. Insert Suppliers
    console.log('Inserting Suppliers...')
    const supplierMap = new Map(); // Old ID -> New UUID

    for (const s of MOCK_SUPPLIERS) {
        const { id: oldId, ...data } = s;
        // Check if exists to avoid duplicates (based on name or global check)
        // For simplicity in this script, we just insert. If unique constraints fail, we log it.
        const { data: inserted, error } = await supabase.from('suppliers').insert(data).select().single();

        if (error) {
            console.error(`❌ Error inserting supplier ${s.name}:`, error.message);
            // Try to fetch existing to continue mapping
            const { data: existing } = await supabase.from('suppliers').select('id').eq('name', s.name).single();
            if (existing) supplierMap.set(oldId, existing.id);
        } else if (inserted) {
            console.log(`✅ Added Supplier: ${s.name}`);
            supplierMap.set(oldId, inserted.id);
        }
    }

    // 2. Insert Customers
    console.log('Inserting Customers...')
    for (const c of MOCK_CUSTOMERS) {
        const { id: oldId, ...data } = c;
        const { error } = await supabase.from('customers').insert(data);
        if (error) console.error(`❌ Error inserting customer ${c.name}:`, error.message);
        else console.log(`✅ Added Customer: ${c.name}`);
    }

    // 3. Insert Parts
    console.log('Inserting Parts...')
    for (const p of MOCK_PARTS) {
        const { _supplierId, ...data } = p;

        // Resolve Supplier UUID
        const validSupplierId = supplierMap.get(_supplierId);
        if (!validSupplierId) {
            console.warn(`⚠️ Skipping part ${p.name}: Supplier ID mapping not found for ${_supplierId}`);
            continue;
        }

        const partData = { ...data, supplier_id: validSupplierId };

        const { error } = await supabase.from('parts').insert(partData);
        if (error) console.error(`❌ Error inserting part ${p.name}:`, error.message);
        else console.log(`✅ Added Part: ${p.name}`);
    }

    console.log('✨ Seed completed!');
}

seed().catch(console.error);
