import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, getDocs, doc, updateDoc, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Booking, Guest } from '../types';
import { BookingModal } from './BookingModal';
import { NewBookingModal } from './NewBookingModal';
import { Edit, User, Calendar, Plus, BedDouble, Ban, AlertTriangle, Filter } from 'lucide-react';

export const Services: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showNewBooking, setShowNewBooking] = useState(false);
  
  // State for filtering
  const [roomTypes, setRoomTypes] = useState<string[]>([]);
  const [selectedRoomType, setSelectedRoomType] = useState('All');
  
  // State for cancellation confirmation modal
  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null);
  const [cancelLoading, setCancelLoading] = useState(false);

  useEffect(() => {
    // 1. Listen for bookings
    const q = query(collection(db, 'bookings'));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const bookingList: Booking[] = [];
      
      const guestCache: Record<string, string> = {};
      const roomCache: Record<string, string> = {};
      const uniqueRoomTypes = new Set<string>();
      
      // Fetch Guests
      try {
        const guestsRef = collection(db, 'guests');
        const guestsSnap = await getDocs(guestsRef);
        guestsSnap.forEach(g => {
            const gData = g.data();
            const gId = g.id; // Always use doc.id
            guestCache[gId] = (gData as Guest).fullName;
        });
      } catch (error) {
          console.error("Error fetching guests for mapping", error);
      }

      // Fetch Rooms for Type mapping and Filter options
      try {
        const roomsRef = collection(db, 'rooms');
        const roomsSnap = await getDocs(roomsRef);
        roomsSnap.forEach(r => {
            const rData = r.data();
            const rId = r.id; // Always use doc.id
            const type = rData.type || 'Standard';
            roomCache[rId] = type;
            uniqueRoomTypes.add(type);
        });
        setRoomTypes(Array.from(uniqueRoomTypes).sort());
      } catch (error) {
          console.error("Error fetching rooms for mapping", error);
      }

      for (const d of snapshot.docs) {
        const data = d.data();
        const b = { 
          ...data, 
          // CRITICAL FIX: Always use the Firestore document ID (d.id) as the source of truth.
          id: d.id, 
          extras: data.extras || [], // Safety default for array
          totalAmount: data.totalAmount || 0,
          status: data.status || 'confirmed',
          checkIn: data.checkIn || '',
          checkOut: data.checkOut || ''
        } as Booking;
        
        bookingList.push(b);
      }

      const enriched = bookingList.map(b => ({
          ...b,
          guestName: guestCache[b.guestId] || 'Unknown Guest',
          roomType: roomCache[b.roomId] || 'Standard'
      }));

      // Robust sorting handling invalid dates
      setBookings(enriched.sort((a, b) => {
          const timeA = a.checkIn ? new Date(a.checkIn).getTime() : 0;
          const timeB = b.checkIn ? new Date(b.checkIn).getTime() : 0;
          return timeA - timeB;
      }));
    });

    return () => unsubscribe();
  }, []);

  const initiateCancel = (booking: Booking, e: React.MouseEvent) => {
      e.stopPropagation();
      setBookingToCancel(booking);
  };

  const proceedCancel = async () => {
      if (!bookingToCancel) return;
      setCancelLoading(true);

      try {
          const bookingRef = doc(db, 'bookings', bookingToCancel.id);
          await updateDoc(bookingRef, { status: 'cancelled' });

          await addDoc(collection(db, 'systemLogs'), {
              event: 'Booking Cancelled',
              details: `Reservation #${bookingToCancel.id} cancelled by admin.`,
              timestamp: Timestamp.now()
          });
          
          setBookingToCancel(null);
      } catch (err) {
          console.error("Error cancelling booking", err);
          alert("Failed to cancel booking. Please try again.");
      } finally {
          setCancelLoading(false);
      }
  };

  const filteredBookings = bookings.filter(b => {
    if (selectedRoomType === 'All') return true;
    return b.roomType === selectedRoomType;
  });

  const filteredRevenue = filteredBookings
    .filter(b => b.status !== 'cancelled')
    .reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Bookings & Upsells</h2>
        <div className="flex flex-wrap items-center gap-3">
            {/* Filter Dropdown */}
            <div className="relative">
                <Filter className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <select
                    value={selectedRoomType}
                    onChange={(e) => setSelectedRoomType(e.target.value)}
                    className="pl-9 pr-8 py-2 border border-gray-200 rounded-lg text-sm font-medium text-slate-700 bg-white focus:ring-2 focus:ring-indigo-500 outline-none appearance-none cursor-pointer hover:border-gray-300 transition-colors shadow-sm"
                >
                    <option value="All">All Room Types</option>
                    {roomTypes.map(type => (
                        <option key={type} value={type}>{type}</option>
                    ))}
                </select>
                {/* Custom arrow styling would go here, but native select arrow is fine for now */}
            </div>

            <button 
                onClick={() => setShowNewBooking(true)}
                className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium text-sm transition-colors shadow-sm"
            >
                <Plus size={16} /> New Reservation
            </button>
            <div className="bg-indigo-50 text-indigo-700 px-4 py-2 rounded-lg font-medium text-sm border border-indigo-100 whitespace-nowrap">
                Revenue: ${filteredRevenue.toLocaleString()}
            </div>
        </div>
      </div>

      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 uppercase tracking-wider text-xs">
              <tr>
                <th className="px-6 py-4 font-semibold">Booking ID</th>
                <th className="px-6 py-4 font-semibold">Guest</th>
                <th className="px-6 py-4 font-semibold">Room</th>
                <th className="px-6 py-4 font-semibold">Dates</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold">Add-ons</th>
                <th className="px-6 py-4 font-semibold">Total</th>
                <th className="px-6 py-4 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filteredBookings.length > 0 ? filteredBookings.map((booking) => (
                <tr key={booking.id} className={`transition-colors ${booking.status === 'cancelled' ? 'bg-gray-50 opacity-60' : 'hover:bg-slate-50'}`}>
                  <td className="px-6 py-4 font-medium text-slate-700">
                      <span title={booking.id}>#{booking.id.substring(0, 8)}...</span>
                  </td>
                  <td className="px-6 py-4 text-slate-800 font-semibold">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-200 flex items-center justify-center text-xs text-slate-500 shrink-0"><User size={12}/></div>
                      <span className="truncate max-w-[150px]">{booking.guestName}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                      <div className="flex items-start gap-2">
                          <BedDouble size={16} className="text-gray-400 mt-0.5 shrink-0" />
                          <div>
                              <p className="font-bold text-slate-700 leading-none">#{booking.roomId}</p>
                              <p className="text-xs text-gray-500 mt-1">{booking.roomType}</p>
                          </div>
                      </div>
                  </td>
                  <td className="px-6 py-4 text-gray-500">
                      <div className="flex items-center gap-2">
                          <Calendar size={14} className="text-gray-400 shrink-0"/>
                          <div className="flex flex-col xl:flex-row xl:gap-1">
                            <span className="whitespace-nowrap">{booking.checkIn}</span> 
                            <span className="text-gray-300 hidden xl:inline">→</span> 
                            <span className="whitespace-nowrap">{booking.checkOut}</span>
                          </div>
                      </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 rounded-full text-xs font-bold uppercase whitespace-nowrap ${
                      booking.status === 'confirmed' ? 'bg-indigo-100 text-indigo-700' :
                      booking.status === 'checked_in' ? 'bg-emerald-100 text-emerald-700' :
                      booking.status === 'checked_out' ? 'bg-gray-100 text-gray-600' : 'bg-red-50 text-red-600'
                    }`}>
                      {booking.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {(booking.extras || []).length > 0 ? (
                      <div className="flex flex-wrap gap-1 max-w-[200px]">
                        {booking.extras.map((extra, i) => (
                          <span key={i} className="bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded text-[10px] font-medium whitespace-nowrap">
                            {extra}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-gray-400 italic text-xs">None</span>
                    )}
                  </td>
                  <td className="px-6 py-4 font-bold text-slate-700">${booking.totalAmount}</td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <button 
                          onClick={(e) => {
                              e.stopPropagation();
                              setSelectedBooking(booking);
                          }}
                          disabled={booking.status === 'cancelled'}
                          className="text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 p-2 rounded transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Edit Booking"
                      >
                          <Edit size={16} />
                      </button>
                      {booking.status !== 'cancelled' && (
                          <button 
                              onClick={(e) => initiateCancel(booking, e)}
                              className="text-red-500 hover:text-red-700 hover:bg-red-50 p-2 rounded transition-colors"
                              title="Cancel Booking"
                          >
                              <Ban size={16} />
                          </button>
                      )}
                    </div>
                  </td>
                </tr>
              )) : (
                <tr>
                  <td colSpan={8} className="px-6 py-12 text-center text-gray-500">
                    No bookings found matching filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {selectedBooking && (
        <BookingModal 
          booking={selectedBooking} 
          onClose={() => setSelectedBooking(null)} 
        />
      )}

      {showNewBooking && (
          <NewBookingModal onClose={() => setShowNewBooking(false)} />
      )}

      {/* Confirmation Dialog for Cancellation */}
      {bookingToCancel && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-[60] animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden transform transition-all scale-100">
            <div className="p-6 text-center">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="text-red-600" size={24} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Cancel Booking?</h3>
              <p className="text-slate-600 text-sm mb-6">
                Are you sure you want to cancel the booking for <span className="font-bold text-slate-800">{bookingToCancel.guestName || 'this guest'}</span>?
                <br/>This action can be tracked in logs.
              </p>
              
              <div className="flex gap-3 justify-center">
                <button 
                  onClick={() => setBookingToCancel(null)}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-slate-700 font-medium hover:bg-gray-50 transition-colors"
                >
                  No, Keep
                </button>
                <button 
                  onClick={proceedCancel}
                  disabled={cancelLoading}
                  className="px-5 py-2.5 rounded-xl bg-red-600 text-white font-medium hover:bg-red-700 transition-colors shadow-lg shadow-red-100 flex items-center gap-2"
                >
                  {cancelLoading ? 'Cancelling...' : 'Yes, Cancel'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};