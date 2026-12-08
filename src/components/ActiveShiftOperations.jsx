import React, { useState, useEffect, useRef } from 'react';
import { Package, Navigation, CheckCircle2, RefreshCw, PenTool, ShieldCheck, Thermometer } from 'lucide-react';

export default function ActiveShiftOperations({ supabase, activeShift, onTelemetryUpdate }) {
  const [trips, setTrips] = useState([]);
  const [activeEpodTrip, setActiveEpodTrip] = useState(null);

  const [receiverName, setReceiverName] = useState('');
  const [actualKm, setActualKm] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState(null);

  const [telemetry, setTelemetry] = useState({
    soc: activeShift.start_battery_percent,
    odometer: activeShift.start_odometer_km,
    speed: 0,
    temp: 4.5,
    lastSync: null,
    syncing: false,
  });

  const canvasRef = useRef(null);
  const [isDrawing, setIsDrawing] = useState(false);

  const fetchShiftTrips = async () => {
    const { data } = await supabase
      .from('trips')
      .select('*, clients(company_name)')
      .eq('vehicle_id', activeShift.vehicle_id)
      .in('trip_status', ['Scheduled', 'In-Transit', 'Delivered'])
      .order('dispatched_at', { ascending: true });

    setTrips(data || []);
  };

  useEffect(() => {
    fetchShiftTrips();
  }, [activeShift.shift_id]);

  // =========================================================================
  // EICHER LIVE TELEMATICS API HOOK (src/components/ActiveShiftOperations.jsx)
  // =========================================================================
  const syncEicherTelemetry = async () => {
    setTelemetry((prev) => ({ ...prev, syncing: true }));

    try {
      let lat = 12.9352;
      let lng = 77.6245;

      // 1. Check if Eicher Live API parameters exist in .env
      const eicherApiUrl = import.meta.env.VITE_EICHER_API_URL;
      const eicherApiKey = import.meta.env.VITE_EICHER_API_KEY;

      if (eicherApiUrl && eicherApiKey) {
        try {
          const eicherRes = await fetch(`${eicherApiUrl}/telemetry/${activeShift.vehicles?.registration_number}`, {
            headers: { 'Authorization': `Bearer ${eicherApiKey}` }
          });
          const eicherData = await eicherRes.json();
          if (eicherData) {
            lat = eicherData.latitude || lat;
            lng = eicherData.longitude || lng;
          }
        } catch (apiErr) {
          console.warn('Eicher API sync fallback to browser GPS:', apiErr);
        }
      } else if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition((pos) => {
          lat = pos.coords.latitude;
          lng = pos.coords.longitude;
        });
      }

      const inTransitTrip = trips.find((t) => t.trip_status === 'In-Transit');
      const nextOdo = Number((parseFloat(telemetry.odometer) + (inTransitTrip ? 0.4 : 0)).toFixed(1));
      const nextSoc = Math.max(10, Number((parseFloat(telemetry.soc) - (inTransitTrip ? 0.2 : 0)).toFixed(1)));

      // 2. Ingest Eicher Telemetry parameters into Supabase Realtime DB via RPC
      const { data } = await supabase.rpc('sync_eicher_telemetry', {
        p_vehicle_id: activeShift.vehicle_id,
        p_trip_id: inTransitTrip ? inTransitTrip.trip_id : null,
        p_lat: lat,
        p_lng: lng,
        p_speed: inTransitTrip ? 38 : 0,
        p_soc: nextSoc,
        p_odometer: nextOdo,
        p_cargo_temp: 4.2,
      });

      if (data?.success) {
        setTelemetry({
          soc: nextSoc,
          odometer: nextOdo,
          speed: inTransitTrip ? 38 : 0,
          temp: 4.2,
          lastSync: new Date().toLocaleTimeString(),
          syncing: false,
        });
        if (onTelemetryUpdate) onTelemetryUpdate(nextOdo, nextSoc);
      }
    } catch {
      setTelemetry((prev) => ({ ...prev, syncing: false }));
    }
  };

  useEffect(() => {
    syncEicherTelemetry();
    const interval = setInterval(syncEicherTelemetry, 30000);
    return () => clearInterval(interval);
  }, [trips.length]);

  const handleStartTrip = async (tripId) => {
    await supabase
      .from('trips')
      .update({ trip_status: 'In-Transit', dispatched_at: new Date().toISOString() })
      .eq('trip_id', tripId);

    fetchShiftTrips();
  };

  const startDraw = (e) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    ctx.beginPath();
    ctx.moveTo(clientX - rect.left, clientY - rect.top);
    setIsDrawing(true);
  };

  const draw = (e) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    ctx.lineWidth = 2.5;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#34d399';
    ctx.lineTo(clientX - rect.left, clientY - rect.top);
    ctx.stroke();
  };

  const endDraw = () => setIsDrawing(false);

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleCompleteEpod = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setStatusMsg(null);

    const signatureDataUrl = canvasRef.current.toDataURL('image/png');

    const { data, error } = await supabase.rpc('complete_trip_epod', {
      p_trip_id: activeEpodTrip.trip_id,
      p_receiver_name: receiverName,
      p_signature_base64: signatureDataUrl,
      p_actual_km: parseFloat(actualKm),
    });

    if (error || !data?.success) {
      setStatusMsg({ type: 'error', text: data?.message || 'Failed to complete delivery.' });
    } else {
      setStatusMsg({
        type: 'success',
        text: `Delivered! ${data.co2_saved_kg} kg CO2 avoided.`,
      });
      setActiveEpodTrip(null);
      setReceiverName('');
      fetchShiftTrips();
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-5 mt-5">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            Eicher Pro X EV Telemetry
          </span>
          <button
            onClick={syncEicherTelemetry}
            disabled={telemetry.syncing}
            className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center gap-1"
          >
            <RefreshCw size={12} className={telemetry.syncing ? 'animate-spin' : ''} />
            {telemetry.syncing ? 'Syncing...' : 'Sync Now'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2.5 text-center">
          <div className="bg-slate-800/70 p-2.5 rounded-xl">
            <p className="text-[11px] text-slate-400">Live SOC</p>
            <p className="font-bold text-emerald-400 text-sm">{telemetry.soc}%</p>
          </div>
          <div className="bg-slate-800/70 p-2.5 rounded-xl">
            <p className="text-[11px] text-slate-400">Odometer</p>
            <p className="font-bold text-white text-sm">{telemetry.odometer} km</p>
          </div>
          <div className="bg-slate-800/70 p-2.5 rounded-xl">
            <p className="text-[11px] text-slate-400 flex items-center justify-center gap-1">
              <Thermometer size={11} /> Cargo
            </p>
            <p className="font-bold text-cyan-300 text-sm">{telemetry.temp}°C</p>
          </div>
        </div>
        {telemetry.lastSync && (
          <p className="text-[10px] text-slate-500 mt-2 text-right">Last API ping: {telemetry.lastSync}</p>
        )}
      </div>

      {statusMsg && (
        <div className={`p-3 rounded-xl text-sm border ${
          statusMsg.type === 'error'
            ? 'bg-red-500/10 border-red-500/30 text-red-400'
            : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400'
        }`}>
          {statusMsg.text}
        </div>
      )}

      {activeEpodTrip ? (
        <form onSubmit={handleCompleteEpod} className="bg-slate-900 border border-emerald-500/50 rounded-2xl p-5 space-y-4">
          <div className="flex justify-between items-center border-b border-slate-800 pb-3">
            <div>
              <span className="text-xs text-emerald-400 font-semibold">{activeEpodTrip.manifest_code}</span>
              <h4 className="font-bold text-base">Electronic Proof of Delivery (ePOD)</h4>
            </div>
            <button
              type="button"
              onClick={() => setActiveEpodTrip(null)}
              className="text-xs text-slate-400 hover:text-white"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Receiver Name</label>
              <input
                type="text"
                placeholder="Store Manager Name"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Actual Distance (km)</label>
              <input
                type="number"
                step="0.1"
                value={actualKm}
                onChange={(e) => setActualKm(e.target.value)}
                required
                className="w-full px-3 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-sm outline-none"
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-xs text-slate-400 flex items-center gap-1">
                <PenTool size={13} /> Receiver Signature
              </label>
              <button type="button" onClick={clearSignature} className="text-xs text-amber-400">
                Clear Pad
              </button>
            </div>
            <canvas
              ref={canvasRef}
              width={320}
              height={120}
              onMouseDown={startDraw}
              onMouseMove={draw}
              onMouseUp={endDraw}
              onMouseLeave={endDraw}
              onTouchStart={startDraw}
              onTouchMove={draw}
              onTouchEnd={endDraw}
              className="w-full h-28 bg-slate-950 border border-dashed border-slate-700 rounded-xl touch-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold transition"
          >
            {submitting ? 'Verifying ePOD...' : 'Complete Delivery & Close ePOD'}
          </button>
        </form>
      ) : (
        <div className="space-y-3">
          <h4 className="font-semibold text-sm text-slate-300 flex items-center gap-2">
            <Package size={16} className="text-emerald-400" />
            Assigned Trip Manifests ({trips.length})
          </h4>

          {trips.length === 0 ? (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-center text-xs text-slate-400">
              No manifests assigned to this vehicle yet.
            </div>
          ) : (
            trips.map((trip) => (
              <div key={trip.trip_id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-xs font-bold text-emerald-400">{trip.manifest_code}</span>
                    <h5 className="font-bold text-sm">{trip.clients?.company_name}</h5>
                  </div>
                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-semibold ${
                    trip.trip_status === 'Delivered'
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : trip.trip_status === 'In-Transit'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-800 text-slate-300'
                  }`}>
                    {trip.trip_status}
                  </span>
                </div>

                <div className="text-xs text-slate-400 space-y-1">
                  <p><strong className="text-slate-300">From:</strong> {trip.origin_location}</p>
                  <p><strong className="text-slate-300">To:</strong> {trip.destination_location}</p>
                  <p><strong className="text-slate-300">Packages:</strong> {trip.packages_count} • Planned: {trip.planned_distance_km} km</p>
                </div>

                {trip.trip_status === 'Scheduled' && (
                  <button
                    onClick={() => handleStartTrip(trip.trip_id)}
                    className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <Navigation size={14} /> Start Trip Dispatch
                  </button>
                )}

                {trip.trip_status === 'In-Transit' && (
                  <button
                    onClick={() => {
                      setActiveEpodTrip(trip);
                      setActualKm(trip.planned_distance_km.toString());
                    }}
                    className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 size={14} /> Capture ePOD & Close Delivery
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
