import dns from 'node:dns';
import mongoose from 'mongoose';
import { env } from './env.js';

// Some networks (VPN/corporate DNS) refuse direct SRV/TXT lookups from Node's
// resolver even though the OS resolver handles them fine, breaking mongodb+srv.
// Point Node at a public DNS server so the SRV lookup for Atlas succeeds.
dns.setServers(['8.8.8.8', '1.1.1.1']);

export const connectDB = async () => {
  mongoose.set('strictQuery', true);
  await mongoose.connect(env.mongoUri);
  console.log('MongoDB connected');
};
