export type Language = 'en' | 'hinglish';

export type PersonType = 'customer' | 'supplier' | 'tailor';

export type OrderStatus = 'pending' | 'stitching' | 'ready' | 'delivered';

export type PaymentDirection = 'in' | 'out';

export type PaymentMethod = 'cash' | 'upi' | 'card' | 'bank';

export type OutCategory =
  | 'fabric'
  | 'lining'
  | 'tailor'
  | 'rent'
  | 'electricity'
  | 'other';

export interface EditHistoryEntry {
  at: string;
  summary: string;
}

export interface Business {
  id: string;
  name: string;
  upiId: string;
  phone: string;
  theme: 'light' | 'dark';
  language: Language;
  pinCode: string; // empty string = unlocked / disabled
  orderStages: OrderStatus[];
  expenseCategories: OutCategory[];
  defaultOpeningCashPaise: number;
  updatedAt: string;
}

export interface Person {
  id: string;
  businessId: string;
  name: string;
  phone: string;
  type: PersonType;
  measurements: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}

export interface Order {
  id: string;
  businessId: string;
  personId: string;
  item: string;
  designNotes: string;
  totalPaise: number;
  deliveryDate: string; // YYYY-MM-DD
  dueDate: string; // YYYY-MM-DD
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: string;
  businessId: string;
  personId: string;
  orderId?: string;
  direction: PaymentDirection;
  amountPaise: number;
  method: PaymentMethod;
  category?: OutCategory;
  note: string;
  date: string; // YYYY-MM-DD
  seenInBank: boolean;
  cancelled: boolean;
  cancelReason?: string;
  editHistory: EditHistoryEntry[];
  createdAt: string;
  updatedAt: string;
}

export interface PhotoRecord {
  id: string;
  businessId: string;
  targetType: 'payment' | 'order';
  targetId: string;
  dataUrl: string;
  label: string;
  date: string;
  createdAt: string;
}

export interface ReminderRecord {
  id: string;
  businessId: string;
  orderId: string;
  date: string; // ISO
  message: string;
  createdAt: string;
}

export interface DayCheck {
  id: string;
  businessId: string;
  date: string; // YYYY-MM-DD
  openingCashPaise: number;
  expectedCashPaise: number;
  countedCashPaise: number;
  differencePaise: number;
  unverifiedUpiCount: number;
  note: string;
  createdAt: string;
}

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  businesses: Business[];
  people: Person[];
  orders: Order[];
  payments: Payment[];
  photos: PhotoRecord[];
  reminders: ReminderRecord[];
  dayChecks: DayCheck[];
}

export type AppRoute =
  | 'home'
  | 'orders'
  | 'dues'
  | 'people'
  | 'cash'
  | 'reports'
  | 'settings';
