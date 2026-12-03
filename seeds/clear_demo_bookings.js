// One-off cleanup: removes the Oct–Nov 2026 demo bookings created by
// seed_october_bookings.js / fill_demo_bookings.js, which intentionally
// book every room for that period. Run this once your demo is done and
// you want rooms to show as actually available again.
//
// Run locally with:
//   node seeds/clear_demo_bookings.js
//
// Deletes, for the 20 demo guests only: their bookings, payments, invoices,
// and room-night reservations. Any room left "occupied" by a checked-in
// demo booking is set back to vacant/dirty. Real guests/bookings are untouched.
import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { Booking, Guest, Payment, Invoice, Room } from '../models/index.js';
import { releaseNights } from '../services/availability.service.js';

const DEMO_PHONES = [
  '9820011001', '9820011002', '9820011003', '9820011004', '9820011005',
  '9820011006', '9820011007', '9820011008', '9820011009', '9820011010',
  '9820011011', '9820011012', '9820011013', '9820011014', '9820011015',
  '9820011016', '9820011017', '9820011018', '9820011019', '9820011020',
];

await connectDB();

const demoGuests = await Guest.find({ phone: { $in: DEMO_PHONES } });
if (!demoGuests.length) {
  console.log('No demo guests found — nothing to clear.');
  process.exit(0);
}
const guestIds = demoGuests.map((g) => g._id);

const demoBookings = await Booking.find({ guest: { $in: guestIds } });
console.log(`Found ${demoBookings.length} demo booking(s) across ${demoGuests.length} demo guest(s).`);

for (const b of demoBookings) {
  await releaseNights(b._id);
  if (b.bookingStatus === 'checked_in') {
    await Room.findByIdAndUpdate(b.room, { occupancyStatus: 'vacant', housekeepingStatus: 'dirty' });
  }
  await Payment.deleteMany({ booking: b._id });
  await Invoice.deleteOne({ booking: b._id });
}

const bookingIds = demoBookings.map((b) => b._id);
await Booking.deleteMany({ _id: { $in: bookingIds } });
await Guest.deleteMany({ _id: { $in: guestIds } });

console.log(`✓ Deleted ${demoBookings.length} booking(s), their payments/invoices, and ${demoGuests.length} demo guest(s).`);
console.log('Rooms are now free for those dates (unless a real booking also covers them).');

await mongoose.disconnect();
