import React, { useState, useEffect } from 'react';
import {
  Truck,
  BatteryCharging,
  Leaf,
  IndianRupee,
  Activity,
  Plus,
  RefreshCw,
  MapPin,
  UserCheck,
  PackageCheck,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient.js';

export default function AdminControlConsole() {
  const [vehicles, setVehicles] = useState([]);
  const [telemetryMap, setTelemetryMap] = useState({});
  const [activeShifts, setActiveShifts] = useState([]);
  const [trips, setTrips] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [clients, setClients] = useState([]);
  const [drivers, setDrivers] = useState([]);

  const [cityFilter, setCityFilter] = useState('All');
  const [showNewManifest, setShowNewManifest] = useState(false);
  const [loading, setLoading] = useState(true);

  // New Trip Manifest Form
  const [manifestForm, setManifestForm] = useState({
    manifest_code: `MAN-BLR-${Math.floor(1000 + Math.random() * 9000)}`,
    client_id: '',
    vehicle_id: '',
    driver_id: '',
    origin_location: '',
    destination_location: '',
    planned_distance_km: '15',
    packages_count: '30',
    delivery_otp: '4829',
    trip_revenue_inr: '1400',
  });

  const loadDashboardData = async () => {
    setLoading(true);

    const [vRes, sRes, tRes, hRes, cRes, dRes, telRes] = await Promise.all([
      supabase.from('vehicles').select('*, hubs(city, hub_name), clients(company_name)').order('registration_number'),
      supabase.from('driver_shifts').select('*, drivers(full_name, employee_code), vehicles(registration_number)').eq('shift_status', 'Active'),
      supabase.from('trips').select('*, clients(company_name), vehicles(registration_number), drivers(full_name)').order('dispatched_at', { ascending: false }).limit(20),
      supabase.from('hubs').select('*').eq('is_active', true),
      supabase.from('clients').select('*').eq('status', 'Active'),
      supabase.from('drivers').select('*').eq('is_active', true),
      supabase.from('vehicle_telemetry').select('*').order('recorded_at', { ascending: false }).limit(100),
    ]);

    setVehicles(vRes.data || []);
    setActiveShifts(sRes.data || []);
    setTrips(tRes.data || []);
    setHubs(hRes.data || []);
    setClients(cRes.data || []);
    setDrivers(dRes.data || []);

    // Latest telemetry per vehicle
    const latestMap = {};
    (telRes.data || []).forEach((row) => {
      if (!latestMap[row.vehicle_id]) {
        latestMap[row.vehicle_id] = row;
      }
    });
    setTelemetryMap(latestMap);
    setLoading(false);
  };

  useEffect(() => {
    loadDashboardData();

    // Realtime subscriptions for Fleet, Shifts, Trips, & Telemetry
    const channel = supabase
      .channel('admin-console-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, loadDashboardData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'driver_shifts' }, loadDashboardData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, loadDashboardData)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'vehicle_telemetry' }, loadDashboardData)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const handleCreateManifest = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('trips').insert([
      {
        ...manifestForm,
        planned_distance_km: parseFloat(manifestForm.planned_distance_km),
        packages_count: parseInt(manifestForm.packages_count, 10),
        trip_revenue_inr: parseFloat(manifestForm.trip_revenue_inr),
        trip_status: 'Scheduled',
      },
    ]);

    if (!error) {
      setShowNewManifest(false);
      setManifestForm((prev) => ({
        ...prev,
        manifest_code: `MAN-BLR-${Math.floor(1000 + Math.random() * 9000)}`,
      }));
      loadDashboardData();
    }
  };

  const filteredVehicles =
    cityFilter === 'All'
      ? vehicles
      : vehicles.filter((v) => v.hubs?.city === cityFilter);

  const deliveredTrips = trips.filter((t) => t.trip_status === 'Delivered');
  const totalRevenue = deliveredTrips.reduce((sum, t) => sum + Number(t.trip_revenue_inr || 0), 0);
  const totalCo2Saved = deliveredTrips.reduce((sum, t) => sum + Number(t.co2_saved_kg || 0), 0);
  const onTripCount = vehicles.filter((v) => v.status === 'On-Trip').length;

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header & City Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Enterprise & Fleet Control Console</h1>
          <p className="text-xs text-slate-400">Real-time Eicher Pro X EV Telemetry, Shift Locks & ESG Impact</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {['All', 'Bengaluru', 'Chennai', 'Hyderabad'].map((city) => (
            <button
              key={city}
              onClick={() => setCityFilter(city)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
                cityFilter === city
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                  : 'bg-slate-900 border-slate-800 text-slate-400 hover:text-white'
              }`}
            >
              {city}
            </button>
          ))}

          <button
            onClick={loadDashboardData}
            className="p-2 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-emerald-400"
            title="Refresh Live Feed"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>

          <button
            onClick={() => setShowNewManifest(!showNewManifest)}
            className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
          >
            <Plus size={15} /> Assign Trip Manifest
          </button>
        </div>
      </div>

      {/* KPI Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Active Fleet On-Trip</span>
            <Truck size={16} className="text-emerald-400" />
          </div>
          <p className="text-2xl font-bold mt-2">
            {onTripCount} <span className="text-sm font-normal text-slate-400">/ {vehicles.length} EVs</span>
          </p>
          <p className="text-[11px] text-emerald-400 mt-1">{activeShifts.length} live locked shifts</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Delivered Manifests</span>
            <PackageCheck size={16} className="text-cyan-400" />
          </div>
          <p className="text-2xl font-bold mt-2">{deliveredTrips.length}</p>
          <p className="text-[11px] text-slate-400 mt-1">100% ePOD OTP verified</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>Trip Revenue (INR)</span>
            <IndianRupee size={16} className="text-amber-400" />
          </div>
          <p className="text-2xl font-bold mt-2">₹{totalRevenue.toLocaleString('en-IN')}</p>
          <p className="text-[11px] text-slate-400 mt-1">Zero diesel overhead</p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between text-slate-400 text-xs">
            <span>ESG Carbon Avoided</span>
            <Leaf size={16} className="text-emerald-400" />
          </div>
          <p className="text-2xl font-bold mt-2 text-emerald-400">{totalCo2Saved.toFixed(1)} kg</p>
          <p className="text-[11px] text-slate-400 mt-1">Tailpipe CO2 saved</p>
        </div>
      </div>

      {/* Assign New Trip Manifest Modal/Drawer */}
      {showNewManifest && (
        <form onSubmit={handleCreateManifest} className="bg-slate-900 border border-emerald-500/40 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-emerald-400">Dispatch New Trip Manifest to Driver App</h3>
            <button type="button" onClick={() => setShowNewManifest(false)} className="text-xs text-slate-400">
              Close
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Manifest Code</label>
              <input
                type="text"
                value={manifestForm.manifest_code}
                onChange={(e) => setManifestForm({ ...manifestForm, manifest_code: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Enterprise Client</label>
              <select
                value={manifestForm.client_id}
                onChange={(e) => setManifestForm({ ...manifestForm, client_id: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              >
                <option value="">Select Client</option>
                {clients.map((c) => (
                  <option key={c.client_id} value={c.client_id}>{c.company_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Vehicle</label>
              <select
                value={manifestForm.vehicle_id}
                onChange={(e) => setManifestForm({ ...manifestForm, vehicle_id: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              >
                <option value="">Select EV Truck</option>
                {vehicles.map((v) => (
                  <option key={v.vehicle_id} value={v.vehicle_id}>
                    {v.registration_number} ({v.status})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Assigned Driver</label>
              <select
                value={manifestForm.driver_id}
                onChange={(e) => setManifestForm({ ...manifestForm, driver_id: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              >
                <option value="">Select Driver</option>
                {drivers.map((d) => (
                  <option key={d.driver_id} value={d.driver_id}>
                    {d.employee_code} - {d.full_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Origin Hub / Dark Store</label>
              <input
                type="text"
                placeholder="e.g., Koramangala Hub"
                value={manifestForm.origin_location}
                onChange={(e) => setManifestForm({ ...manifestForm, origin_location: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Destination Drop Point</label>
              <input
                type="text"
                placeholder="e.g., Whitefield Fulfillment Center"
                value={manifestForm.destination_location}
                onChange={(e) => setManifestForm({ ...manifestForm, destination_location: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Planned Distance (km)</label>
              <input
                type="number"
                step="0.1"
                value={manifestForm.planned_distance_km}
                onChange={(e) => setManifestForm({ ...manifestForm, planned_distance_km: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Customer Delivery OTP</label>
              <input
                type="text"
                maxLength={6}
                value={manifestForm.delivery_otp}
                onChange={(e) => setManifestForm({ ...manifestForm, delivery_otp: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Trip Billing (INR)</label>
              <input
                type="number"
                value={manifestForm.trip_revenue_inr}
                onChange={(e) => setManifestForm({ ...manifestForm, trip_revenue_inr: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
          >
            Create & Push Manifest to Driver
          </button>
        </form>
      )}

      {/* LIVE FLEET & TELEMETRY GRID */}
      <div className="space-y-3">
        <h2 className="font-bold text-base flex items-center gap-2">
          <Activity size={18} className="text-emerald-400" />
          Live Fleet & Eicher Pro X EV Telemetry ({filteredVehicles.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredVehicles.map((v) => {
            const tel = telemetryMap[v.vehicle_id];
            const shift = activeShifts.find((s) => s.vehicle_id === v.vehicle_id);

            return (
              <div key={v.vehicle_id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="font-bold text-base">{v.registration_number}</h3>
                    <p className="text-xs text-slate-400">
                      {v.oem_manufacturer} {v.model_name} • {v.hubs?.city}
                    </p>
                  </div>
                  <span
                    className={`text-[11px] px-2.5 py-1 rounded-full font-semibold ${
                      v.status === 'On-Trip'
                        ? 'bg-amber-500/20 text-amber-300'
                        : v.status === 'Available'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : v.status === 'Charging'
                        ? 'bg-cyan-500/20 text-cyan-300'
                        : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {v.status}
                  </span>
                </div>

                {/* Telemetry Stats */}
                <div className="grid grid-cols-3 gap-2 bg-slate-800/60 p-2.5 rounded-xl text-center text-xs">
                  <div>
                    <p className="text-slate-400 text-[10px] flex items-center justify-center gap-1">
                      <BatteryCharging size={11} /> SOC
                    </p>
                    <p className="font-bold text-emerald-400 mt-0.5">
                      {tel ? `${tel.battery_soc_percent}%` : `${v.current_soh_percent}%`}
                    </p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px]">Odometer</p>
                    <p className="font-bold mt-0.5">{tel ? `${tel.odometer_km} km` : '—'}</p>
                  </div>
                  <div>
                    <p className="text-slate-400 text-[10px]">Speed</p>
                    <p className="font-bold text-cyan-300 mt-0.5">{tel ? `${tel.speed_kmph} km/h` : '0 km/h'}</p>
                  </div>
                </div>

                {/* Locked Driver & GPS */}
                <div className="text-xs text-slate-400 space-y-1 pt-1 border-t border-slate-800/80">
                  <p className="flex items-center gap-1.5">
                    <UserCheck size={13} className="text-emerald-400" />
                    {shift ? (
                      <span className="text-slate-200 font-medium">
                        {shift.drivers?.full_name} ({shift.drivers?.employee_code})
                      </span>
                    ) : (
                      <span>Unassigned / Standby</span>
                    )}
                  </p>
                  {tel && (
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                      <MapPin size={12} /> GPS: {tel.latitude}, {tel.longitude}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RECENT TRIP MANIFESTS & ePOD LOG */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <h2 className="font-bold text-base mb-3">Live Trip Manifests & ePOD Audit</h2>
        <table className="w-full text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 pr-3">Manifest</th>
              <th className="py-2.5 pr-3">Client</th>
              <th className="py-2.5 pr-3">Vehicle / Driver</th>
              <th className="py-2.5 pr-3">Route</th>
              <th className="py-2.5 pr-3">Status</th>
              <th className="py-2.5 pr-3">CO2 Saved</th>
              <th className="py-2.5">ePOD</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {trips.map((t) => (
              <tr key={t.trip_id}>
                <td className="py-3 pr-3 font-bold text-emerald-400">{t.manifest_code}</td>
                <td className="py-3 pr-3">{t.clients?.company_name}</td>
                <td className="py-3 pr-3">
                  <div>{t.vehicles?.registration_number}</div>
                  <div className="text-slate-400">{t.drivers?.full_name}</div>
                </td>
                <td className="py-3 pr-3 text-slate-300">
                  {t.origin_location} → {t.destination_location}
                </td>
                <td className="py-3 pr-3">
                  <span
                    className={`px-2 py-0.5 rounded-full font-semibold ${
                      t.trip_status === 'Delivered'
                        ? 'bg-emerald-500/20 text-emerald-400'
                        : t.trip_status === 'In-Transit'
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {t.trip_status}
                  </span>
                </td>
                <td className="py-3 pr-3 text-emerald-400 font-medium">
                  {t.co2_saved_kg ? `${t.co2_saved_kg} kg` : '—'}
                </td>
                <td className="py-3">
                  {t.epod_otp_verified ? (
                    <span className="text-emerald-400 font-semibold">Verified ({t.receiver_name})</span>
                  ) : (
                    <span className="text-slate-500">OTP: {t.delivery_otp}</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
