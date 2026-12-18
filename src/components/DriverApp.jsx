import React, { useState, useEffect } from 'react';
import {
  Truck,
  BatteryCharging,
  Gauge,
  LogOut,
  CheckCircle2,
  AlertCircle,
  Lock,
  Camera,
  DollarSign,
  Receipt,
  Plus,
  Clock,
  ShieldCheck,
  FileText,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient.js';
import ActiveShiftOperations from './ActiveShiftOperations.jsx';

export default function EonmovDriverApp() {
  const [driver, setDriver] = useState(null);
  const [activeShift, setActiveShift] = useState(null);
  const [availableVehicles, setAvailableVehicles] = useState([]);
  const [selectedVehicle, setSelectedVehicle] = useState(null);

  // Authentication Credentials: Username (Mobile Number) & Password (4-Digit PIN)
  const [phone, setPhone] = useState('');
  const [loginPin, setLoginPin] = useState('');

  // Active Driver App Page Tab: 'shift' | 'claims'
  const [activeDriverTab, setActiveDriverTab] = useState('shift');

  // Pre-Shift Inspection & Verification State
  const [driverSelfiePhoto, setDriverSelfiePhoto] = useState('');
  const [vehicleFrontPhoto, setVehicleFrontPhoto] = useState('');

  // Pre-Shift Inputs
  const [batteryInput, setBatteryInput] = useState('95');
  const [odometerInput, setOdometerInput] = useState('');
  const [nextStatus, setNextStatus] = useState('Charging');

  // Driver Claims & Expense Ledger State
  const [driverClaims, setDriverClaims] = useState([]);
  const [claimType, setClaimType] = useState('Food Expenses');
  const [claimAmount, setClaimAmount] = useState('');
  const [claimNotes, setClaimNotes] = useState('');
  const [claimReceiptPhoto, setClaimReceiptPhoto] = useState('');

  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState(null);

  const handleFileUpload = (e, setPhotoState) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPhotoState(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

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
      setAlert({ type: 'error', text: 'Invalid Registered Mobile Number (Username).' });
      setLoading(false);
      return;
    }

    const expectedPin = data.login_pin || '4829';
    if (cleanPin !== expectedPin) {
      setAlert({ type: 'error', text: 'Incorrect 4-Digit Password PIN.' });
      setLoading(false);
      return;
    }

    setDriver(data);
    await checkActiveShiftAndVehicles(data);
    await fetchDriverClaims(data.driver_id);
    setLoading(false);
  };

  const fetchDriverClaims = async (driverId) => {
    try {
      const { data } = await supabase
        .from('driver_claims')
        .select('*')
        .eq('driver_id', driverId)
        .order('created_at', { ascending: false });

      setDriverClaims(data || []);
    } catch (err) {
      console.warn('Driver claims fetch error:', err);
      setDriverClaims([]);
    }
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
    if (!selectedVehicle) {
      setAlert({ type: 'error', text: 'Please select an available vehicle.' });
      return;
    }
    if (!driverSelfiePhoto) {
      setAlert({ type: 'error', text: 'Please capture your Live Driver Selfie first.' });
      return;
    }
    if (!vehicleFrontPhoto) {
      setAlert({ type: 'error', text: 'Please capture the Vehicle Front Photo first.' });
      return;
    }

    setLoading(true);
    setAlert(null);

    let lat = 12.9352;
    let lng = 77.6245;
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition((pos) => {
        lat = pos.coords.latitude;
        lng = pos.coords.longitude;
      });
    }

    // Direct Supabase table operations (Bypasses RPC schema cache mismatch)
    const { data: shiftData, error: shiftError } = await supabase
      .from('driver_shifts')
      .insert([
        {
          driver_id: driver.driver_id,
          vehicle_id: selectedVehicle.vehicle_id,
          hub_id: driver.home_hub_id,
          start_battery_percent: parseFloat(batteryInput),
          start_odometer_km: parseFloat(odometerInput),
          shift_status: 'Active',
          start_lat: lat,
          start_lng: lng,
          driver_selfie_url: driverSelfiePhoto,
          vehicle_front_photo_url: vehicleFrontPhoto,
        },
      ])
      .select()
      .single();

    if (shiftError) {
      setAlert({ type: 'error', text: 'Failed to start shift: ' + shiftError.message });
      setLoading(false);
      return;
    }

    await supabase
      .from('vehicles')
      .update({ status: 'On-Trip' })
      .eq('vehicle_id', selectedVehicle.vehicle_id);

    setAlert({ type: 'success', text: 'Pre-Shift Inspection Verified! Vehicle locked & Shift started.' });
    setSelectedVehicle(null);
    setDriverSelfiePhoto('');
    setVehicleFrontPhoto('');
    await checkActiveShiftAndVehicles(driver);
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

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAlert(null);

    const { error } = await supabase.from('driver_claims').insert([
      {
        driver_id: driver.driver_id,
        claim_type: claimType,
        amount_inr: parseFloat(claimAmount),
        notes: claimNotes,
        receipt_photo_url: claimReceiptPhoto,
        status: 'Pending',
      },
    ]);

    if (error) {
      setAlert({ type: 'error', text: 'Failed to submit claim request.' });
    } else {
      setAlert({ type: 'success', text: `${claimType} claim submitted for Manager approval!` });
      setClaimAmount('');
      setClaimNotes('');
      setClaimReceiptPhoto('');
      fetchDriverClaims(driver.driver_id);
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
            {loading ? 'Verifying Credentials...' : 'Start Shift Login'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4 pb-20">
      <div className="max-w-lg mx-auto space-y-4">
        {/* DRIVER HEADER */}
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

        {/* DRIVER APP NAVIGATION TABS */}
        <div className="grid grid-cols-2 gap-2 bg-slate-900 p-1.5 rounded-2xl border border-slate-800 text-xs font-bold">
          <button
            onClick={() => setActiveDriverTab('shift')}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeDriverTab === 'shift'
                ? 'bg-[#8CC80A] text-slate-950 font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Truck size={15} /> Shift & Trips
          </button>
          <button
            onClick={() => setActiveDriverTab('claims')}
            className={`py-2.5 rounded-xl flex items-center justify-center gap-1.5 transition ${
              activeDriverTab === 'claims'
                ? 'bg-amber-500 text-slate-950 font-extrabold'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Receipt size={15} /> Claims ({driverClaims.length})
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

        {/* SEPARATE DRIVER PAGE: CLAIMS & SALARY ADVANCES */}
        {activeDriverTab === 'claims' ? (
          <div className="space-y-4">
            <form onSubmit={handleSubmitClaim} className="bg-slate-900 border border-amber-500/40 rounded-2xl p-5 space-y-4">
              <h4 className="font-bold text-amber-400 text-sm flex items-center gap-1.5 border-b border-slate-800 pb-3">
                <Receipt size={16} /> Submit Expense Claim / Salary Advance
              </h4>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Claim Category</label>
                  <select
                    value={claimType}
                    onChange={(e) => setClaimType(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 outline-none"
                  >
                    <option value="Salary Advance">Salary Advance Request</option>
                    <option value="Food Expenses">Food & Trip Expenses</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Amount (INR)</label>
                  <input
                    type="number"
                    placeholder="e.g., 500"
                    value={claimAmount}
                    onChange={(e) => setClaimAmount(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 outline-none font-bold text-amber-300"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Claim Notes / Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Emergency advance / Trip highway meal bill"
                  value={claimNotes}
                  onChange={(e) => setClaimNotes(e.target.value)}
                  required
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 outline-none text-xs"
                />
              </div>

              <div>
                <label className="block text-xs text-amber-300 mb-1 flex items-center gap-1">
                  <Camera size={13} /> Attach Receipt / Bill Photo (Optional)
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileUpload(e, setClaimReceiptPhoto)}
                  className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-slate-800 file:text-amber-300"
                />
                {claimReceiptPhoto && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={claimReceiptPhoto} alt="Receipt" className="w-12 h-12 rounded-lg object-cover border border-amber-400" />
                    <span className="text-[10px] text-emerald-400">✓ Receipt attached</span>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
              >
                Submit Claim for Operational Manager Approval
              </button>
            </form>

            {/* CLAIMS HISTORY */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
              <h5 className="text-xs font-bold text-slate-300 flex items-center gap-1.5">
                <FileText size={14} className="text-amber-400" /> Submitted Claims History ({driverClaims.length})
              </h5>

              {driverClaims.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-3">No claim requests submitted yet.</p>
              ) : (
                <div className="space-y-2 max-h-60 overflow-y-auto">
                  {driverClaims.map((c) => (
                    <div key={c.claim_id} className="p-3 rounded-xl bg-slate-800/70 flex justify-between items-center text-xs border border-slate-700/60">
                      <div>
                        <span className="font-bold text-white">{c.claim_type}</span>
                        <p className="text-[10px] text-slate-400 mt-0.5">{c.notes}</p>
                        <span className="text-[9px] text-slate-500">{new Date(c.created_at).toLocaleDateString()}</span>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-amber-300 text-sm">₹{c.amount_inr}</span>
                        <span className={`block text-[9px] px-2 py-0.5 rounded-full font-bold mt-1 ${
                          c.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-400' :
                          c.status === 'Rejected' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-300'
                        }`}>
                          {c.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : activeShift ? (
          /* TAB 1: SHIFT & TRIPS PAGE */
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
              Pre-Shift Vehicle Selection & Reporting Inspection ({availableVehicles.length})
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
                  Step 1: Reporting Verification & Vehicle Lock ({selectedVehicle.registration_number})
                </h4>

                {/* Pre-Shift Photo Inspections: Driver Selfie & Vehicle Front Photo */}
                <div className="space-y-3 p-3 bg-slate-800/60 rounded-xl border border-slate-700">
                  <h5 className="text-xs font-bold text-cyan-400 flex items-center gap-1">
                    <Camera size={14} /> Mandatory Reporting Inspection Photos (Auto GPS Location)
                  </h5>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-slate-400 mb-1">1. Live Driver Selfie (Camera Only)</label>
                      <input
                        type="file"
                        accept="image/*"
                        capture="user"
                        onChange={(e) => handleFileUpload(e, setDriverSelfiePhoto)}
                        required
                        className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                      />
                      {driverSelfiePhoto && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <img src={driverSelfiePhoto} alt="Selfie" className="w-10 h-10 rounded-lg object-cover border border-cyan-400" />
                          <span className="text-[10px] text-emerald-400">✓ Selfie captured</span>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-slate-400 mb-1">2. Vehicle Front Photo (Camera Only)</label>
                      <input
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handleFileUpload(e, setVehicleFrontPhoto)}
                        required
                        className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                      />
                      {vehicleFrontPhoto && (
                        <div className="mt-1 flex items-center gap-1.5">
                          <img src={vehicleFrontPhoto} alt="Vehicle Front" className="w-10 h-10 rounded-lg object-cover border border-cyan-400" />
                          <span className="text-[10px] text-emerald-400">✓ Front photo captured</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1 flex items-center gap-1">
                      <BatteryCharging size={14} /> Start Battery SOC (%)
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
                  {loading ? 'Locking Vehicle...' : 'Confirm Pre-Shift Photos & Lock Vehicle'}
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
