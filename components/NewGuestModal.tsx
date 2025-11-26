import React, { useState } from 'react';
import { X, User, Mail, Phone, Star, ShieldCheck } from 'lucide-react';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../firebaseConfig';

interface NewGuestModalProps {
  onClose: () => void;
  onSuccess?: (guestId: string) => void;
}

export const NewGuestModal: React.FC<NewGuestModalProps> = ({ onClose, onSuccess }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [preferences, setPreferences] = useState('');
  const [vipStatus, setVipStatus] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSave = async () => {
    if (!fullName || !email) return;
    setLoading(true);
    try {
      const docRef = await addDoc(collection(db, 'guests'), {
        fullName,
        email,
        phone,
        preferences,
        vipStatus,
        totalStays: 0,
        lastVisit: new Date().toISOString().split('T')[0]
      });

      // Log event
      await addDoc(collection(db, 'systemLogs'), {
        event: 'New Guest Registered',
        details: `Guest: ${fullName} (${vipStatus ? 'VIP' : 'Standard'})`,
        timestamp: Timestamp.now()
      });

      if (onSuccess) {
          onSuccess(docRef.id);
      }
      onClose();
    } catch (e) {
      console.error("Error creating guest", e);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center z-[60]">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden animate-fade-in-up border border-gray-100">
        <div className="bg-slate-900 text-white p-5 flex justify-between items-center">
          <h3 className="text-lg font-bold flex items-center gap-2"><User size={20} /> Add New Guest</h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white transition-colors"><X size={20} /></button>
        </div>

        <div className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Full Name</label>
            <div className="relative">
              <User className="absolute left-3 top-2.5 text-gray-400" size={16} />
              <input
                type="text"
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-gray-50 focus:bg-white transition-all text-sm"
                placeholder="e.g. Alice Wonderland"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <input
                  type="email"
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-gray-50 focus:bg-white transition-all text-sm"
                  placeholder="name@email.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Phone</label>
              <div className="relative">
                <Phone className="absolute left-3 top-2.5 text-gray-400" size={16} />
                <input
                  type="text"
                  className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-gray-50 focus:bg-white transition-all text-sm"
                  placeholder="+1 555..."
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-500 uppercase tracking-wide mb-1">Preferences</label>
            <div className="relative">
              <ShieldCheck className="absolute left-3 top-3 text-gray-400" size={16} />
              <textarea
                className="w-full pl-9 pr-3 py-2 border border-gray-200 rounded-lg focus:ring-2 focus:ring-indigo-500 bg-gray-50 focus:bg-white transition-all text-sm h-20 resize-none"
                placeholder="Allergies, Room requests..."
                value={preferences}
                onChange={e => setPreferences(e.target.value)}
              />
            </div>
          </div>

          <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
            <input 
                type="checkbox" 
                className="w-4 h-4 text-indigo-600 rounded focus:ring-indigo-500"
                checked={vipStatus}
                onChange={e => setVipStatus(e.target.checked)}
            />
            <span className="flex-1 text-sm font-medium text-slate-700">Mark as VIP Guest</span>
            <Star size={16} className={vipStatus ? "text-amber-500 fill-amber-500" : "text-gray-300"} />
          </label>

          <div className="pt-2">
            <button
              onClick={handleSave}
              disabled={!fullName || !email || loading}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-2.5 rounded-lg font-medium shadow-lg shadow-indigo-200 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {loading ? 'Creating Profile...' : 'Create Guest Profile'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};