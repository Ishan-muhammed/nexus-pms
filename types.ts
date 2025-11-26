import { Timestamp } from "firebase/firestore";

export interface Room {
  id: string; // "101"
  type: string; // "Deluxe", "Suite"
  status: "clean" | "dirty" | "maintenance" | "occupied";
  basePrice: number;
  amenities: string[];
}

export interface Guest {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  vipStatus: boolean;
  preferences: string;
  totalStays: number;
  lastVisit: string; // ISO Date String
}

export interface Booking {
  id: string;
  guestId: string;
  roomId: string;
  checkIn: string; // ISO Date String (YYYY-MM-DD)
  checkOut: string; // ISO Date String (YYYY-MM-DD)
  status: "confirmed" | "checked_in" | "checked_out" | "cancelled";
  extras: string[];
  totalAmount: number;
  guestName?: string; // Helper for UI
  roomType?: string; // Helper for UI
}

export interface SystemLog {
  id?: string;
  event: string;
  details: string;
  timestamp: Timestamp;
}