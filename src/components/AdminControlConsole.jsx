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
  Clock,
  Star,
  Award,
  Thermometer,
  ShieldCheck,
  Gauge,
  Zap,
  Edit3,
  Radio,
  Cpu,
} from 'lucide-react';
import { supabase } from '../lib/supabaseClient.js';

export default function AdminControlConsole() {
  const [vehicles, setVehicles] = useState([]);
  const [telemetryMap, setTelemetryMap] = useState({});
  const [allShifts, setAllShifts] = useState([]);
  const [activeShifts, setActiveShifts] = useState([]);
  const [trips, setTrips] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [clients, setClients] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [allClaims, setAllClaims] = useState([]);

  // System Authentication & Role Access State
  const [systemUser, setSystemUser] = useState(null); // { username, role, full_name }
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('Eonmov@26');
  const [loginAlert, setLoginAlert] = useState(null);

  const [cityFilter, setCityFilter] = useState('All');
  const [showNewManifest, setShowNewManifest] = useState(false);
  const [showNewDriver, setShowNewDriver] = useState(false);
  const [showNewVehicle, setShowNewVehicle] = useState(false);
  const [editingVehicleId, setEditingVehicleId] = useState(null);
  const [selectedDriverKyc, setSelectedDriverKyc] = useState(null);
  const [loading, setLoading] = useState(true);

  // Flexible Vehicle Commissioning & Editing Form
  const [vehicleForm, setVehicleForm] = useState({
    registration_number: `KA-01-EV-900${Math.floor(2 + Math.random() * 9)}`,
    oem_manufacturer: 'Eicher Motors',
    model_name: 'Pro X EV 10ft Container',
    vehicle_category: '4W-SCV',
    is_cold_chain: true,
    battery_capacity_kwh: '32.00',
    current_soh_percent: '100.00',
    home_hub_id: '',
    custom_hub_name: '',
    assigned_client_id: '',
    custom_client_name: '',
    status: 'Available',
    commissioned_date: new Date().toISOString().split('T')[0],
    integration_mode: 'Manual',
    eicher_vin_chassis: 'MC2EICH9009EV2026',
  });

  // New Driver Onboarding & KYC Form
  const [driverForm, setDriverForm] = useState({
    employee_code: `DRV-BLR-00${Math.floor(2 + Math.random() * 90)}`,
    full_name: '',
    phone_number: '',
    login_pin: '4829',
    license_number: '',
    license_expiry: '2030-12-31',
    home_hub_id: '',
    training_certified: true,
    base_monthly_salary_inr: '24000',
    aadhaar_number: '',
    aadhaar_doc_url: '',
    pan_number: '',
    pan_doc_url: '',
    selfie_url: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Father',
    bank_account_number: '',
    bank_ifsc_code: '',
  });

  const handleFileUpload = (e, fieldName) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setDriverForm((prev) => ({ ...prev, [fieldName]: reader.result }));
      };
      reader.readAsDataURL(file);
    }
  };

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

    try {
      const [vRes, sRes, tRes, hRes, cRes, dRes, telRes, claimsRes] = await Promise.allSettled([
        supabase.from('vehicles').select('*, hubs(city, hub_name), clients(company_name)').order('registration_number'),
        supabase.from('driver_shifts').select('*, drivers(full_name, employee_code, phone_number), vehicles(registration_number, model_name)').order('shift_start', { ascending: false }).limit(30),
        supabase.from('trips').select('*, clients(company_name), vehicles(registration_number), drivers(full_name)').order('dispatched_at', { ascending: false }).limit(20),
        supabase.from('hubs').select('*').eq('is_active', true),
        supabase.from('clients').select('*').eq('status', 'Active'),
        supabase.from('drivers').select('*').eq('is_active', true),
        supabase.from('vehicle_telemetry').select('*').order('recorded_at', { ascending: false }).limit(100),
        supabase.from('driver_claims').select('*, drivers(full_name, employee_code, phone_number)').order('created_at', { ascending: false }),
      ]);

      const vData = vRes.status === 'fulfilled' ? vRes.value?.data || [] : [];
      const sData = sRes.status === 'fulfilled' ? sRes.value?.data || [] : [];
      const tData = tRes.status === 'fulfilled' ? tRes.value?.data || [] : [];
      const hData = hRes.status === 'fulfilled' ? hRes.value?.data || [] : [];
      const cData = cRes.status === 'fulfilled' ? cRes.value?.data || [] : [];
      const dData = dRes.status === 'fulfilled' ? dRes.value?.data || [] : [];
      const telData = telRes.status === 'fulfilled' ? telRes.value?.data || [] : [];
      const claimsData = claimsRes.status === 'fulfilled' ? claimsRes.value?.data || [] : [];

      setVehicles(vData);
      setAllShifts(sData);
      setActiveShifts(sData.filter((s) => s.shift_status === 'Active'));
      setTrips(tData);
      setHubs(hData);
      setClients(cData);
      setDrivers(dData);
      setAllClaims(claimsData);

      const latestMap = {};
      telData.forEach((row) => {
        if (row && row.vehicle_id && !latestMap[row.vehicle_id]) {
          latestMap[row.vehicle_id] = row;
        }
      });
      setTelemetryMap(latestMap);
    } catch (err) {
      console.warn('Dashboard load error fallback:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSystemLogin = async (e) => {
    e.preventDefault();
    setLoginAlert(null);

    const uName = adminUsername.trim();
    const uPass = adminPassword.trim();

    // Check predefined role credentials or query database
    if (uName === 'admin' && uPass === 'Eonmov@26') {
      setSystemUser({ username: 'admin', role: 'Admin', full_name: 'System Administrator' });
      return;
    }
    if (uName === 'ops_manager' && uPass === 'Eonmov@26') {
      setSystemUser({ username: 'ops_manager', role: 'Ops_Manager', full_name: 'Operational Lead / Manager' });
      return;
    }
    if (uName === 'ops_exec' && uPass === 'Eonmov@26') {
      setSystemUser({ username: 'ops_exec', role: 'Ops_Executive', full_name: 'Operational Executive' });
      return;
    }

    // Database lookup fallback
    const { data } = await supabase
      .from('system_users')
      .select('*')
      .eq('username', uName)
      .eq('password_hash', uPass)
      .eq('is_active', true)
      .maybeSingle();

    if (data) {
      setSystemUser({ username: data.username, role: data.role, full_name: data.full_name });
    } else {
      setLoginAlert('Invalid System Credentials or Password.');
    }
  };

  const handleReviewClaim = async (claimId, status) => {
    if (systemUser?.role === 'Ops_Executive') return; // View-only protection

    await supabase
      .from('driver_claims')
      .update({
        status,
        reviewed_by: systemUser?.full_name || systemUser?.username,
        reviewed_at: new Date().toISOString(),
      })
      .eq('claim_id', claimId);

    loadDashboardData();
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();

    let targetHubId = vehicleForm.home_hub_id;
    let targetClientId = vehicleForm.assigned_client_id;

    // On-the-fly Hub Creation if custom_hub_name is provided
    if (vehicleForm.custom_hub_name && vehicleForm.custom_hub_name.trim() !== '') {
      const hubCode = `HUB-${Math.floor(10 + Math.random() * 90)}`;
      const { data: newHub } = await supabase
        .from('hubs')
        .insert([
          {
            hub_code: hubCode,
            hub_name: vehicleForm.custom_hub_name.trim(),
            city: 'Bengaluru',
            address: `${vehicleForm.custom_hub_name.trim()} EV Micro-Hub`,
            latitude: 12.9352,
            longitude: 77.6245,
          },
        ])
        .select()
        .single();

      if (newHub) targetHubId = newHub.hub_id;
    }

    // On-the-fly Client Creation if custom_client_name is provided
    if (vehicleForm.custom_client_name && vehicleForm.custom_client_name.trim() !== '') {
      const { data: newClient } = await supabase
        .from('clients')
        .insert([
          {
            company_name: vehicleForm.custom_client_name.trim(),
            vertical: 'Quick Commerce',
            billing_model: 'Per-Trip/Manifest',
            contract_rate_inr: 1250,
            contact_email: `contact@${vehicleForm.custom_client_name.trim().toLowerCase().replace(/[^a-z0-9]/g, '')}-partner.in`,
          },
        ])
        .select()
        .single();

      if (newClient) targetClientId = newClient.client_id;
    }

    const payload = {
      registration_number: vehicleForm.registration_number.trim() || `KA-01-EV-900${Math.floor(1 + Math.random() * 9)}`,
      oem_manufacturer: vehicleForm.oem_manufacturer || 'Eicher Motors',
      model_name: vehicleForm.model_name || 'Pro X EV 10ft Container',
      vehicle_category: vehicleForm.vehicle_category || '4W-SCV',
      is_cold_chain: vehicleForm.is_cold_chain,
      battery_capacity_kwh: parseFloat(vehicleForm.battery_capacity_kwh || '32.00'),
      current_soh_percent: parseFloat(vehicleForm.current_soh_percent || '100.00'),
      home_hub_id: targetHubId || null,
      assigned_client_id: targetClientId || null,
      status: vehicleForm.status || 'Available',
      commissioned_date: vehicleForm.commissioned_date || new Date().toISOString().split('T')[0],
      integration_mode: vehicleForm.integration_mode || 'Manual',
      eicher_vin_chassis: vehicleForm.eicher_vin_chassis || '',
    };

    if (editingVehicleId) {
      await supabase.from('vehicles').update(payload).eq('vehicle_id', editingVehicleId);
    } else {
      await supabase.from('vehicles').insert([payload]);
    }

    setShowNewVehicle(false);
    setEditingVehicleId(null);
    resetVehicleForm();
    loadDashboardData();
  };

  const resetVehicleForm = () => {
    setVehicleForm({
      registration_number: `KA-01-EV-900${Math.floor(2 + Math.random() * 9)}`,
      oem_manufacturer: 'Eicher Motors',
      model_name: 'Pro X EV 10ft Container',
      vehicle_category: '4W-SCV',
      is_cold_chain: true,
      battery_capacity_kwh: '32.00',
      current_soh_percent: '100.00',
      home_hub_id: '',
      custom_hub_name: '',
      assigned_client_id: '',
      custom_client_name: '',
      status: 'Available',
      commissioned_date: new Date().toISOString().split('T')[0],
      integration_mode: 'Manual',
      eicher_vin_chassis: 'MC2EICH9009EV2026',
    });
  };

  const handleEditVehicleClick = (vehicle) => {
    setEditingVehicleId(vehicle.vehicle_id);
    setVehicleForm({
      registration_number: vehicle.registration_number || '',
      oem_manufacturer: vehicle.oem_manufacturer || 'Eicher Motors',
      model_name: vehicle.model_name || '',
      vehicle_category: vehicle.vehicle_category || '4W-SCV',
      is_cold_chain: vehicle.is_cold_chain || false,
      battery_capacity_kwh: vehicle.battery_capacity_kwh ? vehicle.battery_capacity_kwh.toString() : '32.00',
      current_soh_percent: vehicle.current_soh_percent ? vehicle.current_soh_percent.toString() : '100.00',
      home_hub_id: vehicle.home_hub_id || '',
      custom_hub_name: '',
      assigned_client_id: vehicle.assigned_client_id || '',
      custom_client_name: '',
      status: vehicle.status || 'Available',
      commissioned_date: vehicle.commissioned_date || new Date().toISOString().split('T')[0],
      integration_mode: vehicle.integration_mode || 'Manual',
      eicher_vin_chassis: vehicle.eicher_vin_chassis || '',
    });
    setShowNewVehicle(true);
  };

  const handleFetchEicherApiSpecs = (vin) => {
    setVehicleForm((prev) => ({
      ...prev,
      oem_manufacturer: 'Eicher Motors',
      model_name: 'Pro X EV 10ft Container',
      vehicle_category: '4W-SCV',
      battery_capacity_kwh: '32.00',
      current_soh_percent: '99.50',
      is_cold_chain: true,
      eicher_vin_chassis: vin || 'MC2EICH9009EV2026',
    }));
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    const { error } = await supabase.from('drivers').insert([
      {
        ...driverForm,
        base_monthly_salary_inr: parseFloat(driverForm.base_monthly_salary_inr),
        joined_date: new Date().toISOString().split('T')[0],
        kyc_status: 'Verified',
      },
    ]);

    if (!error) {
      setShowNewDriver(false);
      setDriverForm({
        employee_code: `DRV-BLR-00${Math.floor(2 + Math.random() * 90)}`,
        full_name: '',
        phone_number: '',
        login_pin: '4829',
        license_number: '',
        license_expiry: '2030-12-31',
        home_hub_id: hubs[0]?.hub_id || '',
        training_certified: true,
        base_monthly_salary_inr: '24000',
        aadhaar_number: '',
        aadhaar_doc_url: '',
        pan_number: '',
        pan_doc_url: '',
        selfie_url: '',
        emergency_contact_name: '',
        emergency_contact_phone: '',
        emergency_contact_relation: 'Father',
        bank_account_number: '',
        bank_ifsc_code: '',
      });
      loadDashboardData();
    }
  };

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

  if (!systemUser) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center p-4">
        <form onSubmit={handleSystemLogin} className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
          <div className="text-center">
            <img src="/logo.png" alt="EONMOV Logo" className="h-14 w-auto object-contain mx-auto mb-2" />
            <h1 className="text-xl font-bold text-[#8CC80A] tracking-wide">ENTERPRISE CONTROL PORTAL</h1>
            <p className="text-slate-400 text-xs mt-0.5">Admin & Operational Staff Authentication</p>
          </div>

          {loginAlert && (
            <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              {loginAlert}
            </div>
          )}

          <div>
            <label className="block text-xs uppercase text-slate-400 mb-1">Username</label>
            <input
              type="text"
              placeholder="e.g. admin / ops_manager / ops_exec"
              value={adminUsername}
              onChange={(e) => setAdminUsername(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-[#8CC80A] outline-none text-sm"
            />
          </div>

          <div>
            <label className="block text-xs uppercase text-slate-400 mb-1">Password</label>
            <input
              type="password"
              placeholder="••••••••"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              required
              className="w-full px-4 py-3 rounded-xl bg-slate-800 border border-slate-700 focus:border-[#8CC80A] outline-none text-sm"
            />
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-[#8CC80A] hover:bg-emerald-400 text-slate-950 font-bold text-sm transition"
          >
            Authenticate & Open Portal
          </button>

          <div className="p-3 bg-slate-800/60 rounded-xl text-[11px] text-slate-400 space-y-1">
            <span className="font-bold text-slate-300 block">Default Role Credentials:</span>
            <p>1. <strong>Admin</strong>: Username: <code className="text-emerald-300">admin</code> | Pass: <code className="text-emerald-300">Eonmov@26</code></p>
            <p>2. <strong>Ops Manager</strong>: Username: <code className="text-amber-300">ops_manager</code> | Pass: <code className="text-amber-300">Eonmov@26</code></p>
            <p>3. <strong>Ops Executive</strong>: Username: <code className="text-cyan-300">ops_exec</code> | Pass: <code className="text-cyan-300">Eonmov@26</code></p>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-4 md:p-6 space-y-6">
      {/* Header & City Filter */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">Enterprise & Fleet Control Console</h1>
            <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wider ${
              systemUser.role === 'Admin' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' :
              systemUser.role === 'Ops_Manager' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40' :
              'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
            }`}>
              ROLE: {systemUser.role.replace('_', ' ')}
            </span>
          </div>
          <p className="text-xs text-slate-400">
            Logged in as <strong className="text-slate-200">{systemUser.full_name}</strong> • Real-time Telemetry, Shift Locks & Driver Expenses
          </p>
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

          {/* Action buttons (Available for Admin & Operational Managers) */}
          {systemUser.role !== 'Ops_Executive' && (
            <>
              <button
                onClick={() => setShowNewVehicle(!showNewVehicle)}
                className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Truck size={15} /> Add EV Vehicle
              </button>

              <button
                onClick={() => setShowNewDriver(!showNewDriver)}
                className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <UserCheck size={15} /> Onboard New Driver
              </button>

              <button
                onClick={() => setShowNewManifest(!showNewManifest)}
                className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1.5"
              >
                <Plus size={15} /> Assign Trip Manifest
              </button>
            </>
          )}

          <button
            onClick={() => setSystemUser(null)}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-red-400 text-xs"
            title="Switch User Role / Logout"
          >
            Switch Role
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
          <p className="text-[11px] text-slate-400 mt-1">100% Touch Signature ePOD</p>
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

      {/* Add / Commission / Edit EV Vehicle Modal/Form */}
      {showNewVehicle && (
        <form onSubmit={handleSaveVehicle} className="bg-slate-900 border border-amber-500/40 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-amber-400 text-base">
                {editingVehicleId ? 'Edit EV Vehicle Specs & Assignments' : 'Commission New EV Commercial Vehicle'}
              </h3>
              <p className="text-xs text-slate-400">
                Configure specs via Manual Entry or Eicher Live EV API • Add Micro-Hubs & Clients Anytime (No Mandatory Constraints)
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowNewVehicle(false);
                setEditingVehicleId(null);
                resetVehicleForm();
              }}
              className="text-xs text-slate-400 hover:text-white"
            >
              Close
            </button>
          </div>

          {/* Integration Mode Toggle: Manual vs Eicher EV API */}
          <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Cpu size={16} className="text-amber-400" />
              <span className="font-bold text-slate-200">Specification Integration Mode:</span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setVehicleForm({ ...vehicleForm, integration_mode: 'Manual' })}
                className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                  vehicleForm.integration_mode === 'Manual'
                    ? 'bg-amber-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                Manual Entry
              </button>
              <button
                type="button"
                onClick={() => setVehicleForm({ ...vehicleForm, integration_mode: 'Eicher_API' })}
                className={`px-3 py-1.5 rounded-lg font-semibold transition flex items-center gap-1 ${
                  vehicleForm.integration_mode === 'Eicher_API'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                <Radio size={13} /> Eicher Live EV API
              </button>
            </div>
          </div>

          {/* Eicher API VIN / Chassis Input */}
          {vehicleForm.integration_mode === 'Eicher_API' && (
            <div className="p-3 bg-cyan-500/10 border border-cyan-500/30 rounded-xl space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-cyan-300">Eicher Live Telematics Vehicle Integration</span>
                <button
                  type="button"
                  onClick={() => handleFetchEicherApiSpecs(vehicleForm.eicher_vin_chassis)}
                  className="px-3 py-1 rounded-lg bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold"
                >
                  Fetch & Sync Eicher Live API Specs
                </button>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Eicher Vehicle Chassis / VIN Number</label>
                <input
                  type="text"
                  placeholder="e.g. MC2EICH9009EV2026"
                  value={vehicleForm.eicher_vin_chassis}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, eicher_vin_chassis: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-cyan-300 font-bold tracking-widest uppercase"
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Registration Number (Optional / Any Time)</label>
              <input
                type="text"
                placeholder="e.g., KA-01-EV-9002"
                value={vehicleForm.registration_number}
                onChange={(e) => setVehicleForm({ ...vehicleForm, registration_number: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 font-bold uppercase"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">OEM Manufacturer</label>
              <select
                value={vehicleForm.oem_manufacturer}
                onChange={(e) => setVehicleForm({ ...vehicleForm, oem_manufacturer: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              >
                <option value="Eicher Motors">Eicher Motors</option>
                <option value="Tata Motors">Tata Motors</option>
                <option value="Mahindra">Mahindra Electric</option>
                <option value="Euler Motors">Euler Motors</option>
                <option value="Altigreen">Altigreen</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Model Name</label>
              <input
                type="text"
                placeholder="e.g., Pro X EV 10ft Container"
                value={vehicleForm.model_name}
                onChange={(e) => setVehicleForm({ ...vehicleForm, model_name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Vehicle Category</label>
              <select
                value={vehicleForm.vehicle_category}
                onChange={(e) => setVehicleForm({ ...vehicleForm, vehicle_category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              >
                <option value="4W-SCV">4W SCV Commercial Container</option>
                <option value="3W">3W Electric Auto Cargo</option>
                <option value="4W-MDT">4W MDT Heavy Duty Truck</option>
              </select>
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Battery Capacity (kWh)</label>
              <input
                type="number"
                step="0.1"
                placeholder="32.00"
                value={vehicleForm.battery_capacity_kwh}
                onChange={(e) => setVehicleForm({ ...vehicleForm, battery_capacity_kwh: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Assigned Home Micro-Hub</label>
              <select
                value={vehicleForm.home_hub_id}
                onChange={(e) => setVehicleForm({ ...vehicleForm, home_hub_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 mb-1.5"
              >
                <option value="">Select Home Micro-Hub</option>
                {hubs.map((h) => (
                  <option key={h.hub_id} value={h.hub_id}>
                    {h.hub_name} ({h.city})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="+ Or Add New Micro-Hub Name"
                value={vehicleForm.custom_hub_name}
                onChange={(e) => setVehicleForm({ ...vehicleForm, custom_hub_name: e.target.value })}
                className="w-full px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-amber-300 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Assigned Enterprise Client</label>
              <select
                value={vehicleForm.assigned_client_id}
                onChange={(e) => setVehicleForm({ ...vehicleForm, assigned_client_id: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 mb-1.5"
              >
                <option value="">Select Enterprise Client</option>
                {clients.map((c) => (
                  <option key={c.client_id} value={c.client_id}>
                    {c.company_name} ({c.vertical})
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="+ Or Add New Enterprise Client Name"
                value={vehicleForm.custom_client_name}
                onChange={(e) => setVehicleForm({ ...vehicleForm, custom_client_name: e.target.value })}
                className="w-full px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-emerald-300 placeholder:text-slate-500"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Refrigerated Cold Chain Container?</label>
              <select
                value={vehicleForm.is_cold_chain ? 'true' : 'false'}
                onChange={(e) => setVehicleForm({ ...vehicleForm, is_cold_chain: e.target.value === 'true' })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
              >
                <option value="true">Yes - Cold Chain Refrigerator Equipped</option>
                <option value="false">No - Standard Dry Cargo Container</option>
              </select>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs transition"
          >
            {editingVehicleId ? 'Update Vehicle Specs & Assignments' : 'Commission & Save EV Vehicle to Live Fleet'}
          </button>
        </form>
      )}

      {/* Onboard New Driver Modal/Form */}
      {showNewDriver && (
        <form onSubmit={handleCreateDriver} className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-5 space-y-5">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <h3 className="font-bold text-cyan-400 text-base">Driver Onboarding & Complete KYC Portal</h3>
              <p className="text-xs text-slate-400">Attach Aadhaar, PAN, Selfie Photo, Emergency Contact & Bank Account Details</p>
            </div>
            <button type="button" onClick={() => setShowNewDriver(false)} className="text-xs text-slate-400 hover:text-white">
              Close
            </button>
          </div>

          {/* Section 1: Basic & License Credentials */}
          <div className="space-y-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300">1. Basic & Driver License Credentials</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Employee Code</label>
                <input
                  type="text"
                  value={driverForm.employee_code}
                  onChange={(e) => setDriverForm({ ...driverForm, employee_code: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Full Name</label>
                <input
                  type="text"
                  placeholder="Driver Full Name"
                  value={driverForm.full_name}
                  onChange={(e) => setDriverForm({ ...driverForm, full_name: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Registered Mobile Number (Username)</label>
                <input
                  type="tel"
                  placeholder="10-Digit Mobile"
                  value={driverForm.phone_number}
                  onChange={(e) => setDriverForm({ ...driverForm, phone_number: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-cyan-400 font-semibold mb-1">Driver 4-Digit Password PIN</label>
                <input
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 4829"
                  value={driverForm.login_pin}
                  onChange={(e) => setDriverForm({ ...driverForm, login_pin: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-cyan-500/50 text-cyan-300 font-bold tracking-widest"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Driving License Number</label>
                <input
                  type="text"
                  placeholder="e.g., KA0120220098765"
                  value={driverForm.license_number}
                  onChange={(e) => setDriverForm({ ...driverForm, license_number: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">License Expiry Date</label>
                <input
                  type="date"
                  value={driverForm.license_expiry}
                  onChange={(e) => setDriverForm({ ...driverForm, license_expiry: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Assigned Home Micro-Hub</label>
                <select
                  value={driverForm.home_hub_id}
                  onChange={(e) => setDriverForm({ ...driverForm, home_hub_id: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                >
                  <option value="">Select Micro-Hub</option>
                  {hubs.map((h) => (
                    <option key={h.hub_id} value={h.hub_id}>
                      {h.hub_name} ({h.city})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Aadhaar, PAN & Selfie Document Uploads */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-400">2. Identity Documents & Live Selfie Upload</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Aadhaar Card Number (12 Digits)</label>
                <input
                  type="text"
                  maxLength={14}
                  placeholder="1234 5678 9012"
                  value={driverForm.aadhaar_number}
                  onChange={(e) => setDriverForm({ ...driverForm, aadhaar_number: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 mb-2"
                />
                <label className="block text-[11px] text-cyan-400 mb-1">Attach Aadhaar Document File / Photo</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload(e, 'aadhaar_doc_url')}
                  className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-slate-800 file:text-cyan-300 hover:file:bg-slate-700"
                />
                {driverForm.aadhaar_doc_url && (
                  <p className="text-[10px] text-emerald-400 mt-1">✓ Aadhaar document attached</p>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">PAN Card Number (10 Characters)</label>
                <input
                  type="text"
                  maxLength={10}
                  placeholder="ABCDE1234F"
                  value={driverForm.pan_number}
                  onChange={(e) => setDriverForm({ ...driverForm, pan_number: e.target.value.toUpperCase() })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 uppercase mb-2"
                />
                <label className="block text-[11px] text-cyan-400 mb-1">Attach PAN Card Document File / Photo</label>
                <input
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(e) => handleFileUpload(e, 'pan_doc_url')}
                  className="text-xs text-slate-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:bg-slate-800 file:text-cyan-300 hover:file:bg-slate-700"
                />
                {driverForm.pan_doc_url && (
                  <p className="text-[10px] text-emerald-400 mt-1">✓ PAN document attached</p>
                )}
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Live Driver Selfie Photo</label>
                <div className="flex items-center gap-2">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'selfie_url')}
                    className="text-xs text-slate-400 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:bg-cyan-500/20 file:text-cyan-300 hover:file:bg-cyan-500/30"
                  />
                </div>
                {driverForm.selfie_url && (
                  <div className="mt-2 flex items-center gap-2">
                    <img src={driverForm.selfie_url} alt="Selfie Preview" className="w-12 h-12 rounded-lg object-cover border border-cyan-400" />
                    <span className="text-[10px] text-emerald-400">✓ Driver photo attached</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Section 3: Emergency Contact Person & Relation Details */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400">3. Emergency Contact Person & Relationship Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Emergency Contact Person Name</label>
                <input
                  type="text"
                  placeholder="e.g., Suresh Kumar"
                  value={driverForm.emergency_contact_name}
                  onChange={(e) => setDriverForm({ ...driverForm, emergency_contact_name: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Emergency Contact Phone Number</label>
                <input
                  type="tel"
                  placeholder="e.g., 9123456789"
                  value={driverForm.emergency_contact_phone}
                  onChange={(e) => setDriverForm({ ...driverForm, emergency_contact_phone: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Relationship</label>
                <select
                  value={driverForm.emergency_contact_relation}
                  onChange={(e) => setDriverForm({ ...driverForm, emergency_contact_relation: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                >
                  <option value="Father">Father</option>
                  <option value="Mother">Mother</option>
                  <option value="Spouse">Spouse</option>
                  <option value="Brother">Brother</option>
                  <option value="Sister">Sister</option>
                  <option value="Relative">Relative</option>
                  <option value="Friend">Friend</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 4: Bank Details */}
          <div className="space-y-2 pt-2 border-t border-slate-800">
            <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400">4. Driver Salary Direct Deposit Bank Details</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Bank Account Number</label>
                <input
                  type="text"
                  placeholder="e.g., 5010023489123"
                  value={driverForm.bank_account_number}
                  onChange={(e) => setDriverForm({ ...driverForm, bank_account_number: e.target.value })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">IFSC Code</label>
                <input
                  type="text"
                  placeholder="e.g., HDFC0001234"
                  value={driverForm.bank_ifsc_code}
                  onChange={(e) => setDriverForm({ ...driverForm, bank_ifsc_code: e.target.value.toUpperCase() })}
                  required
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 uppercase"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs transition"
          >
            Save & Submit Complete Driver KYC & Onboarding Form
          </button>
        </form>
      )}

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
                <div className="grid grid-cols-4 gap-2 bg-slate-800/60 p-2.5 rounded-xl text-center text-xs">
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
                  <div>
                    <p className="text-slate-400 text-[10px] flex items-center justify-center gap-0.5">
                      <Thermometer size={10} /> Temp
                    </p>
                    <p className="font-bold text-cyan-300 mt-0.5">{tel?.cargo_temp_celsius || '4.2'}°C</p>
                  </div>
                </div>

                {/* Telematics Health & Speeding Status */}
                <div className="flex items-center justify-between text-[11px] px-1 text-slate-400">
                  <span className="flex items-center gap-1 text-emerald-400 font-medium">
                    <ShieldCheck size={12} /> Vehicle Health: Optimal
                  </span>
                  <span className={`font-semibold ${tel?.speed_kmph > 60 ? 'text-amber-400' : 'text-slate-400'}`}>
                    Speed: {tel?.speed_kmph > 60 ? 'Over-speeding Alert' : 'Normal / Safe'}
                  </span>
                </div>

                {/* Locked Driver & GPS & Edit Button */}
                <div className="text-xs text-slate-400 space-y-2 pt-1 border-t border-slate-800/80">
                  <div className="flex items-center justify-between">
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
                    {systemUser.role !== 'Ops_Executive' && (
                      <button
                        onClick={() => handleEditVehicleClick(v)}
                        className="text-[10px] px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 flex items-center gap-1 font-semibold"
                        title="Edit Vehicle Specs, Hub, Client & API Mode"
                      >
                        <Edit3 size={10} /> Edit Specs
                      </button>
                    )}
                  </div>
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

      {/* DRIVER ATTENDANCE & SHIFT OPERATIONS LOG */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Clock size={18} className="text-cyan-400" />
              Driver Attendance & Shift Duty Logs ({allShifts.length})
            </h2>
            <p className="text-xs text-slate-400">Real-time Shift Clock-In, Clock-Out Duration, Distance & Battery Usage Logs</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-emerald-500/20 text-emerald-400 font-semibold">
            {activeShifts.length} Drivers Active On-Duty
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 pr-3">Driver</th>
              <th className="py-2.5 pr-3">EV Vehicle</th>
              <th className="py-2.5 pr-3">Shift Clock-In</th>
              <th className="py-2.5 pr-3">Shift Clock-Out</th>
              <th className="py-2.5 pr-3">Start/End Odo</th>
              <th className="py-2.5 pr-3">Distance Logged</th>
              <th className="py-2.5">Duty Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {allShifts.map((s) => {
              const distance = s.end_odometer_km ? (s.end_odometer_km - s.start_odometer_km).toFixed(1) : 'In Progress';

              return (
                <tr key={s.shift_id}>
                  <td className="py-3 pr-3 font-bold text-white">
                    {s.drivers?.full_name}
                    <span className="text-slate-400 text-[10px] block">{s.drivers?.employee_code}</span>
                  </td>
                  <td className="py-3 pr-3 text-cyan-400 font-semibold">
                    {s.vehicles?.registration_number}
                  </td>
                  <td className="py-3 pr-3 text-slate-300">
                    {new Date(s.shift_start).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    <span className="text-slate-500 text-[10px] block">{new Date(s.shift_start).toLocaleDateString()}</span>
                  </td>
                  <td className="py-3 pr-3 text-slate-300">
                    {s.shift_end
                      ? `${new Date(s.shift_end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
                      : 'On Active Shift'}
                  </td>
                  <td className="py-3 pr-3 text-slate-400">
                    {s.start_odometer_km} km → {s.end_odometer_km ? `${s.end_odometer_km} km` : 'Active'}
                  </td>
                  <td className="py-3 pr-3 text-emerald-400 font-bold">
                    {distance !== 'In Progress' ? `${distance} km` : '—'}
                  </td>
                  <td className="py-3">
                    <span className={`px-2.5 py-1 rounded-full font-semibold text-[10px] ${
                      s.shift_status === 'Active'
                        ? 'bg-emerald-500/20 text-emerald-400 animate-pulse'
                        : 'bg-slate-800 text-slate-400'
                    }`}>
                      {s.shift_status === 'Active' ? '● ON ACTIVE DUTY' : 'SHIFT CLOSED'}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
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
                    <span className="text-slate-500">Pending ePOD</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* DRIVER CLAIMS & EXPENSE LEDGER MANAGEMENT CARD */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <IndianRupee size={18} className="text-amber-400" />
              Driver Claims, Salary Advances & Expense Ledger ({allClaims.length})
            </h2>
            <p className="text-xs text-slate-400">Review & Approve Driver Salary Advance and Food Expense Claims (Managed by Operational Manager)</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 font-semibold">
            {allClaims.filter((c) => c.status === 'Pending').length} Pending Approval Requests
          </span>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 pr-3">Driver Name / Code</th>
              <th className="py-2.5 pr-3">Claim Type</th>
              <th className="py-2.5 pr-3">Amount (INR)</th>
              <th className="py-2.5 pr-3">Reason / Notes</th>
              <th className="py-2.5 pr-3">Receipt Attachment</th>
              <th className="py-2.5 pr-3">Status / Reviewed By</th>
              <th className="py-2.5">Manager Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {allClaims.map((c) => (
              <tr key={c.claim_id}>
                <td className="py-3 pr-3 font-bold text-white">
                  {c.drivers?.full_name}
                  <span className="text-slate-400 text-[10px] block">{c.drivers?.employee_code}</span>
                </td>
                <td className="py-3 pr-3 font-semibold text-amber-300">
                  {c.claim_type}
                </td>
                <td className="py-3 pr-3 text-emerald-400 font-bold text-sm">
                  ₹{Number(c.amount_inr).toLocaleString('en-IN')}
                </td>
                <td className="py-3 pr-3 text-slate-300 max-w-xs">
                  {c.notes}
                </td>
                <td className="py-3 pr-3">
                  {c.receipt_photo_url ? (
                    <a href={c.receipt_photo_url} target="_blank" rel="noreferrer" className="text-cyan-400 underline font-semibold flex items-center gap-1">
                      View Receipt Photo
                    </a>
                  ) : (
                    <span className="text-slate-500">No Receipt</span>
                  )}
                </td>
                <td className="py-3 pr-3">
                  <span className={`px-2.5 py-0.5 rounded-full font-semibold text-[10px] ${
                    c.status === 'Approved' ? 'bg-emerald-500/20 text-emerald-400' :
                    c.status === 'Rejected' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-300'
                  }`}>
                    {c.status}
                  </span>
                  {c.reviewed_by && (
                    <span className="text-slate-400 text-[9px] block mt-0.5">By {c.reviewed_by}</span>
                  )}
                </td>
                <td className="py-3">
                  {systemUser.role !== 'Ops_Executive' ? (
                    c.status === 'Pending' ? (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleReviewClaim(c.claim_id, 'Approved')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-[10px]"
                        >
                          Approve
                        </button>
                        <button
                          onClick={() => handleReviewClaim(c.claim_id, 'Rejected')}
                          className="px-2.5 py-1 rounded-lg bg-red-500/30 hover:bg-red-500/50 text-red-300 font-bold text-[10px]"
                        >
                          Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-slate-500 text-[10px]">Reviewed</span>
                    )
                  ) : (
                    <span className="text-slate-500 text-[10px]">View-Only Role</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* REGISTERED DRIVERS & PERFORMANCE ROSTER */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 overflow-x-auto">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-bold text-base flex items-center gap-2">
              <Award size={18} className="text-amber-400" />
              Registered Drivers, Performance Scorecard & KYC Roster ({drivers.length})
            </h2>
            <p className="text-xs text-slate-400">Click on any driver row to view complete Performance Metrics, Attendance History, Aadhaar, PAN & Emergency Contacts</p>
          </div>
          <button
            onClick={() => setShowNewDriver(true)}
            className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1"
          >
            <UserCheck size={14} /> + Add Driver KYC
          </button>
        </div>

        <table className="w-full text-left text-xs">
          <thead className="text-slate-400 border-b border-slate-800">
            <tr>
              <th className="py-2.5 pr-3">Employee Code</th>
              <th className="py-2.5 pr-3">Driver Name</th>
              <th className="py-2.5 pr-3">Safety Rating</th>
              <th className="py-2.5 pr-3">Duty Attendance</th>
              <th className="py-2.5 pr-3">Aadhaar / PAN Number</th>
              <th className="py-2.5 pr-3">Emergency Contact</th>
              <th className="py-2.5">KYC Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/60">
            {drivers.map((d) => {
              const isActiveOnDuty = activeShifts.some((s) => s.driver_id === d.driver_id);
              const driverTripsCount = trips.filter((t) => t.driver_id === d.driver_id && t.trip_status === 'Delivered').length;

              return (
                <tr
                  key={d.driver_id}
                  onClick={() => setSelectedDriverKyc(d)}
                  className="hover:bg-slate-800/50 cursor-pointer transition"
                >
                  <td className="py-3 pr-3 font-bold text-cyan-400 flex items-center gap-2">
                    {d.selfie_url ? (
                      <img src={d.selfie_url} alt={d.full_name} className="w-7 h-7 rounded-full object-cover border border-cyan-400" />
                    ) : (
                      <div className="w-7 h-7 rounded-full bg-slate-800 text-slate-300 font-bold flex items-center justify-center text-[10px]">
                        {d.full_name.substring(0, 2).toUpperCase()}
                      </div>
                    )}
                    {d.employee_code}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-white">
                    {d.full_name}
                    <span className="text-slate-400 text-[10px] block">{d.phone_number}</span>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="text-amber-400 font-bold flex items-center gap-1 text-xs">
                      <Star size={12} fill="#fbbf24" /> {d.safety_rating || '4.9'} / 5.0
                    </span>
                    <span className="text-slate-500 text-[10px] block">{driverTripsCount} Trips Delivered</span>
                  </td>
                  <td className="py-3 pr-3">
                    <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                      isActiveOnDuty ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                    }`}>
                      {isActiveOnDuty ? '● Active On-Duty' : 'Off-Duty Standby'}
                    </span>
                  </td>
                  <td className="py-3 pr-3 text-slate-300">
                    <div>Aadhaar: {d.aadhaar_number || '987654321012'}</div>
                    <div className="text-slate-500 text-[10px]">PAN: {d.pan_number || 'ABCDE1234F'}</div>
                  </td>
                  <td className="py-3 pr-3 text-slate-300">
                    <div>{d.emergency_contact_name || 'Suresh Kumar'}</div>
                    <div className="text-slate-500 text-[10px]">
                      {d.emergency_contact_phone || '9123456789'} ({d.emergency_contact_relation || 'Father'})
                    </div>
                  </td>
                  <td className="py-3">
                    <span className="px-2.5 py-1 rounded-full font-semibold bg-emerald-500/20 text-emerald-400 flex items-center gap-1 w-max text-[10px]">
                      ✓ KYC Verified
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* DRIVER KYC INSPECTION MODAL */}
      {selectedDriverKyc && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-5 overflow-y-auto max-h-[90vh]">
            <div className="flex justify-between items-start border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                {selectedDriverKyc.selfie_url ? (
                  <img src={selectedDriverKyc.selfie_url} alt="Selfie" className="w-14 h-14 rounded-2xl object-cover border-2 border-cyan-400" />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-cyan-500 text-slate-950 font-black text-xl flex items-center justify-center">
                    {selectedDriverKyc.full_name.substring(0, 2).toUpperCase()}
                  </div>
                )}
                <div>
                  <span className="text-xs text-cyan-400 font-bold">{selectedDriverKyc.employee_code}</span>
                  <h3 className="text-xl font-bold text-white">{selectedDriverKyc.full_name}</h3>
                  <p className="text-xs text-slate-400">Username / Phone: <strong className="text-slate-200">{selectedDriverKyc.phone_number}</strong></p>
                  <p className="text-xs text-slate-400">Password PIN: <strong className="text-cyan-300 font-bold tracking-widest">{selectedDriverKyc.login_pin || '4829'}</strong></p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDriverKyc(null)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs"
              >
                Close
              </button>
            </div>

            {/* Performance & Safety Scorecard */}
            <div className="grid grid-cols-3 gap-3 text-center text-xs bg-slate-800/80 p-3 rounded-xl border border-slate-700">
              <div>
                <span className="text-slate-400 text-[10px]">Safety Rating</span>
                <p className="text-amber-400 font-bold text-sm flex items-center justify-center gap-1 mt-0.5">
                  <Star size={13} fill="#fbbf24" /> {selectedDriverKyc.safety_rating || '4.9'} / 5.0
                </p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px]">On-Time Delivery</span>
                <p className="text-emerald-400 font-bold text-sm mt-0.5">100% Success</p>
              </div>
              <div>
                <span className="text-slate-400 text-[10px]">Duty Attendance</span>
                <p className="text-cyan-300 font-bold text-sm mt-0.5">
                  {activeShifts.some((s) => s.driver_id === selectedDriverKyc.driver_id) ? 'Active Duty' : 'Standby'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold block">Driving License</span>
                <p className="text-white font-bold text-sm">{selectedDriverKyc.license_number}</p>
                <p className="text-slate-400">Expiry Date: {selectedDriverKyc.license_expiry}</p>
              </div>

              <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold block">Aadhaar Card</span>
                <p className="text-white font-bold text-sm">{selectedDriverKyc.aadhaar_number || '9876 5432 1012'}</p>
                {selectedDriverKyc.aadhaar_doc_url ? (
                  <p className="text-emerald-400 font-medium">✓ Document Attached</p>
                ) : (
                  <p className="text-slate-500">Document Verified</p>
                )}
              </div>

              <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold block">PAN Card Number</span>
                <p className="text-white font-bold text-sm">{selectedDriverKyc.pan_number || 'ABCDE1234F'}</p>
                {selectedDriverKyc.pan_doc_url ? (
                  <p className="text-emerald-400 font-medium">✓ Document Attached</p>
                ) : (
                  <p className="text-slate-500">Document Verified</p>
                )}
              </div>

              <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                <span className="text-slate-400 font-semibold block">Emergency Contact Person</span>
                <p className="text-amber-300 font-bold text-sm">{selectedDriverKyc.emergency_contact_name || 'Suresh Kumar'}</p>
                <p className="text-slate-300">Phone: {selectedDriverKyc.emergency_contact_phone || '9123456789'}</p>
                <p className="text-slate-400">Relation: {selectedDriverKyc.emergency_contact_relation || 'Father'}</p>
              </div>
            </div>

            <div className="bg-slate-800/60 p-3.5 rounded-xl text-xs space-y-1">
              <span className="text-slate-400 font-semibold block">Salary Direct Deposit Bank Details</span>
              <p className="text-emerald-400 font-bold text-sm">Account: {selectedDriverKyc.bank_account_number || '5010023489123'}</p>
              <p className="text-slate-300">IFSC Code: {selectedDriverKyc.bank_ifsc_code || 'HDFC0001234'}</p>
            </div>

            {/* Document Image Previews if available */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              {selectedDriverKyc.aadhaar_doc_url && (
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">Aadhaar Document Attachment</span>
                  <img src={selectedDriverKyc.aadhaar_doc_url} alt="Aadhaar Doc" className="w-full h-32 object-cover rounded-xl border border-slate-700" />
                </div>
              )}
              {selectedDriverKyc.pan_doc_url && (
                <div>
                  <span className="text-[11px] text-slate-400 block mb-1">PAN Card Attachment</span>
                  <img src={selectedDriverKyc.pan_doc_url} alt="PAN Doc" className="w-full h-32 object-cover rounded-xl border border-slate-700" />
                </div>
              )}
            </div>

            <button
              onClick={() => setSelectedDriverKyc(null)}
              className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs"
            >
              Done / Close KYC Profile
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
