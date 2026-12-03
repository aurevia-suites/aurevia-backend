// One-off helper: resets the Admin user's password directly in the database.
// Run locally (where the MongoDB connection actually works) with:
//   node seeds/reset_admin_password.js
// Optionally override the target and new password:
//   node seeds/reset_admin_password.js someone@hotel.local NewPass@123
import 'dotenv/config';
import { connectDB } from '../config/db.js';
import { User, Role } from '../models/index.js';
import { hashPassword } from '../services/auth.service.js';
import mongoose from 'mongoose';

const identifier = process.argv[2];
const newPassword = process.argv[3] || 'Admin@12345';

await connectDB();

const users = await User.find({}).populate('role');
console.log(`Found ${users.length} user(s):`);
for (const u of users) console.log(`  - email=${u.email} username=${u.username} role=${u.role?.name}`);

let target;
if (identifier) {
  target = users.find((u) => u.email === identifier.toLowerCase() || u.username === identifier.toLowerCase());
  if (!target) { console.error(`No user found matching "${identifier}".`); process.exit(1); }
} else {
  target = users.find((u) => u.role?.name === 'Admin');
  if (!target) { console.error('No user with the Admin role was found.'); process.exit(1); }
}

target.password = await hashPassword(newPassword);
target.refreshTokenHash = undefined;
await target.save();

console.log(`\n✓ Password reset for ${target.email} (username: ${target.username || '—'})`);
console.log(`  New password: ${newPassword}`);

await mongoose.disconnect();
