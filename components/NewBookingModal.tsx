import React, { useState, useEffect } from 'react';
import { X, User, BedDouble, PlusCircle, AlertCircle, Coffee, Droplets, Clock, Check } from 'lucide-react';
import { collection, getDocs, addDoc, Timestamp, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Room, Guest, Booking } from '../types';
import { differenceInDays, parseISO } from 'date-fns';
import { NewGuestModal } from './NewGuestModal';

interface NewBookingModalProps {
  onClose: () => void;
}

export const NewBookingModal: React.FC<NewBookingModalProps> = ({ onClose }) => {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [existingBookings, setExistingBookings] = useState<Booking[]>([]);
  
  const [guestId, setGuestId] = useState('');
  const [roomId, setRoomId] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [extras, setExtras] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [showNewGuestModal, setShowNewGuestModal] = useState(false);

  const PRICES: Record<string, number> = {
    'Breakfast': 15,
    'Spa Package': 50,
    'Late Checkout': 30
  };

  useEffect(() => {
    // 1. Live Listen for Guests (so newly created guests appear immediately)
    const guestQuery = query(collection(db, 'guests'), orderBy('fullName'));
    const unsubGuests = onSnapshot(guestQuery, (snapshot) => {
        setGuests(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Guest)));
    });

    // 2. Fetch Rooms (Static for now, but could be live)
    const fetchRooms = async () => {
        try {
            const rSnap = await getDocs(collection(db, 'rooms'));
            setRooms(rSnap.docs.map(d => ({ ...d.data(), id: d.id } as Room)));
        } catch (e) {
            console.error("Failed to fetch rooms", e);
        }
    };
    fetchRooms();

    // 3. Fetch Active Bookings for Collision Detection
    const bookingsQuery = query(collection(db, 'bookings'));
    const unsubBookings = onSnapshot(bookingsQuery, (snapshot) => {
        setExistingBookings(snapshot.docs.map(d => ({ ...d.data(), id: d.id } as Booking)));
    });

    return () => {
        unsubGuests();
        unsubBookings();
    };
  }, []);

  const toggleExtra = (extra: string) => {
    setExtras(prev => prev.includes(extra) ? prev.filter(e => e !== extra) : [...prev, extra]);
  };

  const calculateTotal = () => {
    if (!roomId || !checkIn || !checkOut) return 0;
    const room = rooms.find(r => r.id === roomId);
    if (!room) return 0;
    
    const start = parseISO(checkIn);
    const end = parseISO(checkOut);
    const nights = differenceInDays(end, start);
    
    if (nights <= 0) return 0;
    
    const roomCost = nights * room.basePrice;
    const extrasCost = extras.reduce((sum, extra) => sum + (PRICES[extra] || 0), 0);
    
    return roomCost + extrasCost;
  };

  // Validation: Check for overlaps
  const isRoomAvailable = () => {
      if (!roomId || !checkIn || !checkOut) return true; // Can't validate yet

      const newStart = parseISO(checkIn);
      const newEnd = parseISO(checkOut);

      // Basic date validity
      if (newEnd <= newStart) return false;

      // Check collision with existing bookings for this room
      const hasConflict = existingBookings.some(booking => {
          if (booking.roomId !== roomId || booking.status === 'cancelled') return false;

          const existingStart = parseISO(booking.checkIn);
          const existingEnd = parseISO(booking.checkOut);

          // Overlap logic: (StartA < EndB) and (EndA > StartB)
          return newStart < existingEnd && newEnd > existingStart;
      });

      return !hasConflict;
  };

  const isAvailable = isRoomAvailable();
  const total = calculateTotal();

  const handleCreate = async () => {
    if (!guestId || !roomId || !checkIn || !checkOut || !isAvailable) return;
    setLoading(true);
    
    try {
        await addDoc(collection(db, 'bookings'), {
            guestId,
            roomId,
            checkIn,
            checkOut,
            status: 'confirmed',
            extras: extras,
            totalAmount: total
        });
        
        // Log event
        await addDoc(collection(db, 'systemLogs'), {
            event: 'New Reservation',
            details: `Booking created for Room ${roomId} with ${extras.length} add-ons`,
            timestamp: Timestamp.now()
        });

        onClose();
    } catch (e) {
        console.error("Error creating booking", e);
    } finally {
        setLoading(false);
    }
  };

  return (
    <>
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden animate-fade-in-up max-h-[90vh] flex flex-col">
        <div className="bg-slate-900 text-white p-6 flex justify-between items-center shrink-0">
            <h3 className="text-xl font-bold">New Reservation</h3>
            <button onClick={onClose} className="text-slate-400 hover:text-white"><X size={24} /></button>
        </div>
        
        <div className="p-6 space-y-4 overflow-y-auto hide-scrollbar">
            {/* Guest Select */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Guest</label>
                <div className="flex gap-2">
                    <div className="relative flex-1">
                        <User className="absolute left-3 top-2.5 text-gray-400" size={18} />
                        <select 
                            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                            value={guestId}
                            onChange={e => setGuestId(e.target.value)}
                        >
                            <option value="">Select Guest...</option>
                            {guests.map(g => (
                                <option key={g.id} value={g.id}>{g.fullName} {g.vipStatus ? '(VIP)' : ''}</option>
                            ))}
                        </select>
                    </div>
                    <button 
                        onClick={() => setShowNewGuestModal(true)}
                        className="bg-gray-100 hover:bg-gray-200 text-slate-700 p-2 rounded-lg border border-gray-200 transition-colors"
                        title="Add New Guest"
                    >
                        <PlusCircle size={20} />
                    </button>
                </div>
            </div>

            {/* Room Select */}
            <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Room</label>
                 <div className="relative">
                    <BedDouble className="absolute left-3 top-2.5 text-gray-400" size={18} />
                    <select 
                        className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-white"
                        value={roomId}
                        onChange={e => setRoomId(e.target.value)}
                    >
                        <option value="">Select Room...</option>
                        {rooms.map(r => (
                            <option key={r.id} value={r.id}>Room {r.id} - {r.type} (${r.basePrice}/night)</option>
                        ))}
                    </select>
                </div>
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Check In</label>
                    <input 
                        type="date" 
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 ${!isAvailable && checkIn && checkOut ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        value={checkIn}
                        onChange={e => setCheckIn(e.target.value)}
                    />
                </div>
                <div>
                     <label className="block text-sm font-medium text-gray-700 mb-1">Check Out</label>
                    <input 
                        type="date" 
                        className={`w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 ${!isAvailable && checkIn && checkOut ? 'border-red-300 bg-red-50' : 'border-gray-200'}`}
                        value={checkOut}
                        onChange={e => setCheckOut(e.target.value)}
                    />
                </div>
            </div>

            {/* Availability Error */}
            {!isAvailable && roomId && checkIn && checkOut && (
                <div className="flex items-center gap-2 text-red-600 bg-red-50 p-3 rounded-lg border border-red-100 text-sm">
                    <AlertCircle size={16} />
                    <span>Room is already booked for these dates.</span>
                </div>
            )}

            {/* Add-ons Section */}
            <div>
                <h4 className="text-xs font-bold text-gray-500 uppercase tracking-wide mb-3">Add-ons</h4>
                <div className="space-y-2">
                    {Object.entries(PRICES).map(([name, price]) => (
                        <label key={name} className={`flex items-center p-3 border rounded-xl cursor-pointer transition-all ${extras.includes(name) ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}>
                            <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${extras.includes(name) ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300'}`}>
                                {extras.includes(name) && <Check size={14} />}
                            </div>
                            <input 
                                type="checkbox" 
                                className="hidden" 
                                onChange={() => toggleExtra(name)} 
                                checked={extras.includes(name)} 
                            />
                            <div className="flex-1 flex justify-between items-center">
                                <span className="font-medium text-slate-700 flex items-center gap-2">
                                    {name === 'Breakfast' && <Coffee size={16} />}
                                    {name === 'Spa Package' && <Droplets size={16} />}
                                    {name === 'Late Checkout' && <Clock size={16} />}
                                    {name}
                                </span>
                                <span className="text-indigo-600 font-bold text-sm">+${price}</span>
                            </div>
                        </label>
                    ))}
                </div>
            </div>

            {/* Summary */}
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100 flex justify-between items-center mt-2">
                <div>
                    <p className="text-xs text-gray-500 uppercase font-bold">Estimated Total</p>
                    <p className="text-2xl font-bold text-slate-800">${total}</p>
                </div>
                <button 
                    onClick={handleCreate}
                    disabled={!guestId || !roomId || !checkIn || !checkOut || total <= 0 || loading || !isAvailable}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                    {loading ? 'Processing...' : 'Confirm Booking'}
                </button>
            </div>
        </div>
      </div>
    </div>
    
    {/* Nested Modal for New Guest */}
    {showNewGuestModal && (
        <NewGuestModal 
            onClose={() => setShowNewGuestModal(false)} 
            onSuccess={(newId) => {
                setGuestId(newId); // Auto-select the new guest
            }}
        />
    )}
    </>
  );
};