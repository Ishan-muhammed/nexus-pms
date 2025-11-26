import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, query, orderBy, where } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Guest, Booking } from '../types';
import { Search, Star, Phone, Mail, Clock, ShieldCheck, Plus, UserPlus, History, BedDouble, Calendar } from 'lucide-react';
import { NewGuestModal } from './NewGuestModal';

export const GuestCRM: React.FC = () => {
  const [guests, setGuests] = useState<Guest[]>([]);
  const [selectedGuest, setSelectedGuest] = useState<Guest | null>(null);
  const [guestBookings, setGuestBookings] = useState<Booking[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [showNewGuestModal, setShowNewGuestModal] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'guests'), orderBy('totalStays', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const guestList: Guest[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        guestList.push({ 
          ...data, 
          id: data.id || doc.id,
          fullName: data.fullName || '',
          email: data.email || '' 
        } as Guest);
      });
      setGuests(guestList);
    });
    return () => unsubscribe();
  }, []);

  // Fetch bookings for selected guest
  useEffect(() => {
    if (!selectedGuest) {
        setGuestBookings([]);
        return;
    }

    const q = query(collection(db, 'bookings'), where('guestId', '==', selectedGuest.id));
    const unsubscribe = onSnapshot(q, (snapshot) => {
        const bookings: Booking[] = [];
        snapshot.forEach((doc) => {
            const data = doc.data();
            bookings.push({
                ...data,
                id: doc.id,
                roomId: data.roomId || '?',
                status: data.status || 'confirmed',
                totalAmount: data.totalAmount || 0,
                checkIn: data.checkIn || '',
                checkOut: data.checkOut || ''
            } as Booking);
        });
        
        // Sort descending by checkIn date
        bookings.sort((a, b) => {
            const dateA = new Date(a.checkIn).getTime();
            const dateB = new Date(b.checkIn).getTime();
            return dateB - dateA;
        });

        setGuestBookings(bookings);
    });

    return () => unsubscribe();
  }, [selectedGuest]);

  const filteredGuests = guests.filter(g => 
    (g.fullName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (g.email || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6">
      {/* List Section */}
      <div className="w-1/3 flex flex-col bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-gray-200 space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-xl font-bold text-slate-800">Guest Directory</h2>
            <button 
                onClick={() => setShowNewGuestModal(true)}
                className="bg-indigo-600 hover:bg-indigo-700 text-white p-2 rounded-lg transition-colors shadow-sm"
                title="Add New Guest"
            >
                <Plus size={20} />
            </button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Search name or email..."
              className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto hide-scrollbar">
          {filteredGuests.map(guest => (
            <div
              key={guest.id}
              onClick={() => setSelectedGuest(guest)}
              className={`p-4 border-b border-gray-100 cursor-pointer hover:bg-gray-50 transition-colors ${selectedGuest?.id === guest.id ? 'bg-indigo-50 border-l-4 border-l-indigo-500' : ''}`}
            >
              <div className="flex justify-between items-start">
                <h3 className="font-semibold text-slate-800">{guest.fullName}</h3>
                {guest.vipStatus && <Star size={16} className="text-amber-500 fill-amber-500" />}
              </div>
              <p className="text-sm text-gray-500">{guest.email}</p>
              <div className="mt-2 flex gap-2 text-xs">
                <span className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{guest.totalStays} Stays</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Detail Section */}
      <div className="flex-1 bg-white border border-gray-200 rounded-xl shadow-sm p-8 overflow-hidden">
        {selectedGuest ? (
          <div className="h-full flex flex-col">
            <div className="flex justify-between items-start border-b border-gray-100 pb-6 mb-6 shrink-0">
              <div>
                <div className="flex items-center gap-3 mb-2">
                    <h2 className="text-3xl font-bold text-slate-900">{selectedGuest.fullName}</h2>
                    {selectedGuest.vipStatus && (
                        <span className="bg-amber-100 text-amber-700 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
                            <Star size={12} fill="currentColor" /> VIP
                        </span>
                    )}
                </div>
                <div className="flex gap-4 text-gray-500">
                    <div className="flex items-center gap-1"><Mail size={16}/> {selectedGuest.email}</div>
                    <div className="flex items-center gap-1"><Phone size={16}/> {selectedGuest.phone}</div>
                </div>
              </div>
              <div className="text-right">
                  <p className="text-sm text-gray-500">Last Visit</p>
                  <p className="font-medium text-slate-800">{selectedGuest.lastVisit}</p>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto hide-scrollbar pr-2">
                <div className="grid grid-cols-2 gap-8 mb-8">
                    <div className="bg-indigo-50/50 p-6 rounded-xl border border-indigo-100">
                        <h4 className="text-indigo-900 font-semibold flex items-center gap-2 mb-3">
                            <ShieldCheck size={20} /> Preferences
                        </h4>
                        <p className="text-slate-700 italic">"{selectedGuest.preferences || 'No specific preferences recorded.'}"</p>
                    </div>
                    <div className="bg-emerald-50/50 p-6 rounded-xl border border-emerald-100">
                        <h4 className="text-emerald-900 font-semibold flex items-center gap-2 mb-3">
                            <Clock size={20} /> Overview
                        </h4>
                        <p className="text-slate-700">Total Stays: <span className="font-bold">{selectedGuest.totalStays}</span></p>
                        <p className="text-slate-700 text-sm mt-1">This guest is a {selectedGuest.vipStatus ? 'high-value VIP' : 'standard'} customer.</p>
                    </div>
                </div>

                <div className="mb-6">
                    <h4 className="text-slate-800 font-bold mb-4 flex items-center gap-2">
                        <History size={18} className="text-indigo-600" /> Booking History
                    </h4>
                    {guestBookings.length > 0 ? (
                        <div className="space-y-3">
                            {guestBookings.map(booking => (
                                <div key={booking.id} className="flex items-center justify-between p-4 border border-gray-100 rounded-xl bg-gray-50 hover:bg-white hover:shadow-sm transition-all">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 rounded-full bg-white border border-gray-200 flex items-center justify-center text-slate-500 font-bold text-xs shadow-sm">
                                            {booking.roomId}
                                        </div>
                                        <div>
                                            <div className="flex items-center gap-2 text-sm text-slate-800 font-medium">
                                                <Calendar size={14} className="text-gray-400" />
                                                {booking.checkIn} <span className="text-gray-400">→</span> {booking.checkOut}
                                            </div>
                                            <div className="text-xs text-gray-400 mt-0.5">ID: #{booking.id.substring(0, 8)}</div>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-4">
                                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                                            booking.status === 'confirmed' ? 'bg-indigo-100 text-indigo-700' :
                                            booking.status === 'checked_in' ? 'bg-emerald-100 text-emerald-700' :
                                            booking.status === 'cancelled' ? 'bg-red-50 text-red-600' :
                                            'bg-gray-200 text-gray-600'
                                        }`}>
                                            {booking.status.replace('_', ' ')}
                                        </span>
                                        <span className="font-bold text-slate-700 min-w-[60px] text-right">
                                            ${booking.totalAmount}
                                        </span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <div className="text-center py-8 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                            <p className="text-gray-400 text-sm">No booking history found for this guest.</p>
                        </div>
                    )}
                </div>
            </div>
            
            <div className="mt-auto pt-6 border-t border-gray-100 text-center shrink-0">
                <p className="text-sm text-gray-400">AI Context: System automatically tracks preferences and visit history.</p>
            </div>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-gray-400">
            <UserPlus size={48} className="mb-4 opacity-20" />
            <p className="text-lg font-medium">Select a guest to view details</p>
            <p className="text-sm opacity-70">or click + to add a new guest</p>
          </div>
        )}
      </div>

      {showNewGuestModal && (
          <NewGuestModal onClose={() => setShowNewGuestModal(false)} />
      )}
    </div>
  );
};