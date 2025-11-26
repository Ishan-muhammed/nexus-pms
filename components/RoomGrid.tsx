import React, { useEffect, useState } from 'react';
import { collection, onSnapshot, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { db } from '../firebaseConfig';
import { Room } from '../types';
import { CheckCircle, AlertTriangle, XCircle, PenTool } from 'lucide-react';

export const RoomGrid: React.FC = () => {
  const [rooms, setRooms] = useState<Room[]>([]);

  useEffect(() => {
    const q = query(collection(db, 'rooms'), orderBy('id'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const roomData: Room[] = [];
      snapshot.forEach((doc) => {
        const data = doc.data();
        roomData.push({ 
          ...data, 
          id: data.id || doc.id,
          amenities: data.amenities || [] // Safe default
        } as Room);
      });
      setRooms(roomData);
    });
    return () => unsubscribe();
  }, []);

  const toggleStatus = async (room: Room) => {
    const roomRef = doc(db, 'rooms', room.id);
    let newStatus = room.status;
    
    if (room.status === 'clean') newStatus = 'dirty';
    else if (room.status === 'dirty') newStatus = 'clean';
    
    // Simple cycle for demo purposes, UI could be more complex
    await updateDoc(roomRef, { status: newStatus });
  };

  const setMaintenance = async (room: Room) => {
      const roomRef = doc(db, 'rooms', room.id);
      const newStatus = room.status === 'maintenance' ? 'clean' : 'maintenance';
      await updateDoc(roomRef, { status: newStatus });
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'clean': return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'dirty': return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'occupied': return 'bg-indigo-100 text-indigo-800 border-indigo-200';
      case 'maintenance': return 'bg-red-100 text-red-800 border-red-200';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Room Management</h2>
        <div className="flex gap-4">
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-emerald-500"></div><span className="text-sm text-gray-600">Clean</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-amber-500"></div><span className="text-sm text-gray-600">Dirty</span></div>
            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div><span className="text-sm text-gray-600">Maintenance</span></div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
        {rooms.map((room) => (
          <div key={room.id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden flex flex-col hover:shadow-md transition-shadow">
            <div className="p-4 flex justify-between items-start">
              <div>
                <h3 className="text-3xl font-bold text-slate-800">{room.id}</h3>
                <p className="text-xs text-gray-500 font-medium uppercase mt-1">{room.type}</p>
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-bold border ${getStatusColor(room.status)} capitalize`}>
                {room.status}
              </span>
            </div>
            
            <div className="px-4 py-2 border-t border-b border-gray-50 bg-gray-50/50 text-xs text-gray-500 space-y-1">
                {(room.amenities || []).slice(0, 2).map(a => <div key={a}>• {a}</div>)}
            </div>

            <div className="mt-auto p-3 bg-gray-50 flex gap-2">
              <button
                onClick={() => toggleStatus(room)}
                disabled={room.status === 'occupied' || room.status === 'maintenance'}
                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors flex justify-center items-center gap-2 
                  ${room.status === 'clean' 
                    ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' 
                    : 'bg-emerald-100 text-emerald-700 hover:bg-emerald-200'}
                   disabled:opacity-50 disabled:cursor-not-allowed`}
              >
                {room.status === 'clean' ? 'Mark Dirty' : 'Mark Clean'}
              </button>
               <button
                onClick={() => setMaintenance(room)}
                className={`p-2 rounded-lg transition-colors ${room.status === 'maintenance' ? 'bg-slate-200 text-slate-700' : 'bg-red-50 text-red-600 hover:bg-red-100'}`}
                title="Toggle Maintenance"
              >
                <PenTool size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};