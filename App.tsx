import React, { useState, useEffect } from 'react';
import { LayoutDashboard, BedDouble, Users, CreditCard, LogOut, Bell } from 'lucide-react';
import { Dashboard } from './components/Dashboard';
import { RoomGrid } from './components/RoomGrid';
import { GuestCRM } from './components/GuestCRM';
import { Services } from './components/Services';
import { seedDatabase } from './utils/seedData';
import { collection, onSnapshot, query, orderBy, limit } from 'firebase/firestore';
import { db } from './firebaseConfig';
import { SystemLog } from './types';

function App() {
  const [currentView, setCurrentView] = useState('dashboard');
  const [logs, setLogs] = useState<SystemLog[]>([]);

  useEffect(() => {
    // Run silent seed on mount
    seedDatabase();

    // Listen for live system logs (Demo feed)
    const q = query(collection(db, "systemLogs"), orderBy("timestamp", "desc"), limit(5));
    const unsub = onSnapshot(q, (snap) => {
        const newLogs: SystemLog[] = [];
        snap.forEach(d => newLogs.push(d.data() as SystemLog));
        setLogs(newLogs);
    });
    return () => unsub();
  }, []);

  const renderContent = () => {
    switch (currentView) {
      case 'dashboard': return <Dashboard />;
      case 'rooms': return <RoomGrid />;
      case 'guests': return <GuestCRM />;
      case 'services': return <Services />;
      default: return <Dashboard />;
    }
  };

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col shadow-2xl z-20">
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-500 rounded-lg flex items-center justify-center">
            <span className="font-bold text-white text-lg">N</span>
          </div>
          <h1 className="text-xl font-bold text-white tracking-tight">NexusPMS</h1>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto hide-scrollbar">
          <button 
            onClick={() => setCurrentView('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentView === 'dashboard' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}
          >
            <LayoutDashboard size={20} />
            <span className="font-medium">Dashboard</span>
          </button>
          
          <button 
            onClick={() => setCurrentView('rooms')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentView === 'rooms' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}
          >
            <BedDouble size={20} />
            <span className="font-medium">Rooms</span>
          </button>
          
          <button 
            onClick={() => setCurrentView('guests')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentView === 'guests' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}
          >
            <Users size={20} />
            <span className="font-medium">Guests</span>
          </button>
          
          <button 
            onClick={() => setCurrentView('services')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all ${currentView === 'services' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-900/50' : 'hover:bg-slate-800 hover:text-white'}`}
          >
            <CreditCard size={20} />
            <span className="font-medium">Services</span>
          </button>
        </nav>

        {/* Live Feed Widget in Sidebar */}
        <div className="p-4 border-t border-slate-800">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                Live Activity
            </div>
            <div className="space-y-3">
                {logs.length > 0 ? logs.map((log, i) => (
                    <div key={i} className="text-xs text-slate-400 border-l-2 border-slate-700 pl-3">
                        <p className="text-white font-medium">{log.event}</p>
                        <p className="text-slate-500 truncate">{log.details}</p>
                    </div>
                )) : (
                    <p className="text-xs text-slate-600">No recent activity.</p>
                )}
            </div>
        </div>

        <div className="p-4 border-t border-slate-800">
          <button className="flex items-center gap-2 text-sm text-slate-400 hover:text-white transition-colors">
            <LogOut size={16} />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col h-full overflow-hidden relative">
        {/* Header */}
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-8 shadow-sm z-10">
          <h2 className="text-lg font-semibold text-slate-800 capitalize">{currentView}</h2>
          <div className="flex items-center gap-4">
            <button className="p-2 text-gray-400 hover:bg-gray-100 rounded-full relative">
              <Bell size={20} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
            </button>
            <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
              <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xs">
                A
              </div>
              <div className="text-sm">
                <p className="font-medium text-slate-700">Admin User</p>
                <p className="text-xs text-gray-500">Property Manager</p>
              </div>
            </div>
          </div>
        </header>

        {/* Scrollable Content Area */}
        <div className="flex-1 overflow-auto p-8 bg-gray-50 hide-scrollbar">
          <div className="max-w-7xl mx-auto animate-fade-in">
            {renderContent()}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;