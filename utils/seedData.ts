import { collection, getDocs, writeBatch, doc, Timestamp } from "firebase/firestore";
import { db } from "../firebaseConfig";
import { Room, Guest, Booking } from "../types";

export const seedDatabase = async () => {
  try {
    const batch = writeBatch(db);
    let hasUpdates = false;

    // 1. Seed Rooms (Only if empty to preserve status)
    const roomsRef = collection(db, "rooms");
    const roomsSnapshot = await getDocs(roomsRef);

    if (roomsSnapshot.empty) {
        const rooms: Room[] = Array.from({ length: 10 }, (_, i) => {
            const num = 101 + i;
            const type = i < 7 ? "Deluxe" : "Suite";
            return {
                id: num.toString(),
                type,
                status: i % 3 === 0 ? "dirty" : "clean",
                basePrice: type === "Suite" ? 350 : 180,
                amenities: type === "Suite" ? ["Ocean View", "Jacuzzi", "Mini Bar"] : ["City View", "WiFi"]
            };
        });

        rooms.forEach(r => {
            batch.set(doc(db, "rooms", r.id), r);
        });
        hasUpdates = true;
    }

    // 2. Seed Guests (Check if we need to add new ones - naive check on count)
    const guestsRef = collection(db, "guests");
    const guestsSnapshot = await getDocs(guestsRef);
    
    // We have 15 guests total now. If we have fewer than 15, let's just write them all to ensure new ones are present.
    if (guestsSnapshot.size < 15) {
        const guests: Guest[] = [
            { id: "g1", fullName: "Sam Altman", email: "sam@openai.com", phone: "+1 555 0101", vipStatus: true, preferences: "High floor only, Extra pillows", totalStays: 12, lastVisit: "2023-11-15" },
            { id: "g2", fullName: "Elon Musk", email: "elon@tesla.com", phone: "+1 555 0202", vipStatus: true, preferences: "No distractions, Fast WiFi", totalStays: 5, lastVisit: "2023-12-01" },
            { id: "g3", fullName: "Jane Doe", email: "jane@example.com", phone: "+1 555 0303", vipStatus: false, preferences: "Allergic to nuts", totalStays: 1, lastVisit: "2024-01-10" },
            { id: "g4", fullName: "John Smith", email: "john@example.com", phone: "+1 555 0404", vipStatus: false, preferences: "Early check-in needed", totalStays: 2, lastVisit: "2023-10-05" },
            { id: "g5", fullName: "Sarah Connor", email: "sarah@sky.net", phone: "+1 555 0505", vipStatus: true, preferences: "Secure room location", totalStays: 20, lastVisit: "2024-02-20" },
            { id: "g6", fullName: "Alice Wonderland", email: "alice@rabbit.hole", phone: "+44 7700 900077", vipStatus: true, preferences: "Tea service at 4pm sharp", totalStays: 8, lastVisit: "2024-03-01" },
            { id: "g7", fullName: "Bob Builder", email: "bob@construction.co", phone: "+1 555 0707", vipStatus: false, preferences: "Ground floor access", totalStays: 3, lastVisit: "2024-01-20" },
            { id: "g8", fullName: "Diana Prince", email: "diana@themyscira.gov", phone: "+1 555 0808", vipStatus: true, preferences: "Maximum privacy, Gym access", totalStays: 15, lastVisit: "2024-02-14" },
            { id: "g9", fullName: "Tony Stark", email: "tony@stark.com", phone: "+1 555 0909", vipStatus: true, preferences: "Penthouse suite, Bar stocked with Scotch", totalStays: 25, lastVisit: "2024-03-10" },
            { id: "g10", fullName: "Bruce Wayne", email: "bruce@wayne.ent", phone: "+1 555 1010", vipStatus: true, preferences: "Blackout curtains, Underground parking", totalStays: 7, lastVisit: "2023-12-25" },
            // New Guests
            { id: "g11", fullName: "Peter Parker", email: "peter@dailybugle.com", phone: "+1 555 1111", vipStatus: false, preferences: "High floor, Balcony access", totalStays: 4, lastVisit: "2024-04-01" },
            { id: "g12", fullName: "Clark Kent", email: "clark@dailyplanet.com", phone: "+1 555 1212", vipStatus: true, preferences: "Extra large bed, Phone booth nearby", totalStays: 9, lastVisit: "2024-03-20" },
            { id: "g13", fullName: "Natasha Romanoff", email: "nat@avengers.org", phone: "+1 555 1313", vipStatus: true, preferences: "Secure room, No housekeeping", totalStays: 14, lastVisit: "2024-02-28" },
            { id: "g14", fullName: "Steve Rogers", email: "steve@shield.gov", phone: "+1 555 1414", vipStatus: true, preferences: "Quiet room, Gym access 24/7", totalStays: 11, lastVisit: "2024-01-15" },
            { id: "g15", fullName: "Wade Wilson", email: "wade@mercs.com", phone: "+1 555 1515", vipStatus: false, preferences: "Chimichangas via room service", totalStays: 69, lastVisit: "2024-04-05" }
        ];

        guests.forEach(g => {
            batch.set(doc(db, "guests", g.id), g);
        });
        hasUpdates = true;
    }

    // 3. Seed Bookings (Only if empty)
    const bookingsRef = collection(db, "bookings");
    const bookingsSnap = await getDocs(bookingsRef);
    
    if (bookingsSnap.empty) {
        const today = new Date();
        const formatDate = (date: Date) => date.toISOString().split('T')[0];
        
        const addDays = (d: Date, days: number) => {
            const copy = new Date(d);
            copy.setDate(d.getDate() + days);
            return copy;
        }

        const bookings: Booking[] = [
            { id: "b1", guestId: "g1", roomId: "108", checkIn: formatDate(today), checkOut: formatDate(addDays(today, 3)), status: "checked_in", extras: ["Spa Package"], totalAmount: 1200 },
            { id: "b2", guestId: "g2", roomId: "110", checkIn: formatDate(addDays(today, 1)), checkOut: formatDate(addDays(today, 5)), status: "confirmed", extras: ["Breakfast", "Airport Transfer"], totalAmount: 2500 },
            { id: "b3", guestId: "g3", roomId: "102", checkIn: formatDate(addDays(today, -2)), checkOut: formatDate(addDays(today, 1)), status: "checked_out", extras: [], totalAmount: 540 },
            { id: "b4", guestId: "g4", roomId: "105", checkIn: formatDate(addDays(today, 4)), checkOut: formatDate(addDays(today, 6)), status: "confirmed", extras: ["Breakfast"], totalAmount: 400 },
            { id: "b5", guestId: "g5", roomId: "101", checkIn: formatDate(today), checkOut: formatDate(addDays(today, 2)), status: "checked_in", extras: ["Late Checkout"], totalAmount: 390 }
        ];

        bookings.forEach(b => {
            batch.set(doc(db, "bookings", b.id), b);
        });
        hasUpdates = true;
    }

    if (hasUpdates) {
        // Log system initialization
        batch.set(doc(collection(db, "systemLogs")), {
            event: "System Initialization",
            details: "Database seeded with new demo data.",
            timestamp: Timestamp.now()
        });

        await batch.commit();
        console.log("Seeding complete (Console Only).");
    } else {
        console.log("Database already up to date. Skipping seed.");
    }

  } catch (error) {
    console.error("Error seeding database:", error);
  }
};