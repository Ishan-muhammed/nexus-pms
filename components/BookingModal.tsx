import React, { useState, useEffect } from 'react';
import { Booking } from '../types';
import { X, Check, Coffee, Droplets, Clock, Calendar, AlertTriangle, Activity } from 'lucide-react';
import { doc, updateDoc, getDoc } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { differenceInDays, parseISO, isValid } from 'date-fns';

interface BookingModalProps {
  booking: Booking | null;
  onClose: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({ booking, onClose }) => {
  const [checkIn, setCheckIn] = useState(booking?.checkIn || '');
  const [checkOut, setCheckOut] = useState(booking?.checkOut || '');
  const [status, setStatus] = useState<Booking['status']>(booking?.status || 'confirmed');
  const [extras, setExtras] = useState<string[]>(booking?.extras || []);
  const [roomBasePrice, setRoomBasePrice] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);

  // Pricing constants
  const PRICES: Record<string, number> = {
    'Breakfast': 15,
    'Spa Package': 50,
    'Late Checkout': 30,
    'Airport Transfer': 40
  };

  // Fetch the Room's Base Price to ensure accurate recalculation
  useEffect(() => {
    const fetchRoomPrice = async () => {
      if (booking?.roomId) {
        try {
          const roomRef = doc(db, 'rooms', booking.roomId);
          const snap = await getDoc(roomRef);
          if (snap.exists()) {
            setRoomBasePrice(snap.data().basePrice);
          }
        } catch (e) {
          console.error("Error fetching room details:", e);
        }
      }
    };
    fetchRoomPrice();
  }, [booking?.roomId]);

  if (!booking) return null;

  const handleToggle = (extra: string) => {
    if (extras.includes(extra)) {
      setExtras(extras.filter(e => e !== extra));
    } else {
      setExtras([...extras, extra]);
    }
  };

  const calculateBreakdown = () => {
    const extrasCost = extras.reduce((sum, e) => sum + (PRICES[e] || 0), 0);
    
    let roomCost = 0;
    let nights = 0;

    const start = parseISO(checkIn);
    const end = parseISO(checkOut);

    if (isValid(start) && isValid(end)) {
        nights = differenceInDays(end, start);
        if (nights > 0 && roomBasePrice !== null) {
            roomCost = nights * roomBasePrice;
        } else if (nights > 0 && roomBasePrice === null) {
            // Fallback if price hasn't loaded yet: use approximation from original total
            // This prevents a jarring "0" display during load
             const oldExtrasValue = booking.extras.reduce((sum, e) => sum + (PRICES[e] || 0), 0);
             roomCost = Math.max(0, booking.totalAmount - oldExtrasValue);
        }
    }

    return { roomCost, extrasCost, total: roomCost + extrasCost, nights };
  };

  const { roomCost, extrasCost, total, nights } = calculateBreakdown();
  const isValidDates = nights > 0;

