import React, { useState, useEffect } from 'react';
import { Truck, LayoutDashboard, ArrowRight, ShieldCheck } from 'lucide-react';
import EonmovDriverApp from './components/DriverApp.jsx';
import AdminControlConsole from './components/AdminControlConsole.jsx';

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  // Standalone Link 1: Admin Console (/admin)
  if (currentPath.startsWith('/admin')) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <header className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-bold text-emerald-400">EONMOV FLEET CONSOLE</span>
          </div>
          <button onClick={() => navigateTo('/')} className="text-slate-400 hover:text-white text-xs">
            ← Switch App Link
          </button>
        </header>
        <AdminControlConsole />
      </div>
    );
  }

  // Standalone Link 2: Driver App (/driver)
  if (currentPath.startsWith('/driver')) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <header className="bg-slate-900 border-b border-slate-800 px-4 py-2.5 flex justify-between items-center text-xs">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-pulse" />
            <span className="font-bold text-cyan-400">EONMOV DRIVER OS</span>
          </div>
          <button onClick={() => navigateTo('/')} className="text-slate-400 hover:text-white text-xs">
            ← Switch App Link
          </button>
        </header>
        <EonmovDriverApp />
      </div>
    );
  }

  // Landing Page with 2 Separate App Portal Links
  return (
    <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
      <div className="max-w-xl w-full space-y-6 text-center">
        <div>
          <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-slate-950 font-black text-2xl flex items-center justify-center mx-auto mb-3">
            E
          </div>
          <h1 className="text-3xl font-extrabold tracking-wide text-white">EONMOV OS</h1>
          <p className="text-slate-400 text-sm mt-1">Smart Electric Commercial Fleet & Driver Operations</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
          {/* Link 1: Fleet Admin Portal */}
          <div
            onClick={() => navigateTo('/admin')}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-emerald-500/60 cursor-pointer transition space-y-3 group"
          >
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 w-max">
              <LayoutDashboard size={24} />
            </div>
            <div>
              <h3 className="font-bold text-base text-white group-hover:text-emerald-400 transition">
                1. Fleet & Admin Console
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Real-time Eicher Pro X EV Telemetry, Shift Locking, Manifest Dispatch & Driver KYC Roster.
              </p>
            </div>
            <p className="text-xs font-semibold text-emerald-400 flex items-center gap-1">
              Open Portal <ArrowRight size={14} />
            </p>
            <span className="block text-[10px] text-slate-500">URL Route: /admin</span>
          </div>

          {/* Link 2: Driver Mobile Portal */}
          <div
            onClick={() => navigateTo('/driver')}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-cyan-500/60 cursor-pointer transition space-y-3 group"
          >
            <div className="p-3 rounded-xl bg-cyan-500/10 text-cyan-400 w-max">
              <Truck size={24} />
            </div>
            <div>
              <h3 className="font-bold text-base text-white group-hover:text-cyan-400 transition">
                2. Driver Mobile OS
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Employee Code Login, Atomic Vehicle Shift Lock, Telemetry Sync & Touch Signature ePOD.
              </p>
            </div>
            <p className="text-xs font-semibold text-cyan-400 flex items-center gap-1">
              Open Portal <ArrowRight size={14} />
            </p>
            <span className="block text-[10px] text-slate-500">URL Route: /driver</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
          <ShieldCheck size={14} className="text-emerald-400" /> Powered by Supabase PostgreSQL Realtime Engine
        </p>
      </div>
    </div>
  );
}
