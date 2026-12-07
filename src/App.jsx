import React, { useState, useEffect } from 'react';
import { Truck, LayoutDashboard, ArrowRight, ShieldCheck } from 'lucide-react';
import EonmovDriverApp from './components/DriverApp.jsx';
import AdminControlConsole from './components/AdminControlConsole.jsx';

export default function App() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const hostname = window.location.hostname.toLowerCase();

  useEffect(() => {
    const handlePopState = () => setCurrentPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateTo = (path) => {
    window.history.pushState({}, '', path);
    setCurrentPath(path);
  };

  const isAdminPortal = hostname.includes('admin') || currentPath.startsWith('/admin');
  const isDriverPortal = hostname.includes('driver') || currentPath.startsWith('/driver');

  // Standalone Link 1: Admin Console (admin.eonmov.com or /admin)
  if (isAdminPortal) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-2.5 flex justify-between items-center text-xs">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="EONMOV Brand Logo" className="h-8 w-auto object-contain" />
            <div className="border-l border-slate-700 pl-3">
              <span className="font-bold text-[#8CC80A] block leading-tight">FLEET & ADMIN CONSOLE</span>
              <span className="text-[10px] text-slate-400">Enterprise Control Console</span>
            </div>
          </div>
          {!hostname.includes('admin') && (
            <button onClick={() => navigateTo('/')} className="text-slate-400 hover:text-white text-xs">
              ← Switch App Portal
            </button>
          )}
        </header>
        <AdminControlConsole />
      </div>
    );
  }

  // Standalone Link 2: Driver Mobile App OS (driver.eonmov.com or /driver)
  if (isDriverPortal) {
    return (
      <div className="min-h-screen bg-slate-950 text-white">
        <header className="bg-slate-900/90 backdrop-blur border-b border-slate-800 px-4 py-2.5 flex justify-between items-center text-xs">
          <div className="flex items-center gap-3">
            <img src="/logo.png" alt="EONMOV Brand Logo" className="h-8 w-auto object-contain" />
            <div className="border-l border-slate-700 pl-3">
              <span className="font-bold text-[#28A0DC] block leading-tight">DRIVER MOBILE OS</span>
              <span className="text-[10px] text-slate-400">Shift Dispatch & ePOD</span>
            </div>
          </div>
          {!hostname.includes('driver') && (
            <button onClick={() => navigateTo('/')} className="text-slate-400 hover:text-white text-xs">
              ← Switch App Portal
            </button>
          )}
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
          <img src="/logo.png" alt="EONMOV Official Brand Logo" className="h-16 md:h-20 w-auto object-contain mx-auto mb-3" />
          <p className="text-slate-400 text-sm mt-1">Smart Electric Commercial Fleet & Driver Operations</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-left">
          {/* Link 1: Fleet Admin Portal */}
          <div
            onClick={() => navigateTo('/admin')}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-[#8CC80A]/60 cursor-pointer transition space-y-3 group"
          >
            <div className="p-3 rounded-xl bg-[#8CC80A]/10 text-[#8CC80A] w-max">
              <LayoutDashboard size={24} />
            </div>
            <div>
              <h3 className="font-bold text-base text-white group-hover:text-[#8CC80A] transition">
                1. Fleet & Admin Console
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Real-time Eicher Pro X EV Telemetry, Shift Locking, Manifest Dispatch & Driver KYC Roster.
              </p>
            </div>
            <p className="text-xs font-semibold text-[#8CC80A] flex items-center gap-1">
              Open Portal <ArrowRight size={14} />
            </p>
            <span className="block text-[10px] text-slate-500">URL Route: /admin</span>
          </div>

          {/* Link 2: Driver Mobile Portal */}
          <div
            onClick={() => navigateTo('/driver')}
            className="p-5 rounded-2xl bg-slate-900 border border-slate-800 hover:border-[#28A0DC]/60 cursor-pointer transition space-y-3 group"
          >
            <div className="p-3 rounded-xl bg-[#28A0DC]/10 text-[#28A0DC] w-max">
              <Truck size={24} />
            </div>
            <div>
              <h3 className="font-bold text-base text-white group-hover:text-[#28A0DC] transition">
                2. Driver Mobile OS
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Employee Code Login, Atomic Vehicle Shift Lock, Telemetry Sync & Touch Signature ePOD.
              </p>
            </div>
            <p className="text-xs font-semibold text-[#28A0DC] flex items-center gap-1">
              Open Portal <ArrowRight size={14} />
            </p>
            <span className="block text-[10px] text-slate-500">URL Route: /driver</span>
          </div>
        </div>

        <p className="text-xs text-slate-500 flex items-center justify-center gap-1">
          <ShieldCheck size={14} className="text-[#8CC80A]" /> Powered by Supabase PostgreSQL Realtime Engine
        </p>
      </div>
    </div>
  );
}
