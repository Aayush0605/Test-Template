import { db, DEFAULT_BUSINESS_ID } from './apnaFlowDb';
import { addDaysISO, todayISO } from '../lib/money';
import { Business, Order, Payment, Person, ReminderRecord } from '../types/apnaFlow';

export async function ensureSeedData(): Promise<void> {
  const existing = await db.businesses.get(DEFAULT_BUSINESS_ID);
  if (existing) return;

  const today = todayISO();
  const now = new Date().toISOString();

  const business: Business = {
    id: DEFAULT_BUSINESS_ID,
    name: 'Apna Flow Boutique',
    upiId: '',
    phone: '',
    theme: 'light',
    language: 'en',
    pinCode: '',
    orderStages: ['pending', 'stitching', 'ready', 'delivered'],
    expenseCategories: ['fabric', 'lining', 'tailor', 'rent', 'electricity', 'other'],
    defaultOpeningCashPaise: 500000, // ₹5,000
    updatedAt: now,
  };

  const people: Person[] = [
    {
      id: 'p-meera',
      businessId: DEFAULT_BUSINESS_ID,
      name: 'Meera Sharma',
      phone: '9811122334',
      type: 'customer',
      measurements: 'Blouse: Bust 34", Waist 28", Length 14.5", Sleeve 10" · Lehenga waist 29", Length 41"',
      notes: 'Prefers deep back with gold tassel dori.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-kavita',
      businessId: DEFAULT_BUSINESS_ID,
      name: 'Kavita Patel',
      phone: '9822233445',
      type: 'customer',
      measurements: 'Kurti: Chest 38", Waist 34", Hip 40", Length 44", Shoulder 14.5"',
      notes: 'Cotton lining always.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-anjali',
      businessId: DEFAULT_BUSINESS_ID,
      name: 'Anjali Verma',
      phone: '9833344556',
      type: 'customer',
      measurements: 'Anarkali: Chest 36", Waist 30", Length 52", Sleeve 18"',
      notes: 'Delivery call 2 hours before pickup.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-priya',
      businessId: DEFAULT_BUSINESS_ID,
      name: 'Priya Nair',
      phone: '9844455667',
      type: 'customer',
      measurements: 'Saree blouse: Bust 36", Waist 30", Boat neck 7"',
      notes: '',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-gupta-fabric',
      businessId: DEFAULT_BUSINESS_ID,
      name: 'Gupta Silk & Fabrics',
      phone: '9911002233',
      type: 'supplier',
      measurements: '',
      notes: 'Main brocade and cotton lining vendor — settles weekly.',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'p-karim',
      businessId: DEFAULT_BUSINESS_ID,
      name: 'Master Karim',
      phone: '9922003344',
      type: 'tailor',
      measurements: '',
      notes: 'Bridal blouse & zardosi finishing.',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-1',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-meera',
      item: 'Bridal Lehenga & Blouse',
      designNotes: 'Zardosi border with double can-can and padded blouse.',
      totalPaise: 1200000, // ₹12,000
      deliveryDate: addDaysISO(today, 2),
      dueDate: addDaysISO(today, -2), // Late
      status: 'stitching',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ord-2',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-kavita',
      item: 'Silk Saree Blouse (2 pcs)',
      designNotes: 'Elbow sleeve piping with concealed side zip.',
      totalPaise: 320000, // ₹3,200
      deliveryDate: today,
      dueDate: today, // Due today
      status: 'ready',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ord-3',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-anjali',
      item: 'Chanderi Anarkali Suit',
      designNotes: '16-kali flare with organza dupatta edging.',
      totalPaise: 540000, // ₹5,400
      deliveryDate: addDaysISO(today, 4),
      dueDate: addDaysISO(today, 3), // Due soon
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'ord-4',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-priya',
      item: 'Boat Neck Velvet Blouse',
      designNotes: 'Gold magzi piping and hooks at back.',
      totalPaise: 180000, // ₹1,800
      deliveryDate: addDaysISO(today, -3),
      dueDate: addDaysISO(today, -3),
      status: 'delivered',
      createdAt: now,
      updatedAt: now,
    },
  ];

  const payments: Payment[] = [
    {
      id: 'pay-1',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-meera',
      orderId: 'ord-1',
      direction: 'in',
      amountPaise: 500000, // ₹5,000 advance
      method: 'upi',
      note: 'Advance received via UPI screenshot',
      date: addDaysISO(today, -5),
      seenInBank: false, // Waiting bank check!
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pay-2',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-karim',
      orderId: 'ord-1',
      direction: 'out',
      amountPaise: 240000, // ₹2,400 stitching cost
      method: 'cash',
      category: 'tailor',
      note: 'Bridal blouse handwork',
      date: addDaysISO(today, -2),
      seenInBank: true,
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pay-3',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-gupta-fabric',
      orderId: 'ord-1',
      direction: 'out',
      amountPaise: 180000, // ₹1,800 lining & can-can
      method: 'cash',
      category: 'lining',
      note: 'Shantoon lining & net',
      date: today,
      seenInBank: true,
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pay-4',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-kavita',
      orderId: 'ord-2',
      direction: 'in',
      amountPaise: 120000, // ₹1,200 advance
      method: 'cash',
      note: 'Cash advance',
      date: today,
      seenInBank: true,
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pay-5',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-priya',
      orderId: 'ord-4',
      direction: 'in',
      amountPaise: 180000, // Paid in full
      method: 'upi',
      note: 'Full payment on delivery',
      date: addDaysISO(today, -3),
      seenInBank: true,
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pay-6',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-anjali',
      orderId: 'ord-3',
      direction: 'in',
      amountPaise: 150000, // ₹1,500 advance
      method: 'upi',
      note: 'Booking amount',
      date: today,
      seenInBank: false, // Waiting bank check!
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
    // Supplier payable marker (tracked in ledger so "We owe" shows realistic figure)
    {
      id: 'pay-7',
      businessId: DEFAULT_BUSINESS_ID,
      personId: 'p-gupta-fabric',
      direction: 'out',
      amountPaise: 120000,
      method: 'bank',
      category: 'fabric',
      note: 'Part payment for silk roll',
      date: addDaysISO(today, -1),
      seenInBank: true,
      cancelled: false,
      editHistory: [],
      createdAt: now,
      updatedAt: now,
    },
  ];

  const reminders: ReminderRecord[] = [
    {
      id: 'rem-1',
      businessId: DEFAULT_BUSINESS_ID,
      orderId: 'ord-1',
      date: addDaysISO(today, -1) + 'T11:30:00.000Z',
      message: 'Hello Meera Sharma, ₹7,000 is pending for your Bridal Lehenga & Blouse. Please pay when convenient. Thank you.',
      createdAt: now,
    },
  ];

  await db.transaction(
    'rw',
    [db.businesses, db.people, db.orders, db.payments, db.reminders],
    async () => {
      await db.businesses.put(business);
      await db.people.bulkPut(people);
      await db.orders.bulkPut(orders);
      await db.payments.bulkPut(payments);
      await db.reminders.bulkPut(reminders);
    }
  );
}