  const handleSave = async () => {
    if (!isValidDates) return;
    setLoading(true);
    try {
      const bookingRef = doc(db, 'bookings', booking.id);
      await updateDoc(bookingRef, {
        checkIn,
        checkOut,
        status,
        extras: extras,
        totalAmount: total
      });
      onClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in-up flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white p-6 flex justify-between items-start shrink-0">
          <div>
            <h3 className="text-xl font-bold">Edit Booking #{booking.id.slice(0, 6)}</h3>
            <p className="text-slate-400 text-sm mt-1">Room {booking.roomId}</p>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><X size={24} /></button>
        </div>

        <div className="p-6 overflow-y-auto hide-scrollbar">
          
          {/* Status Section */}
          <div className="mb-6">
            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2 flex items-center gap-2">
                <Activity size={16}/> Booking Status
            </h4>
            <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full p-2 border border-gray-200 rounded-lg text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none bg-white uppercase"
            >
                <option value="confirmed">Confirmed</option>
                <option value="checked_in">Checked In</option>
                <option value="checked_out">Checked Out</option>
                <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <hr className="border-gray-100 mb-6" />

          {/* Dates Section */}
          <div className="mb-6">
            <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
                <Calendar size={16}/> Dates & Duration
            </h4>
            <div className="grid grid-cols-2 gap-4">
                <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Check In</label>
                    <input 
                        type="date" 
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        className="w-full p-2 border border-gray-200 rounded-lg text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none bg-white"
                    />
                </div>
                 <div>
                    <label className="block text-xs font-medium text-gray-500 mb-1">Check Out</label>
                    <input 
                        type="date" 
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        className={`w-full p-2 border rounded-lg text-sm font-medium text-slate-700 focus:ring-2 focus:ring-indigo-500 outline-none ${!isValidDates ? 'border-red-300 bg-red-50' : 'border-gray-200 bg-white'}`}
                    />
                </div>
            </div>
            {!isValidDates && (
                <p className="text-xs text-red-500 mt-2 flex items-center gap-1">
                    <AlertTriangle size={12}/> Check-out must be after Check-in.
                </p>
            )}
            {isValidDates && roomBasePrice !== null && (
                 <p className="text-xs text-indigo-600 mt-2 bg-indigo-50 p-2 rounded border border-indigo-100 inline-block">
                    {nights} Nights x ${roomBasePrice}/night = <span className="font-bold">${roomCost}</span>
                 </p>
            )}
          </div>

          <hr className="border-gray-100 mb-6" />

          {/* Upsells Section */}
          <h4 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-4">Upsells & Services</h4>
          
          <div className="space-y-3">
            <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${extras.includes('Breakfast') ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}>
              <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${extras.includes('Breakfast') ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300'}`}>
                {extras.includes('Breakfast') && <Check size={14} />}
              </div>
              <input type="checkbox" className="hidden" onChange={() => handleToggle('Breakfast')} checked={extras.includes('Breakfast')} />
              <div className="flex-1 flex justify-between items-center">
                <span className="font-medium text-slate-700 flex items-center gap-2"><Coffee size={16} /> Breakfast</span>
                <span className="text-indigo-600 font-bold">+$15</span>
              </div>
            </label>

            <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${extras.includes('Spa Package') ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}>
               <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${extras.includes('Spa Package') ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300'}`}>
                {extras.includes('Spa Package') && <Check size={14} />}
              </div>
              <input type="checkbox" className="hidden" onChange={() => handleToggle('Spa Package')} checked={extras.includes('Spa Package')} />
              <div className="flex-1 flex justify-between items-center">
                <span className="font-medium text-slate-700 flex items-center gap-2"><Droplets size={16} /> Spa Access</span>
                <span className="text-indigo-600 font-bold">+$50</span>
              </div>
            </label>

            <label className={`flex items-center p-4 border rounded-xl cursor-pointer transition-all ${extras.includes('Late Checkout') ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-200 hover:border-gray-300'}`}>
               <div className={`w-5 h-5 rounded border flex items-center justify-center mr-3 ${extras.includes('Late Checkout') ? 'bg-indigo-500 border-indigo-500 text-white' : 'border-gray-300'}`}>
                {extras.includes('Late Checkout') && <Check size={14} />}
              </div>
              <input type="checkbox" className="hidden" onChange={() => handleToggle('Late Checkout')} checked={extras.includes('Late Checkout')} />
              <div className="flex-1 flex justify-between items-center">
                <span className="font-medium text-slate-700 flex items-center gap-2"><Clock size={16} /> Late Checkout</span>
                <span className="text-indigo-600 font-bold">+$30</span>
              </div>
            </label>
          </div>

          {/* Footer & Total */}
          <div className="mt-8 pt-6 border-t border-gray-100 flex justify-between items-center">
            <div>
              <p className="text-xs text-gray-500 uppercase font-semibold">Total Revenue</p>
              <div className="flex items-baseline gap-2">
                <p className="text-2xl font-bold text-slate-800">${total}</p>
                {extrasCost > 0 && <span className="text-xs text-gray-400">(${extrasCost} extras)</span>}
              </div>
            </div>
            <button 
              onClick={handleSave}
              disabled={loading || !isValidDates}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-lg font-medium transition-colors shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Saving...' : 'Update Booking'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};