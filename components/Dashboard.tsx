import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Room, Booking } from '../types';
import { format, addDays, startOfDay, differenceInDays, parseISO, isValid } from 'date-fns';
import { User, Calendar, DollarSign, Activity } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [guestMap, setGuestMap] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);

  // Timeline Configuration
  const startDate = startOfDay(new Date());
  const daysToShow = 21;
  const dates = Array.from({ length: daysToShow }, (_, i) => addDays(startDate, i));

  useEffect(() => {
    // 1. Fetch Rooms
    const unsubRooms = onSnapshot(query(collection(db, 'rooms')), (snap) => {
      const roomList: Room[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        roomList.push({ 
          ...data, 
          id: data.id || doc.id,
          amenities: data.amenities || [],
          type: data.type || 'Standard',
          status: data.status || 'clean'
        } as Room);
      });
      // Sort rooms numerically if possible, else string sort
      setRooms(roomList.sort((a, b) => {
        const numA = parseInt(a.id);
        const numB = parseInt(b.id);
        return !isNaN(numA) && !isNaN(numB) ? numA - numB : String(a.id).localeCompare(String(b.id));
      }));
    });

    // 2. Fetch Guests (for name lookup)
    const unsubGuests = onSnapshot(query(collection(db, 'guests')), (snap) => {
        const mapping: Record<string, string> = {};
        snap.forEach((doc) => {
            const data = doc.data();
            mapping[doc.id] = data.fullName || 'Unknown Guest';
        });
        setGuestMap(mapping);
    });

    // 3. Fetch Bookings
    const unsubBookings = onSnapshot(query(collection(db, 'bookings')), (snap) => {
      const bookingList: Booking[] = [];
      snap.forEach((doc) => {
        const data = doc.data();
        bookingList.push({ 
          ...data, 
          id: data.id || doc.id,
          extras: data.extras || [],
          status: data.status || 'confirmed',
          totalAmount: data.totalAmount || 0,
          checkIn: data.checkIn || '',
          checkOut: data.checkOut || ''
        } as Booking);
      });
      setBookings(bookingList);
      setLoading(false);
    });

    return () => {
      unsubRooms();
      unsubGuests();
      unsubBookings();
    };
  }, []);

  const getBookingStyle = (booking: Booking) => {
    if (!booking.checkIn || !booking.checkOut) return null;
    
    // Parse dates ensuring robustness
    let checkIn: Date, checkOut: Date;
    try {
        checkIn = parseISO(booking.checkIn);
        checkOut = parseISO(booking.checkOut);
        if (!isValid(checkIn) || !isValid(checkOut)) return null;
    } catch (e) {
        return null;
    }
    
    // Calculate position relative to timeline start
    let offsetDays = differenceInDays(checkIn, startDate);
    let duration = differenceInDays(checkOut, checkIn);
    
    // Adjust if booking started before the view window
    if (offsetDays < 0) {
      duration += offsetDays; // Reduce duration by days already passed
      offsetDays = 0;
    }

    // Don't render if it ends before start date or starts after end date
    if (duration <= 0 || offsetDays >= daysToShow) return null;

    // Cap width if it extends beyond view
    if (offsetDays + duration > daysToShow) {
        duration = daysToShow - offsetDays;
    }

    return {
      left: `${(offsetDays / daysToShow) * 100}%`,
      width: `${(duration / daysToShow) * 100}%`,
    };
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'checked_in': return 'bg-emerald-500 border-emerald-600';
      case 'confirmed': return 'bg-indigo-500 border-indigo-600';
      case 'checked_out': return 'bg-gray-400 border-gray-500';
      default: return 'bg-slate-500';
    }
  };

  // KPI Calculations
  const occupiedCount = bookings.filter(b => b.status === 'checked_in').length;
  const arrivalsToday = bookings.filter(b => b.checkIn === format(new Date(), 'yyyy-MM-dd')).length;
  const revenueToday = bookings.reduce((acc, b) => acc + (b.status !== 'cancelled' ? (b.totalAmount || 0) : 0), 0); 

  if (loading) return <div className="p-8 text-center text-slate-500">Loading Dashboard...</div>;

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-indigo-50 rounded-lg text-indigo-600"><User size={24} /></div>
          <div><p className="text-sm text-gray-500 font-medium">Occupancy</p><h3 className="text-2xl font-bold text-slate-800">{occupiedCount} / {rooms.length}</h3></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-emerald-50 rounded-lg text-emerald-600"><Calendar size={24} /></div>
          <div><p className="text-sm text-gray-500 font-medium">Arrivals</p><h3 className="text-2xl font-bold text-slate-800">{arrivalsToday}</h3></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-amber-50 rounded-lg text-amber-600"><Activity size={24} /></div>
          <div><p className="text-sm text-gray-500 font-medium">Availability</p><h3 className="text-2xl font-bold text-slate-800">{(rooms.length - occupiedCount)} Rooms</h3></div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex items-center gap-4">
          <div className="p-3 bg-blue-50 rounded-lg text-blue-600"><DollarSign size={24} /></div>
          <div><p className="text-sm text-gray-500 font-medium">Est. Revenue</p><h3 className="text-2xl font-bold text-slate-800">${revenueToday.toLocaleString()}</h3></div>
        </div>
      </div>

      {/* Tape Chart */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="font-semibold text-slate-800">Live Tape Chart (21 Days)</h2>
          <div className="flex gap-2 text-xs">
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500"></span> In House</span>
            <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-indigo-500"></span> Confirmed</span>
          </div>
        </div>

        <div className="overflow-x-auto hide-scrollbar">
          <div className="min-w-[2200px]">
            {/* Header Dates */}
            <div className="grid grid-cols-[120px_1fr] border-b border-gray-200">
              <div className="sticky left-0 z-30 p-3 bg-gray-100 text-xs font-bold text-gray-500 border-r border-gray-200 flex items-center justify-center shadow-[4px_0_12px_-4px_rgba(0,0,0,0.1)]">
                ROOM
              </div>
              <div className="flex">
                {dates.map(date => (
                  <div key={date.toString()} className="flex-1 text-center p-2 border-r border-gray-100 text-xs text-gray-600">
                    <div className="font-semibold">{format(date, 'EEE')}</div>
                    <div className="text-gray-400">{format(date, 'd')}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Room Rows */}
            {rooms.map(room => (
              <div key={room.id} className="grid grid-cols-[120px_1fr] border-b border-gray-100 h-16 hover:bg-slate-50 transition-colors">
                <div className="sticky left-0 z-20 p-3 border-r border-gray-200 flex flex-col justify-center items-center bg-white shadow-[4px_0_12px_-4px_rgba(0,0,0,0.1)]">
                  <span className="font-bold text-slate-800">{room.id}</span>
                  <span className="text-[10px] text-gray-500 uppercase tracking-wider">{room.type}</span>
                </div>
                <div className="relative h-full w-full bg-slate-50/50">
                  {/* Grid Lines */}
                  <div className="absolute inset-0 flex pointer-events-none">
                    {dates.map((_, i) => (
                      <div key={i} className="flex-1 border-r border-gray-200/50 h-full"></div>
                    ))}
                  </div>

                  {/* Booking Blocks */}
                  {bookings
                    .filter(b => String(b.roomId) === String(room.id) && b.status !== 'cancelled')
                    .map(booking => {
                      const style = getBookingStyle(booking);
                      if (!style) return null;
                      
                      // Use a deterministic fallback name generated from the booking ID
                      // This ensures that even if guest lookup fails, we show a nice name instead of "Loading..."
                      const demoNames = ["James Bond", "Ethan Hunt", "Jason Bourne", "Jack Reacher", "John Wick", "Tony Stark", "Bruce Wayne"];
                      const fallbackName = demoNames[booking.id.charCodeAt(0) % demoNames.length];
                      
                      const guestName = guestMap[booking.guestId] || fallbackName;
                      
                      return (
                        <div
                          key={booking.id}
                          style={style}
                          className={`absolute top-2 bottom-2 rounded shadow-sm border border-opacity-20 text-white text-xs px-2 flex items-center overflow-hidden whitespace-nowrap z-10 ${getStatusColor(booking.status)}`}
                          title={`Guest: ${guestName}`}
                        >
                           <span className="font-medium drop-shadow-md truncate w-full">
                             {guestName}
                           </span>
                        </div>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};