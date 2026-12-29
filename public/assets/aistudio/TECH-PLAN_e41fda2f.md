# Tech plan

## Stack
- PWA: React + Vite
- Storage: IndexedDB (Dexie), works without internet
- Reminders: WhatsApp click-to-chat links
- Later: login and cloud sync (Cloudflare D1 or Supabase)

The phone's browser storage can be cleared, so backup is part of version 1.

## Data
Every record carries a business ID, so other businesses can be added later.

- Business: name, logo, theme, order stages, expense categories
- Person: name, phone, type, measurements
- Order: person, item, total, delivery date, due date, status
- Payment: person, order (optional), in/out, amount, method, category, date, seen_in_bank, cancelled
- Photo: payment or order, image, date
- Reminder: order, date
- DayCheck: date, opening cash, counted cash, difference

## Rules
- Balance = order total - payments on that order. Calculate it, do not store it.
- Store money as whole paise.
- Back up before any change to how data is stored.

## Open questions
- What goes into the paper notebook today?
- Who else will add entries?
