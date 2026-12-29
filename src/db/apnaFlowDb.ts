import Dexie, { Table } from 'dexie';
import {
  Business,
  DayCheck,
  Order,
  Payment,
  Person,
  PhotoRecord,
  ReminderRecord,
} from '../types/apnaFlow';

export const DEFAULT_BUSINESS_ID = 'biz-default';

export class ApnaFlowDB extends Dexie {
  businesses!: Table<Business, string>;
  people!: Table<Person, string>;
  orders!: Table<Order, string>;
  payments!: Table<Payment, string>;
  photos!: Table<PhotoRecord, string>;
  reminders!: Table<ReminderRecord, string>;
  dayChecks!: Table<DayCheck, string>;

  constructor() {
    super('apna_flow_db');
    this.version(1).stores({
      businesses: 'id',
      people: 'id, businessId, type, name',
      orders: 'id, businessId, personId, status, dueDate, deliveryDate',
      payments: 'id, businessId, personId, orderId, direction, method, date, cancelled, seenInBank',
      photos: 'id, businessId, targetType, targetId, date',
      reminders: 'id, businessId, orderId, date',
      dayChecks: 'id, businessId, date',
    });
  }
}

export const db = new ApnaFlowDB();
