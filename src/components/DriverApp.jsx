import React, { useState, useEffect } from 'react';
import { Truck, BatteryCharging, Gauge, LogOut, CheckCircle2, AlertCircle, Lock } from 'lucide-react';
import { supabase } from '../lib/supabaseClient.js';
import ActiveShiftOperations from './ActiveShiftOperations.jsx';

export default function EonmovDriverApp() {
  const [driver, setDriver] = useState(null);
  const [activeShift, setActiveShift] = useState(null);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  const [phone, setPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');

  const [batteryInput, setBatteryInput] = useState('95');
  const [odometerInput, setOdometerInput] = useState('');
  const [nextStatus, setNextStatus] = useState('Charging');

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);

    const cleanPhone = phone.trim();
    const cleanPin = loginPin.trim();

    const { data, error } = await supabase
      .from('drivers')
      .select('*, hubs(hub_name, city)')
      .eq('phone_number', cleanPhone)
      .eq('is_active', true)
      .maybeSingle();

    if (error || !data) {
      setAlert({ type: 'error', text: 'Invalid Registered Mobile Number.' });
      setLoading(false);
      return;
    }

    const expectedPin = data.login_pin || '1234';
    if (cleanPin !== expectedPin) {
      setAlert({ type: 'error', text: 'Incorrect 4-Digit Password PIN.' });
      setLoading(false);
      return;
    }

    setDriver(data);
    await checkActiveShiftAndVehicles(data);
    setLoading(false);
  };

  const checkActiveShiftAndVehicles = async (driverData) => {
    const { data: shiftData } = await supabase
      .from('driver_shifts')
      .select('*, vehicles(registration_number, model_name, vehicle_category, battery_capacity_kwh)')
      .eq('driver_id', driverData.driver_id)
      .eq('shift_status', 'Active')
      .maybeSingle();

    if (shiftData) {
      setActiveShift(shiftData);
      setOdometerInput(shiftData.start_odometer_km.toString());
      return;
    }

    setActiveShift(null);
    const { data: vehiclesData } = await supabase
      .from('vehicles')
      .select('*')
      .eq('home_hub_id', driverData.home_hub_id)
      .eq('status', 'Available')
      .order('registration_number', { ascending: true });

    setAvailableVehicles(vehiclesData || []);
  };

  useEffect(() => {
    if (!driver || activeShift) return;

    const channel = supabase
      .channel('vehicles-status-channel')
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'vehicles' },
        () => checkActiveShiftAndVehicles(driver)
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, [driver, activeShift]);

  const handleStartShift = async (e) => {
    e.preventDefault();
    if (!selectedVehicle) return;
    setLoading(true);
    setAlert(null);

    const { data, error } = await supabase.rpc('start_driver_shift', {
      p_driver_id: driver.driver_id,
      p_vehicle_id: selectedVehicle.vehicle_id,
      p_hub_id: driver.home_hub_id,
      p_start_battery: parseFloat(batteryInput),
      p_start_odometer: parseFloat(odometerInput),
    });

    if (error || !data?.success) {
      setAlert({ type: 'error', text: data?.message || error?.message || 'Failed to lock vehicle.' });
      await checkActiveShiftAndVehicles(driver);
    } else {
      setAlert({ type: 'success', text: 'Vehicle locked! Shift started.' });
      setSelectedVehicle(null);
      await checkActiveShiftAndVehicles(driver);
    }
    setLoading(false);
  };

  const handleEndShift = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);

    const { data, error } = await supabase.rpc('end_driver_shift', {
      p_shift_id: activeShift.shift_id,
      p_end_battery: parseFloat(batteryInput),
      p_end_odometer: parseFloat(odometerInput),
      p_next_vehicle_status: nextStatus,
    });

    if (error || !data?.success) {
      setAlert({ type: 'error', text: data?.message || error?.message || 'Failed to end shift.' });
    } else {
      setAlert({
        type: 'success',
        text: `Shift completed! Distance logged: ${data.distance_covered_km} km.`,
      });
      setOdometerInput('');
      await checkActiveShiftAndVehicles(driver);
    }
    setLoading(false);
  };

  if (!driver) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form onSubmit={handleLogin} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="text-center">
            <img src="/logo.png" alt="EONMOV Logo" className="h-14 w-auto object-contain mx-auto mb-2" />
            <h1 className="text-xl font-bold text-[#8CC80A] tracking-wide">EONMOV DRIVER OS</h1>
            <p className="text-slate-400 text-xs mt-0.5">Biometric & Shift Dispatch Portal</p>
          </div>

          {alert && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-sm flex items-center gap-2">
              <AlertCircle size={16} /> {alert.text}
            </div>
          )}

          <div>
            <label className="block text-xs uppercase text-slate-400 mb-1">Username (Registered Mobile Number)</label>
            <input
              type="tel"
              placeholder="e.g., 9876543210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-[#8CC80A] outline-none"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-slate-400 mb-1">Password (4-Digit Driver PIN)</label>
            <input
              type="password"
              maxLength={6}
              placeholder="••••"
              value={loginPin}
              onChange={(e) => setLoginPin(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-[#8CC80A] outline-none text-lg font-bold tracking-[0.5em]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition"
          >
            {loading ? 'Verifying...' : 'Start Shift Login'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 pb-20">
      <div className="max-w-lg mx-auto space-y-5">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex items-center justify-between">
          <div>
            <p className="text-xs text-emerald-400 font-semibold">{driver.employee_code} • {driver.hubs?.city}</p>
            <h2 className="text-lg font-bold">{driver.full_name}</h2>
            <p className="text-xs text-slate-400">{driver.hubs?.hub_name}</p>
          </div>
          <button
            onClick={() => { setDriver(null); setActiveShift(null); }}
            className="p-2.5 rounded-xl bg-slate-800 text-slate-300 hover:text-red-400"
            title="Logout"
          >
            <LogOut size={20} />
          </button>
        </div>

        {alert && (
          <div className={`p-3.5 rounded-xl border text-sm flex items-center gap-2 ${
            alert.type === 'error'
              ? 'bg-red-500/10 border-red-500/30 text-red-400'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
          }`}>
            {alert.type === 'error' ? <AlertCircle size={18} /> : <CheckCircle2 size={18} />}
            {alert.text}
          </div>
        )}

        {activeShift ? (
          <div className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-5">
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div>
                <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-500/20 text-emerald-400">
                  ACTIVE SHIFT • VEHICLE LOCKED
                </span>
                <h3 className="text-xl font-bold mt-2">{activeShift.vehicles?.registration_number}</h3>
                <p className="text-xs text-slate-400">{activeShift.vehicles?.model_name} ({activeShift.vehicles?.vehicle_category})</p>
              </div>
              <Lock className="text-emerald-400" size={28} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="bg-slate-800/60 p-3 rounded-xl">
                <p className="text-slate-400 text-xs">Start Odometer</p>
                <p className="font-bold text-base mt-0.5">{activeShift.start_odometer_km} km</p>
              </div>
              <div className="bg-slate-800/60 p-3 rounded-xl">
                <p className="text-slate-400 text-xs">Start Battery SOC</p>
                <p className="font-bold text-base mt-0.5 text-emerald-400">{activeShift.start_battery_percent}%</p>
              </div>
            </div>

            <ActiveShiftOperations
              supabase={supabase}
              activeShift={activeShift}
              onTelemetryUpdate={(odo, soc) => {
                setOdometerInput(odo.toString());
                setBatteryInput(soc.toString());
              }}
            />

            <form onSubmit={handleEndShift} className="space-y-4 pt-4 border-t border-slate-800">
              <h4 className="font-semibold text-sm text-slate-300">End Shift & Release Vehicle</h4>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Closing Odometer Reading (km)</label>
                <input
                  type="number"
                  step="0.1"
                  min={activeShift.start_odometer_km}
                  value={odometerInput}
                  onChange={(e) => setOdometerInput(e.target.value)}
                  required
                  className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-emerald-400 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Return Battery (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={batteryInput}
                    onChange={(e) => setBatteryInput(e.target.value)}
                    required
                    className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Post-Shift Status</label>
                  <select
                    value={nextStatus}
                    onChange={(e) => setNextStatus(e.target.value)}
                    className="w-full px-3 py-3 rounded-xl bg-slate-800 border border-slate-700 outline-none"
                  >
                    <option value="Charging">Plugged for Charging</option>
                    <option value="Available">Ready / Available</option>
                    <option value="Maintenance">Needs Service</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold transition"
              >
                {loading ? 'Closing Shift...' : 'End Shift & Unlock Vehicle'}
              </button>
            </form>
          </div>
        ) : (
          <div className="space-y-4">
            <h3 className="font-semibold text-slate-300 flex items-center gap-2">
              <Truck size={18} className="text-emerald-400" />
              Available Fleet at Hub ({availableVehicles.length})
            </h3>

            {availableVehicles.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center text-slate-400 text-sm">
                No available vehicles at your hub right now.
              </div>
            ) : (
              <div className="space-y-2.5">
                {availableVehicles.map((v) => (
                  <div
                    key={v.vehicle_id}
                    onClick={() => {
                      setSelectedVehicle(v);
                      setOdometerInput('');
                    }}
                    className={`p-4 rounded-2xl border cursor-pointer transition flex items-center justify-between ${
                      selectedVehicle?.vehicle_id === v.vehicle_id
                        ? 'bg-emerald-500/10 border-emerald-400'
                        : 'bg-slate-900 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div>
                      <p className="font-bold text-base">{v.registration_number}</p>
                      <p className="text-xs text-slate-400">
                        {v.oem_manufacturer} {v.model_name} • {v.vehicle_category}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">
                        SOH {v.current_soh_percent}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {selectedVehicle && (
              <form onSubmit={handleStartShift} className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-4">
                <h4 className="font-bold text-emerald-400">
                  Lock {selectedVehicle.registration_number} & Start Shift
                </h4>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <BatteryCharging size={14} /> Battery SOC (%)
                    </label>
                    <input
                      type="number"
                      min="10"
                      max="100"
                      value={batteryInput}
                      onChange={(e) => setBatteryInput(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <Gauge size={14} /> Start Odometer (km)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      placeholder="e.g., 14250.5"
                      value={odometerInput}
                      onChange={(e) => setOdometerInput(e.target.value)}
                      required
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 outline-none"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition"
                >
                  {loading ? 'Locking Vehicle...' : 'Confirm & Lock Vehicle'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
