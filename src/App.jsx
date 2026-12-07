import React, { useState } from 'react';
import { Truck, LayoutDashboard } from 'lucide-react';
import EonmovDriverApp from './components/DriverApp.jsx';
import AdminControlConsole from './components/AdminControlConsole.jsx';

export default function App() {
  const [activePortal, setActivePortal] = useState('admin'); // 'admin' or 'driver'

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Top Portal Switcher Bar */}
      <nav className="sticky top-0 z-50 bg-slate-900/95 backdrop-blur border-b border-slate-800 px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-500 text-slate-950 font-black flex items-center justify-center">
              E
            </div>
            <div>
              <span className="font-bold tracking-wide text-emerald-400">EONMOV OS</span>
              <span className="text-[11px] text-slate-400 block leading-none">Smart EV Commercial Fleet</span>
            </div>
          </div>

          <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700">
            <button
              onClick={() => setActivePortal('admin')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activePortal === 'admin'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LayoutDashboard size={14} /> Fleet Control Console
            </button>
            <button
              onClick={() => setActivePortal('driver')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition ${
                activePortal === 'driver'
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Truck size={14} /> Driver App
            </button>
          </div>
        </div>
      </nav>

      {/* Active Portal View */}
      {activePortal === 'admin' ? <AdminControlConsole /> : <EonmovDriverApp />}
    </div>
  );
}
