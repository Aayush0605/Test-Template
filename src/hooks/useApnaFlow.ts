import { useCallback, useEffect, useState } from 'react';
import { db, DEFAULT_BUSINESS_ID } from '../db/apnaFlowDb';
import { ensureSeedData } from '../db/seed';
import { createId, todayISO } from '../lib/money';
import {
  BackupPayload,
  Business,
  DayCheck,
  Order,
  OrderStatus,
  OutCategory,
  Payment,
  PaymentDirection,
  PaymentMethod,
  Person,
  PersonType,
  PhotoRecord,
  ReminderRecord,
} from '../types/apnaFlow';

export interface ApnaFlowSnapshot {
  ready: boolean;
  business: Business | null;
  people: Person[];
  orders: Order[];
  payments: Payment[];
  photos: PhotoRecord[];
  reminders: ReminderRecord[];
  dayChecks: DayCheck[];
}

export function useApnaFlow() {
  const [snap, setSnap] = useState<ApnaFlowSnapshot>({
    ready: false,
    business: null,
    people: [],
    orders: [],
    payments: [],
    photos: [],
    reminders: [],
    dayChecks: [],
  });
  const [lastCancelledId, setLastCancelledId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const [business, people, orders, payments, photos, reminders, dayChecks] =
      await Promise.all([
        db.businesses.get(DEFAULT_BUSINESS_ID),
        db.people.where('businessId').equals(DEFAULT_BUSINESS_ID).toArray(),
        db.orders.where('businessId').equals(DEFAULT_BUSINESS_ID).toArray(),
        db.payments.where('businessId').equals(DEFAULT_BUSINESS_ID).toArray(),
        db.photos.where('businessId').equals(DEFAULT_BUSINESS_ID).toArray(),
        db.reminders.where('businessId').equals(DEFAULT_BUSINESS_ID).toArray(),
        db.dayChecks.where('businessId').equals(DEFAULT_BUSINESS_ID).toArray(),
      ]);

    people.sort((a, b) => a.name.localeCompare(b.name));
    orders.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    payments.sort((a, b) => {
      if (b.date !== a.date) return b.date.localeCompare(a.date);
      return b.createdAt.localeCompare(a.createdAt);
    });
    dayChecks.sort((a, b) => b.date.localeCompare(a.date));

    setSnap({
      ready: true,
      business: business ?? null,
      people,
      orders,
      payments,
      photos,
      reminders,
      dayChecks,
    });
  }, []);

  useEffect(() => {
    let active = true;
    ensureSeedData()
      .then(() => {
        if (active) return reload();
      })
      .catch(() => {
        if (active) return reload();
      });
    return () => {
      active = false;
    };
  }, [reload]);

  const updateBusiness = useCallback(
    async (patch: Partial<Business>) => {
      const current = await db.businesses.get(DEFAULT_BUSINESS_ID);
      if (!current) return;
      await db.businesses.put({
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      });
      await reload();
    },
    [reload]
  );

  const addPerson = useCallback(
    async (input: {
      name: string;
      phone: string;
      type: PersonType;
      measurements?: string;
      notes?: string;
    }): Promise<Person> => {
      const now = new Date().toISOString();
      const record: Person = {
        id: createId('p'),
        businessId: DEFAULT_BUSINESS_ID,
        name: input.name.trim(),
        phone: input.phone.trim(),
        type: input.type,
        measurements: (input.measurements ?? '').trim(),
        notes: (input.notes ?? '').trim(),
        createdAt: now,
        updatedAt: now,
      };
      await db.people.put(record);
      await reload();
      return record;
    },
    [reload]
  );

  const updatePerson = useCallback(
    async (id: string, patch: Partial<Person>) => {
      const current = await db.people.get(id);
      if (!current) return;
      await db.people.put({
        ...current,
        ...patch,
        updatedAt: new Date().toISOString(),
      });
      await reload();
    },
    [reload]
  );

  const addPayment = useCallback(
    async (input: {
      personId: string;
      orderId?: string;
      direction: PaymentDirection;
      amountPaise: number;
      method: PaymentMethod;
      category?: OutCategory;
      note?: string;
      date?: string;
      seenInBank?: boolean;
      photoDataUrl?: string;
    }): Promise<Payment> => {
      const now = new Date().toISOString();
      const record: Payment = {
        id: createId('pay'),
        businessId: DEFAULT_BUSINESS_ID,
        personId: input.personId,
        orderId: input.orderId,
        direction: input.direction,
        amountPaise: Math.round(input.amountPaise),
        method: input.method,
        category: input.direction === 'out' ? input.category ?? 'other' : undefined,
        note: (input.note ?? '').trim(),
        date: input.date ?? todayISO(),
        seenInBank: input.seenInBank ?? input.method === 'cash',
        cancelled: false,
        editHistory: [{ at: now, summary: `Created (${input.method.toUpperCase()})` }],
        createdAt: now,
        updatedAt: now,
      };
      await db.payments.put(record);

      if (input.photoDataUrl) {
        const photo: PhotoRecord = {
          id: createId('ph'),
          businessId: DEFAULT_BUSINESS_ID,
          targetType: 'payment',
          targetId: record.id,
          dataUrl: input.photoDataUrl,
          label: input.method === 'upi' ? 'UPI screenshot' : 'Bill photo',
          date: record.date,
          createdAt: now,
        };
        await db.photos.put(photo);
      }

      await reload();
      return record;
    },
    [reload]
  );

  const cancelPayment = useCallback(
    async (id: string, reason?: string) => {
      const current = await db.payments.get(id);
      if (!current) return;
      const now = new Date().toISOString();
      await db.payments.put({
        ...current,
        cancelled: true,
        cancelReason: reason?.trim() || 'Cancelled by user',
        editHistory: [
          ...current.editHistory,
          { at: now, summary: reason?.trim() ? `Cancelled: ${reason.trim()}` : 'Cancelled' },
        ],
        updatedAt: now,
      });
      setLastCancelledId(id);
      await reload();
    },
    [reload]
  );

  const restorePayment = useCallback(
    async (id: string) => {
      const current = await db.payments.get(id);
      if (!current) return;
      const now = new Date().toISOString();
      await db.payments.put({
        ...current,
        cancelled: false,
        cancelReason: undefined,
        editHistory: [...current.editHistory, { at: now, summary: 'Restored entry' }],
        updatedAt: now,
      });
      if (lastCancelledId === id) setLastCancelledId(null);
      await reload();
    },
    [reload, lastCancelledId]
  );

  const toggleSeenInBank = useCallback(
    async (id: string) => {
      const current = await db.payments.get(id);
      if (!current) return;
      const now = new Date().toISOString();
      const next = !current.seenInBank;
      await db.payments.put({
        ...current,
        seenInBank: next,
        editHistory: [
          ...current.editHistory,
          { at: now, summary: next ? 'Marked seen in bank' : 'Unmarked bank check' },
        ],
        updatedAt: now,
      });
      await reload();
    },
    [reload]
  );

  const addOrder = useCallback(
    async (input: {
      personId: string;
      item: string;
      designNotes?: string;
      totalPaise: number;
      advancePaise?: number;
      advanceMethod?: PaymentMethod;
      deliveryDate: string;
      dueDate: string;
      photoDataUrl?: string;
    }): Promise<Order> => {
      const now = new Date().toISOString();
      const order: Order = {
        id: createId('ord'),
        businessId: DEFAULT_BUSINESS_ID,
        personId: input.personId,
        item: input.item.trim(),
        designNotes: (input.designNotes ?? '').trim(),
        totalPaise: Math.round(input.totalPaise),
        deliveryDate: input.deliveryDate,
        dueDate: input.dueDate,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      };
      await db.orders.put(order);

      if (input.photoDataUrl) {
        await db.photos.put({
          id: createId('ph'),
          businessId: DEFAULT_BUSINESS_ID,
          targetType: 'order',
          targetId: order.id,
          dataUrl: input.photoDataUrl,
          label: 'Order slip',
          date: todayISO(),
          createdAt: now,
        });
      }

      if (input.advancePaise && input.advancePaise > 0) {
        const method = input.advanceMethod ?? 'cash';
        await db.payments.put({
          id: createId('pay'),
          businessId: DEFAULT_BUSINESS_ID,
          personId: input.personId,
          orderId: order.id,
          direction: 'in',
          amountPaise: Math.round(input.advancePaise),
          method,
          note: `Advance for ${order.item}`,
          date: todayISO(),
          seenInBank: method === 'cash',
          cancelled: false,
          editHistory: [{ at: now, summary: `Advance recorded (${method.toUpperCase()})` }],
          createdAt: now,
          updatedAt: now,
        });
      }

      await reload();
      return order;
    },
    [reload]
  );

  const updateOrderStatus = useCallback(
    async (id: string, status: OrderStatus) => {
      const current = await db.orders.get(id);
      if (!current) return;
      await db.orders.put({
        ...current,
        status,
        updatedAt: new Date().toISOString(),
      });
      await reload();
    },
    [reload]
  );

  const logReminder = useCallback(
    async (orderId: string, message: string) => {
      const now = new Date().toISOString();
      await db.reminders.put({
        id: createId('rem'),
        businessId: DEFAULT_BUSINESS_ID,
        orderId,
        date: now,
        message,
        createdAt: now,
      });
      await reload();
    },
    [reload]
  );

  const saveDayCheck = useCallback(
    async (input: {
      date: string;
      openingCashPaise: number;
      expectedCashPaise: number;
      countedCashPaise: number;
      unverifiedUpiCount: number;
      note: string;
    }) => {
      const record: DayCheck = {
        id: createId('dc'),
        businessId: DEFAULT_BUSINESS_ID,
        date: input.date,
        openingCashPaise: input.openingCashPaise,
        expectedCashPaise: input.expectedCashPaise,
        countedCashPaise: input.countedCashPaise,
        differencePaise: input.countedCashPaise - input.expectedCashPaise,
        unverifiedUpiCount: input.unverifiedUpiCount,
        note: input.note.trim(),
        createdAt: new Date().toISOString(),
      };
      await db.dayChecks.put(record);
      await reload();
      return record;
    },
    [reload]
  );

  const exportBackup = useCallback(async (): Promise<BackupPayload> => {
    const [businesses, people, orders, payments, photos, reminders, dayChecks] =
      await Promise.all([
        db.businesses.toArray(),
        db.people.toArray(),
        db.orders.toArray(),
        db.payments.toArray(),
        db.photos.toArray(),
        db.reminders.toArray(),
        db.dayChecks.toArray(),
      ]);
    return {
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      businesses,
      people,
      orders,
      payments,
      photos,
      reminders,
      dayChecks,
    };
  }, []);

  const restoreBackup = useCallback(
    async (payload: BackupPayload) => {
      await db.transaction(
        'rw',
        [
          db.businesses,
          db.people,
          db.orders,
          db.payments,
          db.photos,
          db.reminders,
          db.dayChecks,
        ],
        async () => {
          await Promise.all([
            db.businesses.clear(),
            db.people.clear(),
            db.orders.clear(),
            db.payments.clear(),
            db.photos.clear(),
            db.reminders.clear(),
            db.dayChecks.clear(),
          ]);
          if (payload.businesses?.length) await db.businesses.bulkPut(payload.businesses);
          if (payload.people?.length) await db.people.bulkPut(payload.people);
          if (payload.orders?.length) await db.orders.bulkPut(payload.orders);
          if (payload.payments?.length) await db.payments.bulkPut(payload.payments);
          if (payload.photos?.length) await db.photos.bulkPut(payload.photos);
          if (payload.reminders?.length) await db.reminders.bulkPut(payload.reminders);
          if (payload.dayChecks?.length) await db.dayChecks.bulkPut(payload.dayChecks);
        }
      );
      await reload();
    },
    [reload]
  );

  const resetToDemo = useCallback(async () => {
    await db.transaction(
      'rw',
      [
        db.businesses,
        db.people,
        db.orders,
        db.payments,
        db.photos,
        db.reminders,
        db.dayChecks,
      ],
      async () => {
        await Promise.all([
          db.businesses.clear(),
          db.people.clear(),
          db.orders.clear(),
          db.payments.clear(),
          db.photos.clear(),
          db.reminders.clear(),
          db.dayChecks.clear(),
        ]);
      }
    );
    await ensureSeedData();
    await reload();
  }, [reload]);

  return {
    snap,
    lastCancelledId,
    clearLastCancelled: () => setLastCancelledId(null),
    updateBusiness,
    addPerson,
    updatePerson,
    addPayment,
    cancelPayment,
    restorePayment,
    toggleSeenInBank,
    addOrder,
    updateOrderStatus,
    logReminder,
    saveDayCheck,
    exportBackup,
    restoreBackup,
    resetToDemo,
  };
}
