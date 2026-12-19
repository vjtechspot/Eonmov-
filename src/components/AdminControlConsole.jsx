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
  LayoutDashboard,
  Download,
  Trash2,
  Building2,
  Filter,
  Search,
  ChevronRight,
  CheckCircle2,
  KeyRound,
  UserX,
  Power,
  Camera,
  FileText,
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

  // Sidebar & Navigation Tab State: 'dashboard' | 'fleet' | 'drivers' | 'trips' | 'attendance' | 'claims'
  const [activeTab, setActiveTab] = useState('dashboard');
  const [searchTerm, setSearchTerm] = useState('');

  // System Authentication & Role Access State
  const [systemUser, setSystemUser] = useState(null); // { username, role, full_name }
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminPassword, setAdminPassword] = useState('Eonmov@26');
  const [loginAlert, setLoginAlert] = useState(null);

  // Change Password Modal State
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [oldPassword, setOldPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordAlert, setPasswordAlert] = useState(null);

  const [cityFilter, setCityFilter] = useState('All');
  const [showNewManifest, setShowNewManifest] = useState(false);
  const [showNewDriver, setShowNewDriver] = useState(false);
  const [editingDriverId, setEditingDriverId] = useState(null);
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
    custom_hub_city: 'Bengaluru',
    assigned_client_id: '',
    custom_client_name: '',
    status: 'Available',
    commissioned_date: new Date().toISOString().split('T')[0],
    integration_mode: 'Manual',
    eicher_vin_chassis: 'MC2EICH9009EV2026',
  });

  // Complete Driver Onboarding & KYC Form
  const [driverForm, setDriverForm] = useState({
    employee_code: `EON-BLR-00${Math.floor(1 + Math.random() * 9)}`,
    operating_city: 'Bengaluru',
    full_name: '',
    phone_number: '',
    login_pin: '4829',
    marital_status: 'Single',
    selfie_url: '',
    license_number: '',
    license_expiry: '2030-12-31',
    license_front_url: '',
    license_back_url: '',
    aadhaar_number: '',
    aadhaar_front_url: '',
    aadhaar_back_url: '',
    pan_number: '',
    pan_front_url: '',
    emergency_contact_name: '',
    emergency_contact_phone: '',
    emergency_contact_relation: 'Father',
    bank_name: 'HDFC Bank',
    bank_branch: 'Koramangala 4th Block Branch',
    bank_account_number: '',
    bank_ifsc_code: 'HDFC0001234',
    home_hub_id: '',
    base_monthly_salary_inr: '24000',
  });

  const handleCityChange = (city) => {
    let prefix = 'EON-BLR-';
    if (city === 'Chennai') prefix = 'EON-CHN-';
    if (city === 'Hyderabad') prefix = 'EON-HYD-';
    const num = Math.floor(100 + Math.random() * 899);

    setDriverForm((prev) => ({
      ...prev,
      operating_city: city,
      employee_code: `${prefix}${num}`,
    }));
  };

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

  // CSV Data Export Utility
  const downloadCsv = (dataArray, filename) => {
    if (!dataArray || !dataArray.length) return;
    const sample = dataArray[0];
    const keys = Object.keys(sample).filter((k) => typeof sample[k] !== 'object');
    const csvRows = [
      keys.join(','),
      ...dataArray.map((row) =>
        keys.map((k) => `"${String(row[k] ?? '').replace(/"/g, '""')}"`).join(',')
      ),
    ];
    const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename}_export_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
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
        supabase.from('drivers').select('*, hubs(city, hub_name)').order('employee_code', { ascending: true }),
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

  useEffect(() => {
    loadDashboardData();

    const channel = supabase
      .channel('admin-console-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles' }, loadDashboardData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'driver_shifts' }, loadDashboardData)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trips' }, loadDashboardData)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'vehicle_telemetry' }, loadDashboardData)
      .subscribe();

    return () => supabase.removeChannel(channel);
  }, []);

  const handleSystemLogin = async (e) => {
    e.preventDefault();
    setLoginAlert(null);

    const uName = adminUsername.trim();
    const uPass = adminPassword.trim();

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

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPasswordAlert(null);

    if (newPassword !== confirmPassword) {
      setPasswordAlert({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    if (newPassword.length < 4) {
      setPasswordAlert({ type: 'error', text: 'New password must be at least 4 characters.' });
      return;
    }

    await supabase
      .from('system_users')
      .update({ password_hash: newPassword })
      .eq('username', systemUser.username);

    setPasswordAlert({ type: 'success', text: 'Password successfully changed!' });
    setTimeout(() => {
      setShowChangePasswordModal(false);
      setOldPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordAlert(null);
    }, 1200);
  };

  const handleReviewClaim = async (claimId, status) => {
    if (systemUser?.role === 'Ops_Executive') return;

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

  // CASCADING VEHICLE DELETION
  const handleDeleteVehicle = async (vehicleId) => {
    if (systemUser?.role === 'Ops_Executive') return;
    if (window.confirm('Are you sure you want to permanently delete this EV vehicle from live fleet?')) {
      try {
        await supabase.from('vehicle_telemetry').delete().eq('vehicle_id', vehicleId);
        await supabase.from('driver_shifts').delete().eq('vehicle_id', vehicleId);
        await supabase.from('trips').delete().eq('vehicle_id', vehicleId);
        await supabase.from('vehicles').delete().eq('vehicle_id', vehicleId);
      } catch (err) {
        console.warn('Vehicle delete fallback:', err);
      }
      loadDashboardData();
    }
  };

  // CASCADING DRIVER DELETION
  const handleDeleteDriver = async (driverId) => {
    if (systemUser?.role === 'Ops_Executive') return;
    if (window.confirm('Are you sure you want to completely delete this driver profile and history?')) {
      try {
        await supabase.from('driver_claims').delete().eq('driver_id', driverId);
        await supabase.from('driver_shifts').delete().eq('driver_id', driverId);
        await supabase.from('trips').delete().eq('driver_id', driverId);
        await supabase.from('drivers').delete().eq('driver_id', driverId);
      } catch (err) {
        console.warn('Driver delete fallback:', err);
      }
      setSelectedDriverKyc(null);
      loadDashboardData();
    }
  };

  // TOGGLE DRIVER ACTIVE / DEACTIVATE STATUS
  const handleToggleDriverStatus = async (driverId, currentActiveState) => {
    if (systemUser?.role === 'Ops_Executive') return;
    await supabase.from('drivers').update({ is_active: !currentActiveState }).eq('driver_id', driverId);
    if (selectedDriverKyc) {
      setSelectedDriverKyc((prev) => ({ ...prev, is_active: !currentActiveState }));
    }
    loadDashboardData();
  };

  const handleSaveVehicle = async (e) => {
    e.preventDefault();

    let targetHubId = vehicleForm.home_hub_id;
    let targetClientId = vehicleForm.assigned_client_id;

    if (vehicleForm.custom_hub_name && vehicleForm.custom_hub_name.trim() !== '') {
      const selectedCity = vehicleForm.custom_hub_city || 'Bengaluru';
      const hubCode = `${selectedCity.substring(0, 3).toUpperCase()}-HUB-${Math.floor(10 + Math.random() * 90)}`;
      const { data: newHub } = await supabase
        .from('hubs')
        .insert([
          {
            hub_code: hubCode,
            hub_name: vehicleForm.custom_hub_name.trim(),
            city: selectedCity,
            address: `${vehicleForm.custom_hub_name.trim()} EV Micro-Hub, ${selectedCity}`,
            latitude: selectedCity === 'Chennai' ? 13.0827 : selectedCity === 'Hyderabad' ? 17.3850 : 12.9352,
            longitude: selectedCity === 'Chennai' ? 80.2707 : selectedCity === 'Hyderabad' ? 78.4867 : 77.6245,
          },
        ])
        .select()
        .single();

      if (newHub) targetHubId = newHub.hub_id;
    }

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
      custom_hub_city: 'Bengaluru',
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
      custom_hub_city: 'Bengaluru',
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

  // SAVE DRIVER (ADD & EDIT WITH 10-DIGIT MOBILE VALIDATION)
  const handleSaveDriver = async (e) => {
    e.preventDefault();

    const cleanPhone = driverForm.phone_number.trim();
    if (!/^[6-9]\d{9}$/.test(cleanPhone)) {
      alert('Please enter a valid 10-digit Indian Mobile Number starting with 6-9 (e.g. 9876543210).');
      return;
    }

    const payload = {
      employee_code: driverForm.employee_code.trim() || `EON-${driverForm.operating_city === 'Chennai' ? 'CHN' : driverForm.operating_city === 'Hyderabad' ? 'HYD' : 'BLR'}-${Math.floor(100 + Math.random() * 899)}`,
      full_name: driverForm.full_name.trim(),
      phone_number: cleanPhone,
      login_pin: driverForm.login_pin.trim() || '4829',
      operating_city: driverForm.operating_city || 'Bengaluru',
      marital_status: driverForm.marital_status || 'Single',
      selfie_url: driverForm.selfie_url || '',
      license_number: driverForm.license_number.trim() || `KA012026${Math.floor(10000 + Math.random() * 89999)}`,
      license_expiry: driverForm.license_expiry || '2032-12-31',
      license_front_url: driverForm.license_front_url || '',
      license_back_url: driverForm.license_back_url || '',
      aadhaar_number: driverForm.aadhaar_number.trim() || '',
      aadhaar_front_url: driverForm.aadhaar_front_url || '',
      aadhaar_back_url: driverForm.aadhaar_back_url || '',
      pan_number: driverForm.pan_number.trim().toUpperCase() || '',
      pan_front_url: driverForm.pan_front_url || '',
      emergency_contact_name: driverForm.emergency_contact_name.trim() || '',
      emergency_contact_phone: driverForm.emergency_contact_phone.trim() || '',
      emergency_contact_relation: driverForm.emergency_contact_relation || 'Father',
      bank_name: driverForm.bank_name.trim() || 'HDFC Bank',
      bank_branch: driverForm.bank_branch.trim() || '',
      bank_account_number: driverForm.bank_account_number.trim() || '',
      bank_ifsc_code: driverForm.bank_ifsc_code.trim().toUpperCase() || '',
      home_hub_id: driverForm.home_hub_id || hubs[0]?.hub_id || null,
      kyc_status: 'Verified',
      joined_date: new Date().toISOString().split('T')[0],
    };

    if (editingDriverId) {
      const { error } = await supabase.from('drivers').update(payload).eq('driver_id', editingDriverId);
      if (error) {
        alert('Failed to update driver: ' + error.message);
        return;
      }
    } else {
      const { error } = await supabase.from('drivers').insert([payload]);
      if (error) {
        alert('Failed to add driver: ' + error.message + ' (Ensure mobile number is unique).');
        return;
      }
    }

    setShowNewDriver(false);
    setEditingDriverId(null);
    resetDriverForm();
    loadDashboardData();
  };

  const handleEditDriverClick = (driverObj) => {
    setEditingDriverId(driverObj.driver_id);
    setDriverForm({
      employee_code: driverObj.employee_code || '',
      operating_city: driverObj.operating_city || 'Bengaluru',
      full_name: driverObj.full_name || '',
      phone_number: driverObj.phone_number || '',
      login_pin: driverObj.login_pin || '4829',
      marital_status: driverObj.marital_status || 'Single',
      selfie_url: driverObj.selfie_url || '',
      license_number: driverObj.license_number || '',
      license_expiry: driverObj.license_expiry || '2030-12-31',
      license_front_url: driverObj.license_front_url || '',
      license_back_url: driverObj.license_back_url || '',
      aadhaar_number: driverObj.aadhaar_number || '',
      aadhaar_front_url: driverObj.aadhaar_front_url || '',
      aadhaar_back_url: driverObj.aadhaar_back_url || '',
      pan_number: driverObj.pan_number || '',
      pan_front_url: driverObj.pan_front_url || '',
      emergency_contact_name: driverObj.emergency_contact_name || '',
      emergency_contact_phone: driverObj.emergency_contact_phone || '',
      emergency_contact_relation: driverObj.emergency_contact_relation || 'Father',
      bank_name: driverObj.bank_name || 'HDFC Bank',
      bank_branch: driverObj.bank_branch || '',
      bank_account_number: driverObj.bank_account_number || '',
      bank_ifsc_code: driverObj.bank_ifsc_code || '',
      home_hub_id: driverObj.home_hub_id || '',
    });
    setShowNewDriver(true);
  };

  const resetDriverForm = () => {
    setDriverForm({
      employee_code: `EON-BLR-00${Math.floor(1 + Math.random() * 9)}`,
      operating_city: 'Bengaluru',
      full_name: '',
      phone_number: '',
      login_pin: '4829',
      marital_status: 'Single',
      selfie_url: '',
      license_number: '',
      license_expiry: '2030-12-31',
      license_front_url: '',
      license_back_url: '',
      aadhaar_number: '',
      aadhaar_front_url: '',
      aadhaar_back_url: '',
      pan_number: '',
      pan_front_url: '',
      emergency_contact_name: '',
      emergency_contact_phone: '',
      emergency_contact_relation: 'Father',
      bank_name: 'HDFC Bank',
      bank_branch: 'Koramangala 4th Block Branch',
      bank_account_number: '',
      bank_ifsc_code: 'HDFC0001234',
      home_hub_id: hubs[0]?.hub_id || '',
    });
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

  const filteredVehicles = vehicles.filter((v) => {
    const matchesCity = cityFilter === 'All' || v.hubs?.city === cityFilter;
    const matchesSearch =
      !searchTerm ||
      v.registration_number?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.model_name?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCity && matchesSearch;
  });

  const deliveredTrips = trips.filter((t) => t.trip_status === 'Delivered');
  const totalRevenue = deliveredTrips.reduce((sum, t) => sum + Number(t.trip_revenue_inr || 0), 0);
  const totalCo2Saved = deliveredTrips.reduce((sum, t) => sum + Number(t.co2_saved_kg || 0), 0);
  const onTripCount = vehicles.filter((v) => v.status === 'On-Trip').length;

  const activeDriverCount = drivers.filter((d) => activeShifts.some((s) => s.driver_id === d.driver_id)).length;
  const idleDriverCount = drivers.filter((d) => d.is_active !== false && !activeShifts.some((s) => s.driver_id === d.driver_id)).length;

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
              placeholder="Username"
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
        </form>
      </div>
    );
  }

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'fleet', label: 'Live Fleet & Telemetry', icon: Activity, count: vehicles.length },
    { id: 'drivers', label: 'Driver Roster & KYC', icon: UserCheck, count: drivers.length },
    { id: 'trips', label: 'Trip Manifests & ePOD', icon: PackageCheck, count: trips.length },
    { id: 'attendance', label: 'Attendance & Duty Logs', icon: Clock, count: allShifts.length },
    { id: 'claims', label: 'Claims & Expenses', icon: IndianRupee, count: allClaims.length },
  ];

  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col md:flex-row">
      {/* LEFT SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 bg-slate-900 border-r border-slate-800 flex-shrink-0 p-4 space-y-6">
        <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
          <img src="/logo.png" alt="EONMOV Logo" className="h-8 w-auto object-contain" />
          <div>
            <span className="font-bold text-[#8CC80A] text-xs block leading-none">EONMOV FLEET OS</span>
            <span className="text-[10px] text-slate-400">Control & Analytics</span>
          </div>
        </div>

        {/* System User Pill & Password Change Button */}
        <div className="p-3 bg-slate-800/70 rounded-xl space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-bold text-xs text-white">{systemUser.full_name}</span>
            <span className={`text-[9px] px-2 py-0.5 rounded-full font-bold uppercase ${
              systemUser.role === 'Admin' ? 'bg-emerald-500/20 text-emerald-400' :
              systemUser.role === 'Ops_Manager' ? 'bg-amber-500/20 text-amber-300' : 'bg-cyan-500/20 text-cyan-300'
            }`}>
              {systemUser.role.replace('_', ' ')}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1 border-t border-slate-700/60 text-[10px]">
            <button
              onClick={() => setShowChangePasswordModal(true)}
              className="text-amber-400 hover:text-amber-300 flex items-center gap-1 font-semibold"
            >
              <KeyRound size={11} /> Change Password
            </button>
            <button
              onClick={() => setSystemUser(null)}
              className="text-slate-400 hover:text-red-400"
            >
              Logout →
            </button>
          </div>
        </div>

        {/* Sidebar Menu Items */}
        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold flex items-center justify-between transition ${
                  isActive
                    ? 'bg-[#8CC80A] text-slate-950 font-bold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon size={16} />
                  <span>{item.label}</span>
                </div>
                {item.count !== undefined && (
                  <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                    isActive ? 'bg-slate-950 text-[#8CC80A]' : 'bg-slate-800 text-slate-400'
                  }`}>
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quick Actions (Admin & Ops Manager) */}
        {systemUser.role !== 'Ops_Executive' && (
          <div className="pt-4 border-t border-slate-800 space-y-2">
            <span className="text-[10px] uppercase font-bold text-slate-400 block px-1">Management Actions</span>
            <button
              onClick={() => { resetVehicleForm(); setEditingVehicleId(null); setActiveTab('fleet'); setShowNewVehicle(true); }}
              className="w-full py-2 px-3 rounded-xl bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-xs font-bold flex items-center gap-2"
            >
              <Truck size={14} /> + Add EV Vehicle
            </button>
            <button
              onClick={() => { resetDriverForm(); setEditingDriverId(null); setActiveTab('drivers'); setShowNewDriver(true); }}
              className="w-full py-2 px-3 rounded-xl bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 text-xs font-bold flex items-center gap-2"
            >
              <UserCheck size={14} /> + Onboard Driver
            </button>
            <button
              onClick={() => { setActiveTab('trips'); setShowNewManifest(true); }}
              className="w-full py-2 px-3 rounded-xl bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 text-xs font-bold flex items-center gap-2"
            >
              <Plus size={14} /> + Assign Manifest
            </button>
          </div>
        )}
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="flex-1 p-4 md:p-6 space-y-6 overflow-y-auto">
        {/* TOP BAR: City Filter & Search */}
        <div className="flex flex-wrap items-center justify-between gap-4 bg-slate-900 border border-slate-800 p-4 rounded-2xl">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-[#8CC80A]" />
            <span className="text-xs font-bold text-slate-300">City Hub Filter:</span>
            {['All', 'Bengaluru', 'Chennai', 'Hyderabad'].map((city) => (
              <button
                key={city}
                onClick={() => setCityFilter(city)}
                className={`px-3 py-1 rounded-xl text-xs font-semibold border transition ${
                  cityFilter === city
                    ? 'bg-[#8CC80A]/20 border-[#8CC80A] text-[#8CC80A]'
                    : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
                }`}
              >
                {city}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-3">
            <div className="relative">
              <Search size={14} className="absolute left-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search fleet / driver / manifest..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-xs outline-none text-white focus:border-[#8CC80A]"
              />
            </div>

            <button
              onClick={loadDashboardData}
              className="p-2 rounded-xl bg-slate-800 text-slate-300 hover:text-emerald-400"
              title="Refresh Live Data"
            >
              <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        {/* CHANGE PASSWORD MODAL */}
        {showChangePasswordModal && (
          <form onSubmit={handleChangePassword} className="bg-slate-900 border border-amber-500/50 rounded-2xl p-5 space-y-4 max-w-md mx-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <h3 className="font-bold text-amber-400 text-base flex items-center gap-2">
                <KeyRound size={18} /> Change Account Password
              </h3>
              <button type="button" onClick={() => setShowChangePasswordModal(false)} className="text-xs text-slate-400">
                Cancel
              </button>
            </div>

            {passwordAlert && (
              <div className={`p-3 rounded-xl text-xs ${
                passwordAlert.type === 'error' ? 'bg-red-500/10 text-red-400' : 'bg-emerald-500/10 text-emerald-400'
              }`}>
                {passwordAlert.text}
              </div>
            )}

            <div>
              <label className="block text-xs text-slate-400 mb-1">New Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none"
              />
            </div>

            <div>
              <label className="block text-xs text-slate-400 mb-1">Confirm New Password</label>
              <input
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none"
              />
            </div>

            <button type="submit" className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs">
              Update Password
            </button>
          </form>
        )}

        {/* Add/Edit Vehicle Drawer */}
        {showNewVehicle && (
          <form onSubmit={handleSaveVehicle} className="bg-slate-900 border border-amber-500/40 rounded-2xl p-5 space-y-4">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-amber-400 text-base">
                  {editingVehicleId ? 'Edit EV Vehicle Specs & Assignments' : 'Commission New EV Commercial Vehicle'}
                </h3>
                <p className="text-xs text-slate-400">Configure Specs or Sync Eicher Live API • Enterprise Client is Optional</p>
              </div>
              <button type="button" onClick={() => { setShowNewVehicle(false); setEditingVehicleId(null); resetVehicleForm(); }} className="text-xs text-slate-400">
                Close
              </button>
            </div>

            <div className="bg-slate-800/60 p-3 rounded-xl border border-slate-700 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <Cpu size={16} className="text-amber-400" />
                <span className="font-bold text-slate-200">Integration Mode:</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setVehicleForm({ ...vehicleForm, integration_mode: 'Manual' })}
                  className={`px-3 py-1.5 rounded-lg font-semibold ${
                    vehicleForm.integration_mode === 'Manual' ? 'bg-amber-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  Manual Entry
                </button>
                <button
                  type="button"
                  onClick={() => setVehicleForm({ ...vehicleForm, integration_mode: 'Eicher_API' })}
                  className={`px-3 py-1.5 rounded-lg font-semibold flex items-center gap-1 ${
                    vehicleForm.integration_mode === 'Eicher_API' ? 'bg-cyan-500 text-slate-950 font-bold' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <Radio size={13} /> Eicher Live EV API
                </button>
              </div>
            </div>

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
                <input
                  type="text"
                  placeholder="e.g. MC2EICH9009EV2026"
                  value={vehicleForm.eicher_vin_chassis}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, eicher_vin_chassis: e.target.value.toUpperCase() })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-cyan-300 font-bold uppercase"
                />
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-sm">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Registration Number</label>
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
                  value={vehicleForm.battery_capacity_kwh}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, battery_capacity_kwh: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Assigned Home Micro-Hub (Bengaluru, Chennai, Hyderabad)</label>
                <select
                  value={vehicleForm.home_hub_id}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, home_hub_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 mb-1.5"
                >
                  <option value="">Select Micro-Hub</option>
                  <optgroup label="Bengaluru Hubs">
                    {hubs.filter((h) => h.city === 'Bengaluru').map((h) => (
                      <option key={h.hub_id} value={h.hub_id}>
                        {h.hub_name} (Bengaluru)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Chennai Hubs">
                    {hubs.filter((h) => h.city === 'Chennai').map((h) => (
                      <option key={h.hub_id} value={h.hub_id}>
                        {h.hub_name} (Chennai)
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Hyderabad Hubs">
                    {hubs.filter((h) => h.city === 'Hyderabad').map((h) => (
                      <option key={h.hub_id} value={h.hub_id}>
                        {h.hub_name} (Hyderabad)
                      </option>
                    ))}
                  </optgroup>
                </select>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="+ Add New Micro-Hub Name"
                    value={vehicleForm.custom_hub_name}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, custom_hub_name: e.target.value })}
                    className="w-[60%] px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-amber-300"
                  />
                  <select
                    value={vehicleForm.custom_hub_city || 'Bengaluru'}
                    onChange={(e) => setVehicleForm({ ...vehicleForm, custom_hub_city: e.target.value })}
                    className="w-[40%] px-2 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-amber-300"
                  >
                    <option value="Bengaluru">Bengaluru</option>
                    <option value="Chennai">Chennai</option>
                    <option value="Hyderabad">Hyderabad</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Assigned Enterprise Client (Optional)</label>
                <select
                  value={vehicleForm.assigned_client_id}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, assigned_client_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 mb-1.5"
                >
                  <option value="">Select Client (Optional)</option>
                  {clients.map((c) => (
                    <option key={c.client_id} value={c.client_id}>
                      {c.company_name} ({c.vertical})
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  placeholder="+ Or Add New Client Name"
                  value={vehicleForm.custom_client_name}
                  onChange={(e) => setVehicleForm({ ...vehicleForm, custom_client_name: e.target.value })}
                  className="w-full px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-700 text-xs text-emerald-300"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
            >
              {editingVehicleId ? 'Update Vehicle Specs & Assignments' : 'Commission & Save EV Vehicle to Live Fleet'}
            </button>
          </form>
        )}

        {/* COMPLETE COMPREHENSIVE DRIVER ONBOARDING & KYC FORM */}
        {showNewDriver && (
          <form onSubmit={handleSaveDriver} className="bg-slate-900 border border-cyan-500/40 rounded-2xl p-5 space-y-5">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-cyan-400 text-base">
                  {editingDriverId ? 'Edit Driver Profile & Complete KYC' : 'Driver Onboarding & Complete KYC Registration'}
                </h3>
                <p className="text-xs text-slate-400">Provide Personal Info, Driving License, Aadhaar, PAN, Emergency Contact & Bank Account Details</p>
              </div>
              <button type="button" onClick={() => { setShowNewDriver(false); setEditingDriverId(null); resetDriverForm(); }} className="text-xs text-slate-400">
                Close
              </button>
            </div>

            {/* SECTION 1: OPERATING CITY, PERSONAL DETAILS & PASSPORT PHOTO */}
            <div className="space-y-3">
              <h4 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                <UserCheck size={14} /> 1. Operating City, Personal Info & Profile Picture
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Operating City Location</label>
                  <select
                    value={driverForm.operating_city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 font-semibold"
                  >
                    <option value="Bengaluru">Bengaluru (EON-BLR)</option>
                    <option value="Chennai">Chennai (EON-CHN)</option>
                    <option value="Hyderabad">Hyderabad (EON-HYD)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Employee Code (Auto-Formatted)</label>
                  <input
                    type="text"
                    value={driverForm.employee_code}
                    onChange={(e) => setDriverForm({ ...driverForm, employee_code: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-cyan-500/50 text-cyan-300 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Driver Full Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Karthik Kumar"
                    value={driverForm.full_name}
                    onChange={(e) => setDriverForm({ ...driverForm, full_name: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">10-Digit Registered Mobile Number (Username)</label>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="e.g. 9876543210"
                    value={driverForm.phone_number}
                    onChange={(e) => setDriverForm({ ...driverForm, phone_number: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 font-bold"
                  />
                </div>

                <div>
                  <label className="block text-cyan-400 font-bold mb-1">Driver 4-Digit Password PIN</label>
                  <input
                    type="text"
                    maxLength={6}
                    placeholder="4829"
                    value={driverForm.login_pin}
                    onChange={(e) => setDriverForm({ ...driverForm, login_pin: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-cyan-500/50 text-cyan-300 font-bold tracking-widest"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Marital Status</label>
                  <select
                    value={driverForm.marital_status}
                    onChange={(e) => setDriverForm({ ...driverForm, marital_status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  >
                    <option value="Single">Single</option>
                    <option value="Married">Married</option>
                    <option value="Divorced">Divorced</option>
                    <option value="Widowed">Widowed</option>
                  </select>
                </div>

                <div className="md:col-span-3 bg-slate-800/60 p-3 rounded-xl border border-slate-700/80 space-y-2">
                  <label className="block text-xs text-cyan-300 font-semibold flex items-center gap-1">
                    <Camera size={14} /> Mandatory Passport Size / Live Driver Selfie Photo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'selfie_url')}
                    className="text-xs text-slate-400 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:bg-cyan-500/20 file:text-cyan-300"
                  />
                  {driverForm.selfie_url && (
                    <div className="flex items-center gap-3 pt-1">
                      <img src={driverForm.selfie_url} alt="Profile DP Preview" className="w-12 h-12 rounded-full object-cover border-2 border-cyan-400" />
                      <span className="text-xs text-emerald-400 font-bold">✓ Profile DP Photo Uploaded</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* SECTION 2: DRIVING LICENSE (NUM & FRONT/BACK PHOTOS) */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <FileText size={14} /> 2. Driving License Credentials & Document Photos
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Driving License Number</label>
                  <input
                    type="text"
                    placeholder="e.g. KA0120220098765"
                    value={driverForm.license_number}
                    onChange={(e) => setDriverForm({ ...driverForm, license_number: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">License Expiry Date</label>
                  <input
                    type="date"
                    value={driverForm.license_expiry}
                    onChange={(e) => setDriverForm({ ...driverForm, license_expiry: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">License Front Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'license_front_url')}
                    className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                  />
                  {driverForm.license_front_url && <span className="text-[10px] text-emerald-400 block mt-1">✓ License Front attached</span>}
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">License Back Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'license_back_url')}
                    className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                  />
                  {driverForm.license_back_url && <span className="text-[10px] text-emerald-400 block mt-1">✓ License Back attached</span>}
                </div>
              </div>
            </div>

            {/* SECTION 3: AADHAAR CARD (12 DIGITS & FRONT/BACK PHOTOS) */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
                <ShieldCheck size={14} /> 3. Aadhaar Card Credentials & Photos
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Aadhaar Card Number (12 Digits)</label>
                  <input
                    type="text"
                    maxLength={14}
                    placeholder="1234 5678 9012"
                    value={driverForm.aadhaar_number}
                    onChange={(e) => setDriverForm({ ...driverForm, aadhaar_number: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Aadhaar Front Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'aadhaar_front_url')}
                    className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                  />
                  {driverForm.aadhaar_front_url && <span className="text-[10px] text-emerald-400 block mt-1">✓ Aadhaar Front attached</span>}
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Aadhaar Back Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'aadhaar_back_url')}
                    className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                  />
                  {driverForm.aadhaar_back_url && <span className="text-[10px] text-emerald-400 block mt-1">✓ Aadhaar Back attached</span>}
                </div>
              </div>
            </div>

            {/* SECTION 4: PAN CARD DETAILS */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <FileText size={14} /> 4. PAN Card Details & Photo
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">PAN Card Number (10 Characters)</label>
                  <input
                    type="text"
                    maxLength={10}
                    placeholder="ABCDE1234F"
                    value={driverForm.pan_number}
                    onChange={(e) => setDriverForm({ ...driverForm, pan_number: e.target.value.toUpperCase() })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 uppercase"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">PAN Card Front Photo</label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, 'pan_front_url')}
                    className="text-[11px] text-slate-400 file:mr-2 file:py-1 file:px-2 file:rounded-lg file:border-0 file:bg-slate-800 file:text-cyan-300"
                  />
                  {driverForm.pan_front_url && <span className="text-[10px] text-emerald-400 block mt-1">✓ PAN photo attached</span>}
                </div>
              </div>
            </div>

            {/* SECTION 5: EMERGENCY CONTACT PERSON */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
                <UserCheck size={14} /> 5. Emergency Contact Person Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Contact Person Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Suresh Kumar"
                    value={driverForm.emergency_contact_name}
                    onChange={(e) => setDriverForm({ ...driverForm, emergency_contact_name: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Emergency Mobile Number (10 Digits)</label>
                  <input
                    type="tel"
                    maxLength={10}
                    placeholder="e.g. 9123456789"
                    value={driverForm.emergency_contact_phone}
                    onChange={(e) => setDriverForm({ ...driverForm, emergency_contact_phone: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Relationship</label>
                  <select
                    value={driverForm.emergency_contact_relation}
                    onChange={(e) => setDriverForm({ ...driverForm, emergency_contact_relation: e.target.value })}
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

            {/* SECTION 6: DIRECT DEPOSIT BANK DETAILS */}
            <div className="space-y-3 pt-2 border-t border-slate-800">
              <h4 className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <IndianRupee size={14} /> 6. Direct Deposit Bank Account Details
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
                <div>
                  <label className="block text-slate-400 mb-1">Bank Name</label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC Bank / SBI"
                    value={driverForm.bank_name}
                    onChange={(e) => setDriverForm({ ...driverForm, bank_name: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Branch Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Koramangala 4th Block"
                    value={driverForm.bank_branch}
                    onChange={(e) => setDriverForm({ ...driverForm, bank_branch: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">Account Number</label>
                  <input
                    type="text"
                    placeholder="e.g. 5010023489123"
                    value={driverForm.bank_account_number}
                    onChange={(e) => setDriverForm({ ...driverForm, bank_account_number: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700"
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">IFSC Code</label>
                  <input
                    type="text"
                    placeholder="e.g. HDFC0001234"
                    value={driverForm.bank_ifsc_code}
                    onChange={(e) => setDriverForm({ ...driverForm, bank_ifsc_code: e.target.value.toUpperCase() })}
                    required
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 uppercase"
                  />
                </div>
              </div>
            </div>

            <button type="submit" className="w-full py-3.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-extrabold text-xs transition">
              {editingDriverId ? 'Update Driver Profile & KYC' : 'Save Driver Profile & Complete Onboarding'}
            </button>
          </form>
        )}

        {/* TAB 1: MAIN DASHBOARD & INTERACTIVE DRILL-DOWN CARDS */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <h2 className="text-xl font-extrabold tracking-wide">Operational Overview Dashboard</h2>

            {/* Row 1: Fleet & Trip Operations KPIs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div
                onClick={() => setActiveTab('fleet')}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 cursor-pointer rounded-2xl p-4 transition group"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Active Fleet On-Trip</span>
                  <Truck size={18} className="text-emerald-400 group-hover:scale-110 transition" />
                </div>
                <p className="text-3xl font-bold mt-2 text-white">
                  {onTripCount} <span className="text-xs text-slate-400">/ {vehicles.length} EVs</span>
                </p>
                <p className="text-xs text-emerald-400 mt-2 flex items-center justify-between">
                  <span>{activeShifts.length} Live Locked Shifts</span>
                  <ChevronRight size={14} />
                </p>
              </div>

              <div
                onClick={() => setActiveTab('trips')}
                className="bg-slate-900 border border-slate-800 hover:border-cyan-500/60 cursor-pointer rounded-2xl p-4 transition group"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Delivered Manifests</span>
                  <PackageCheck size={18} className="text-cyan-400 group-hover:scale-110 transition" />
                </div>
                <p className="text-3xl font-bold mt-2 text-white">{deliveredTrips.length}</p>
                <p className="text-xs text-cyan-400 mt-2 flex items-center justify-between">
                  <span>100% Touch Signature ePOD</span>
                  <ChevronRight size={14} />
                </p>
              </div>

              <div
                onClick={() => setActiveTab('claims')}
                className="bg-slate-900 border border-slate-800 hover:border-amber-500/60 cursor-pointer rounded-2xl p-4 transition group"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Trip Revenue (INR)</span>
                  <IndianRupee size={18} className="text-amber-400 group-hover:scale-110 transition" />
                </div>
                <p className="text-3xl font-bold mt-2 text-amber-300">₹{totalRevenue.toLocaleString('en-IN')}</p>
                <p className="text-xs text-amber-400 mt-2 flex items-center justify-between">
                  <span>View Expenses & Ledger</span>
                  <ChevronRight size={14} />
                </p>
              </div>

              <div
                onClick={() => setActiveTab('fleet')}
                className="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 cursor-pointer rounded-2xl p-4 transition group"
              >
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>ESG Carbon Avoided</span>
                  <Leaf size={18} className="text-emerald-400 group-hover:scale-110 transition" />
                </div>
                <p className="text-3xl font-bold mt-2 text-emerald-400">{totalCo2Saved.toFixed(1)} kg</p>
                <p className="text-xs text-emerald-400 mt-2 flex items-center justify-between">
                  <span>Tailpipe CO2 Saved</span>
                  <ChevronRight size={14} />
                </p>
              </div>
            </div>

            {/* Row 2: Driver Workforce Operations KPIs */}
            <div className="space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">Driver Workforce Operations & Duty Status</h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div
                  onClick={() => setActiveTab('drivers')}
                  className="bg-slate-900 border border-slate-800 hover:border-cyan-500/60 cursor-pointer rounded-2xl p-4 transition group"
                >
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Total Registered Drivers</span>
                    <UserCheck size={18} className="text-cyan-400 group-hover:scale-110 transition" />
                  </div>
                  <p className="text-3xl font-bold mt-2 text-cyan-300">{drivers.length}</p>
                  <p className="text-xs text-slate-400 mt-2 flex items-center justify-between">
                    <span>KYC Onboarded Roster</span>
                    <ChevronRight size={14} />
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('attendance')}
                  className="bg-slate-900 border border-slate-800 hover:border-emerald-500/60 cursor-pointer rounded-2xl p-4 transition group"
                >
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Active On-Duty Drivers</span>
                    <Clock size={18} className="text-emerald-400 group-hover:scale-110 transition" />
                  </div>
                  <p className="text-3xl font-bold mt-2 text-emerald-400">{activeDriverCount}</p>
                  <p className="text-xs text-emerald-400 mt-2 flex items-center justify-between">
                    <span>Clocked-In Shift Operations</span>
                    <ChevronRight size={14} />
                  </p>
                </div>

                <div
                  onClick={() => setActiveTab('drivers')}
                  className="bg-slate-900 border border-slate-800 hover:border-amber-500/60 cursor-pointer rounded-2xl p-4 transition group"
                >
                  <div className="flex items-center justify-between text-slate-400 text-xs">
                    <span>Idle / Standby Drivers</span>
                    <ShieldCheck size={18} className="text-amber-400 group-hover:scale-110 transition" />
                  </div>
                  <p className="text-3xl font-bold mt-2 text-amber-300">{idleDriverCount}</p>
                  <p className="text-xs text-amber-400 mt-2 flex items-center justify-between">
                    <span>Ready for Dispatch Allocation</span>
                    <ChevronRight size={14} />
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: LIVE FLEET & TELEMETRY */}
        {activeTab === 'fleet' && (
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Activity size={18} className="text-emerald-400" />
                Live Fleet & Eicher Pro X EV Telemetry ({filteredVehicles.length})
              </h2>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadCsv(filteredVehicles, 'eonmov_live_fleet')}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
                >
                  <Download size={13} /> Export CSV
                </button>
                {systemUser.role !== 'Ops_Executive' && (
                  <button
                    onClick={() => { resetVehicleForm(); setEditingVehicleId(null); setShowNewVehicle(true); }}
                    className="px-3 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                  >
                    <Plus size={13} /> Add EV Vehicle
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredVehicles.map((v) => {
                const tel = telemetryMap[v.vehicle_id];
                return (
                  <div key={v.vehicle_id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <h3 className="font-bold text-base">{v.registration_number}</h3>
                        <p className="text-xs text-slate-400">
                          {v.oem_manufacturer} {v.model_name} • {v.hubs?.city || 'Bengaluru'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] px-2.5 py-1 rounded-full font-semibold bg-emerald-500/20 text-emerald-400">
                          {v.status}
                        </span>
                        {systemUser.role !== 'Ops_Executive' && (
                          <button
                            onClick={() => handleDeleteVehicle(v.vehicle_id)}
                            className="p-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                            title="Delete Vehicle Completely"
                          >
                            <Trash2 size={12} />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] px-1 text-slate-400">
                      <span className="flex items-center gap-1 text-emerald-400 font-medium">
                        <ShieldCheck size={12} /> Vehicle Health: Optimal
                      </span>
                      {systemUser.role !== 'Ops_Executive' && (
                        <button
                          onClick={() => handleEditVehicleClick(v)}
                          className="text-[10px] px-2 py-0.5 rounded-lg bg-amber-500/20 text-amber-300 font-semibold flex items-center gap-1"
                        >
                          <Edit3 size={10} /> Edit Specs
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: DRIVER ROSTER & KYC */}
        {activeTab === 'drivers' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-bold text-base flex items-center gap-2">
                  <Award size={18} className="text-amber-400" />
                  Registered Drivers & Performance Roster ({drivers.length})
                </h2>
                <p className="text-xs text-slate-400">Click any row to view, edit, activate/deactivate, or delete driver profile</p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => downloadCsv(drivers, 'eonmov_drivers_roster')}
                  className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5"
                >
                  <Download size={13} /> Export CSV
                </button>
                {systemUser.role !== 'Ops_Executive' && (
                  <button
                    onClick={() => { resetDriverForm(); setEditingDriverId(null); setShowNewDriver(true); }}
                    className="px-3 py-1.5 rounded-xl bg-cyan-500 text-slate-950 font-bold text-xs flex items-center gap-1"
                  >
                    <UserCheck size={14} /> + Add Driver KYC
                  </button>
                )}
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Driver Profile DP</th>
                  <th className="py-2.5 pr-3">Employee Code</th>
                  <th className="py-2.5 pr-3">Driver Name</th>
                  <th className="py-2.5 pr-3">City</th>
                  <th className="py-2.5 pr-3">Mobile (Username)</th>
                  <th className="py-2.5 pr-3">4-Digit PIN</th>
                  <th className="py-2.5 pr-3">Duty Status</th>
                  <th className="py-2.5 pr-3">Active / Inactive</th>
                  <th className="py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {drivers.map((d) => {
                  const isActiveOnDuty = activeShifts.some((s) => s.driver_id === d.driver_id);
                  return (
                    <tr key={d.driver_id} className="hover:bg-slate-800/50 transition">
                      <td className="py-3 pr-3">
                        {d.selfie_url ? (
                          <img src={d.selfie_url} alt={d.full_name} className="w-9 h-9 rounded-full object-cover border-2 border-cyan-400" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-cyan-500/20 border border-cyan-400 text-cyan-300 font-extrabold flex items-center justify-center text-xs">
                            {d.full_name.substring(0, 2).toUpperCase()}
                          </div>
                        )}
                      </td>
                      <td className="py-3 pr-3 font-bold text-cyan-400">{d.employee_code}</td>
                      <td className="py-3 pr-3 font-semibold text-white cursor-pointer" onClick={() => setSelectedDriverKyc(d)}>
                        {d.full_name}
                      </td>
                      <td className="py-3 pr-3 font-medium text-slate-300">{d.operating_city || 'Bengaluru'}</td>
                      <td className="py-3 pr-3 text-slate-300 font-bold">{d.phone_number}</td>
                      <td className="py-3 pr-3 text-cyan-300 font-bold tracking-widest">{d.login_pin || '4829'}</td>
                      <td className="py-3 pr-3">
                        <span className={`px-2 py-0.5 rounded-full font-semibold text-[10px] ${
                          isActiveOnDuty ? 'bg-emerald-500/20 text-emerald-400' : 'bg-slate-800 text-slate-400'
                        }`}>
                          {isActiveOnDuty ? '● Active On-Duty' : 'Off-Duty Standby'}
                        </span>
                      </td>
                      <td className="py-3 pr-3">
                        <button
                          onClick={() => handleToggleDriverStatus(d.driver_id, d.is_active)}
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
                            d.is_active !== false ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                          }`}
                        >
                          <Power size={10} /> {d.is_active !== false ? 'Active' : 'Deactivated'}
                        </button>
                      </td>
                      <td className="py-3">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleEditDriverClick(d)}
                            className="px-2 py-1 rounded-lg bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-[10px] font-semibold flex items-center gap-1"
                          >
                            <Edit3 size={10} /> Edit
                          </button>
                          <button
                            onClick={() => handleDeleteDriver(d.driver_id)}
                            className="p-1 rounded-lg bg-red-500/10 text-red-400 hover:bg-red-500/20"
                            title="Delete Driver Profile"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 4: TRIP MANIFESTS & ePOD */}
        {activeTab === 'trips' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base flex items-center gap-2">
                <PackageCheck size={18} className="text-cyan-400" />
                Live Trip Manifests & Milestone Inspection Audit ({trips.length})
              </h2>
              <button onClick={() => downloadCsv(trips, 'eonmov_trip_manifests')} className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Download size={13} /> Export CSV
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Manifest</th>
                  <th className="py-2.5 pr-3">Route</th>
                  <th className="py-2.5 pr-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {trips.map((t) => (
                  <tr key={t.trip_id}>
                    <td className="py-3 pr-3 font-bold text-emerald-400">{t.manifest_code}</td>
                    <td className="py-3 pr-3 text-slate-300">{t.origin_location} → {t.destination_location}</td>
                    <td className="py-3 pr-3"><span className="px-2 py-0.5 rounded-full font-semibold bg-emerald-500/20 text-emerald-400">{t.trip_status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 5: ATTENDANCE & DUTY LOGS */}
        {activeTab === 'attendance' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base flex items-center gap-2">
                <Clock size={18} className="text-cyan-400" />
                Driver Shift Attendance & Hub Reporting Logs ({allShifts.length})
              </h2>
              <button onClick={() => downloadCsv(allShifts, 'eonmov_driver_attendance')} className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Download size={13} /> Export CSV
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Driver Name</th>
                  <th className="py-2.5 pr-3">Clock-In Time</th>
                  <th className="py-2.5">Duty Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {allShifts.map((s) => (
                  <tr key={s.shift_id}>
                    <td className="py-3 pr-3 font-bold text-white">{s.drivers?.full_name}</td>
                    <td className="py-3 pr-3 text-emerald-400">{new Date(s.shift_start).toLocaleString()}</td>
                    <td className="py-3"><span className="px-2.5 py-1 rounded-full font-semibold text-[10px] bg-emerald-500/20 text-emerald-400">{s.shift_status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* TAB 6: CLAIMS & EXPENSE LEDGER */}
        {activeTab === 'claims' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 overflow-x-auto space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-base flex items-center gap-2">
                <IndianRupee size={18} className="text-amber-400" />
                Driver Claims & Expense Ledger ({allClaims.length})
              </h2>
              <button onClick={() => downloadCsv(allClaims, 'eonmov_driver_claims')} className="px-3 py-1.5 rounded-xl bg-slate-800 text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Download size={13} /> Export CSV
              </button>
            </div>
            <table className="w-full text-left text-xs">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 pr-3">Driver</th>
                  <th className="py-2.5 pr-3">Amount (INR)</th>
                  <th className="py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {allClaims.map((c) => (
                  <tr key={c.claim_id}>
                    <td className="py-3 pr-3 font-bold text-white">{c.drivers?.full_name}</td>
                    <td className="py-3 pr-3 text-emerald-400 font-bold">₹{c.amount_inr}</td>
                    <td className="py-3"><span className="px-2.5 py-0.5 rounded-full font-semibold text-[10px] bg-amber-500/20 text-amber-300">{c.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* DRIVER KYC INSPECTION MODAL */}
        {selectedDriverKyc && (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50">
            <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-5 overflow-y-auto max-h-[90vh]">
              <div className="flex justify-between items-start border-b border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  {selectedDriverKyc.selfie_url ? (
                    <img src={selectedDriverKyc.selfie_url} alt="Selfie DP" className="w-16 h-16 rounded-full object-cover border-2 border-cyan-400" />
                  ) : (
                    <div className="w-16 h-16 rounded-full bg-cyan-500 text-slate-950 font-black text-xl flex items-center justify-center">
                      {selectedDriverKyc.full_name.substring(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div>
                    <span className="text-xs text-cyan-400 font-bold">{selectedDriverKyc.employee_code} • {selectedDriverKyc.operating_city || 'Bengaluru'}</span>
                    <h3 className="text-xl font-bold text-white">{selectedDriverKyc.full_name}</h3>
                    <p className="text-xs text-slate-400">Mobile / Username: <strong className="text-slate-200">{selectedDriverKyc.phone_number}</strong></p>
                    <p className="text-xs text-slate-400">4-Digit PIN: <strong className="text-cyan-300 font-bold tracking-widest">{selectedDriverKyc.login_pin || '4829'}</strong></p>
                  </div>
                </div>
                <button onClick={() => setSelectedDriverKyc(null)} className="px-3 py-1.5 rounded-xl bg-slate-800 text-slate-400 hover:text-white text-xs">
                  Close
                </button>
              </div>

              <div className="flex items-center justify-between bg-slate-800/80 p-3 rounded-xl border border-slate-700">
                <span className="text-xs text-slate-300 font-bold">Profile Status & Actions:</span>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleToggleDriverStatus(selectedDriverKyc.driver_id, selectedDriverKyc.is_active)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold ${
                      selectedDriverKyc.is_active !== false ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
                    }`}
                  >
                    {selectedDriverKyc.is_active !== false ? '● Active Profile' : '○ Deactivated'}
                  </button>
                  <button
                    onClick={() => handleEditDriverClick(selectedDriverKyc)}
                    className="px-3 py-1 rounded-xl bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center gap-1"
                  >
                    <Edit3 size={12} /> Edit Profile
                  </button>
                  <button
                    onClick={() => handleDeleteDriver(selectedDriverKyc.driver_id)}
                    className="px-3 py-1 rounded-xl bg-red-500/20 text-red-400 text-xs font-bold flex items-center gap-1"
                  >
                    <Trash2 size={12} /> Delete Profile
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                  <span className="text-slate-400 font-semibold block">Driving License</span>
                  <p className="text-white font-bold text-sm">{selectedDriverKyc.license_number}</p>
                  <p className="text-slate-400">Expiry: {selectedDriverKyc.license_expiry}</p>
                </div>
                <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                  <span className="text-slate-400 font-semibold block">Aadhaar Card</span>
                  <p className="text-white font-bold text-sm">{selectedDriverKyc.aadhaar_number || '9876 5432 1012'}</p>
                </div>
                <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                  <span className="text-slate-400 font-semibold block">PAN Card Number</span>
                  <p className="text-white font-bold text-sm">{selectedDriverKyc.pan_number || 'ABCDE1234F'}</p>
                </div>
                <div className="bg-slate-800/60 p-3.5 rounded-xl space-y-1">
                  <span className="text-slate-400 font-semibold block">Emergency Contact</span>
                  <p className="text-amber-300 font-bold text-sm">{selectedDriverKyc.emergency_contact_name || 'Suresh Kumar'}</p>
                  <p className="text-slate-300">Phone: {selectedDriverKyc.emergency_contact_phone || '9123456789'}</p>
                </div>
              </div>

              <div className="bg-slate-800/60 p-3.5 rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-semibold block">Direct Deposit Bank Details</span>
                <p className="text-white font-bold">{selectedDriverKyc.bank_name || 'HDFC Bank'} ({selectedDriverKyc.bank_branch || 'Branch'})</p>
                <p className="text-emerald-400 font-bold">A/C: {selectedDriverKyc.bank_account_number || '5010023489123'}</p>
                <p className="text-slate-300">IFSC: {selectedDriverKyc.bank_ifsc_code || 'HDFC0001234'}</p>
              </div>

              <button onClick={() => setSelectedDriverKyc(null)} className="w-full py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs">
                Close KYC Profile
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
