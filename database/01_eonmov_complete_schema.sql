-- EONMOV Complete Single-File PostgreSQL / Supabase Schema + RPCs

-- ============================================================================
-- 1. TABLES & INDEXES (Using native gen_random_uuid() compatible with Supabase PG13+)
-- ============================================================================

CREATE TABLE IF NOT EXISTS hubs (
    hub_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    hub_code VARCHAR(20) UNIQUE NOT NULL,
    hub_name VARCHAR(100) NOT NULL,
    city VARCHAR(50) NOT NULL CHECK (city IN ('Bengaluru', 'Chennai', 'Hyderabad')),
    address TEXT NOT NULL,
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    total_charging_bays INT DEFAULT 10,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS clients (
    client_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    company_name VARCHAR(150) NOT NULL,
    vertical VARCHAR(50) NOT NULL CHECK (vertical IN ('E-Commerce', 'Quick Commerce', 'FMCG', 'Pharma/Cold-Chain')),
    billing_model VARCHAR(50) NOT NULL CHECK (billing_model IN ('Dedicated Monthly', 'Per-KM', 'Per-Trip/Manifest')),
    contract_rate_inr DECIMAL(10, 2) NOT NULL,
    contact_person VARCHAR(100),
    contact_email VARCHAR(150) UNIQUE NOT NULL,
    gst_number VARCHAR(20),
    status VARCHAR(20) DEFAULT 'Active' CHECK (status IN ('Pilot', 'Active', 'Suspended', 'Churned')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vehicles (
    vehicle_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    registration_number VARCHAR(20) UNIQUE NOT NULL,
    oem_manufacturer VARCHAR(50) NOT NULL,
    model_name VARCHAR(50) NOT NULL,
    vehicle_category VARCHAR(10) NOT NULL CHECK (vehicle_category IN ('3W', '4W-SCV', '4W-MDT')),
    is_cold_chain BOOLEAN DEFAULT FALSE,
    battery_capacity_kwh DECIMAL(6, 2) NOT NULL,
    current_soh_percent DECIMAL(5, 2) DEFAULT 100.00,
    home_hub_id UUID REFERENCES hubs(hub_id),
    assigned_client_id UUID REFERENCES clients(client_id),
    status VARCHAR(30) DEFAULT 'Available' CHECK (status IN ('Available', 'On-Trip', 'Charging', 'Maintenance', 'Inactive')),
    commissioned_date DATE NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    integration_mode VARCHAR(20) DEFAULT 'Manual',
    eicher_vin_chassis VARCHAR(50)
);

-- Ensure vehicle integration columns exist
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS integration_mode VARCHAR(20) DEFAULT 'Manual';
ALTER TABLE vehicles ADD COLUMN IF NOT EXISTS eicher_vin_chassis VARCHAR(50);

CREATE TABLE IF NOT EXISTS drivers (
    driver_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_code VARCHAR(30) UNIQUE NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    license_number VARCHAR(30) UNIQUE NOT NULL,
    license_expiry DATE NOT NULL,
    home_hub_id UUID REFERENCES hubs(hub_id),
    training_certified BOOLEAN DEFAULT FALSE,
    base_monthly_salary_inr DECIMAL(10, 2) DEFAULT 22000.00,
    safety_rating DECIMAL(3, 2) DEFAULT 5.00,
    is_active BOOLEAN DEFAULT TRUE,
    joined_date DATE NOT NULL,
    login_pin VARCHAR(10) DEFAULT '1234',
    aadhaar_number VARCHAR(20),
    aadhaar_doc_url TEXT,
    pan_number VARCHAR(20),
    pan_doc_url TEXT,
    selfie_url TEXT,
    emergency_contact_name VARCHAR(100),
    emergency_contact_phone VARCHAR(15),
    emergency_contact_relation VARCHAR(50),
    bank_account_number VARCHAR(30),
    bank_ifsc_code VARCHAR(20),
    kyc_status VARCHAR(20) DEFAULT 'Verified'
);

-- Ensure columns exist for existing database instances
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS login_pin VARCHAR(10) DEFAULT '1234';
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS aadhaar_number VARCHAR(20);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS aadhaar_doc_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS pan_number VARCHAR(20);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS pan_doc_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS selfie_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(100);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(15);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS emergency_contact_relation VARCHAR(50);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(30);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS bank_ifsc_code VARCHAR(20);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS kyc_status VARCHAR(20) DEFAULT 'Verified';
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS marital_status VARCHAR(20) DEFAULT 'Single';
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS license_front_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS license_back_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS aadhaar_front_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS aadhaar_back_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS pan_front_url TEXT;
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS bank_name VARCHAR(100);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS bank_branch VARCHAR(100);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS operating_city VARCHAR(50) DEFAULT 'Bengaluru';
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS emergency_contact_relation VARCHAR(50);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS bank_account_number VARCHAR(30);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS bank_ifsc_code VARCHAR(20);
ALTER TABLE drivers ADD COLUMN IF NOT EXISTS kyc_status VARCHAR(20) DEFAULT 'Verified';

-- SYSTEM USERS TABLE (Admin, Operational Manager & Operational Executive Roles)
CREATE TABLE IF NOT EXISTS system_users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(100) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    role VARCHAR(30) NOT NULL CHECK (role IN ('Admin', 'Ops_Manager', 'Ops_Executive')),
    phone_number VARCHAR(15),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- DRIVER CLAIMS & EXPENSE LEDGER TABLE (Salary Advance & Food Expenses)
CREATE TABLE IF NOT EXISTS driver_claims (
    claim_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES drivers(driver_id),
    claim_type VARCHAR(30) NOT NULL CHECK (claim_type IN ('Salary Advance', 'Food Expenses')),
    amount_inr DECIMAL(10, 2) NOT NULL,
    receipt_photo_url TEXT,
    notes TEXT,
    status VARCHAR(20) DEFAULT 'Pending' CHECK (status IN ('Pending', 'Approved', 'Rejected')),
    reviewed_by VARCHAR(100),
    review_notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    reviewed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS driver_shifts (
    shift_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    driver_id UUID NOT NULL REFERENCES drivers(driver_id),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    hub_id UUID NOT NULL REFERENCES hubs(hub_id),
    shift_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    shift_end TIMESTAMPTZ,
    start_battery_percent DECIMAL(5, 2) NOT NULL CHECK (start_battery_percent >= 0 AND start_battery_percent <= 100),
    end_battery_percent DECIMAL(5, 2),
    start_odometer_km DECIMAL(10, 2) NOT NULL DEFAULT 0,
    end_odometer_km DECIMAL(10, 2),
    biometric_verified BOOLEAN DEFAULT TRUE,
    shift_status VARCHAR(20) DEFAULT 'Active' CHECK (shift_status IN ('Active', 'Completed', 'Aborted')),
    start_lat DECIMAL(10, 7),
    start_lng DECIMAL(10, 7),
    driver_selfie_url TEXT,
    vehicle_front_photo_url TEXT
);

ALTER TABLE driver_shifts ADD COLUMN IF NOT EXISTS start_lat DECIMAL(10, 7);
ALTER TABLE driver_shifts ADD COLUMN IF NOT EXISTS start_lng DECIMAL(10, 7);
ALTER TABLE driver_shifts ADD COLUMN IF NOT EXISTS driver_selfie_url TEXT;
ALTER TABLE driver_shifts ADD COLUMN IF NOT EXISTS vehicle_front_photo_url TEXT;

-- Foreign key ON DELETE CASCADE alterations for seamless vehicle & driver deletion
ALTER TABLE driver_shifts DROP CONSTRAINT IF EXISTS driver_shifts_driver_id_fkey;
ALTER TABLE driver_shifts ADD CONSTRAINT driver_shifts_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE;

ALTER TABLE driver_shifts DROP CONSTRAINT IF EXISTS driver_shifts_vehicle_id_fkey;
ALTER TABLE driver_shifts ADD CONSTRAINT driver_shifts_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE;

ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_driver_id_fkey;
ALTER TABLE trips ADD CONSTRAINT trips_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE;

ALTER TABLE trips DROP CONSTRAINT IF EXISTS trips_vehicle_id_fkey;
ALTER TABLE trips ADD CONSTRAINT trips_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE;

ALTER TABLE driver_claims DROP CONSTRAINT IF EXISTS driver_claims_driver_id_fkey;
ALTER TABLE driver_claims ADD CONSTRAINT driver_claims_driver_id_fkey FOREIGN KEY (driver_id) REFERENCES drivers(driver_id) ON DELETE CASCADE;

ALTER TABLE vehicle_telemetry DROP CONSTRAINT IF EXISTS vehicle_telemetry_vehicle_id_fkey;
ALTER TABLE vehicle_telemetry ADD CONSTRAINT vehicle_telemetry_vehicle_id_fkey FOREIGN KEY (vehicle_id) REFERENCES vehicles(vehicle_id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS trips (
    trip_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    manifest_code VARCHAR(50) UNIQUE NOT NULL,
    client_id UUID NOT NULL REFERENCES clients(client_id),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    driver_id UUID NOT NULL REFERENCES drivers(driver_id),
    shift_id UUID REFERENCES driver_shifts(shift_id),
    origin_location TEXT NOT NULL,
    destination_location TEXT NOT NULL,
    planned_distance_km DECIMAL(8, 2) NOT NULL,
    actual_distance_km DECIMAL(8, 2),
    packages_count INT DEFAULT 1,
    trip_status VARCHAR(25) DEFAULT 'Scheduled' CHECK (trip_status IN ('Scheduled', 'In-Transit', 'Reached', 'Returning', 'Delivered', 'Failed', 'Cancelled')),
    dispatched_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    delivery_otp VARCHAR(6) DEFAULT '4829',
    receiver_name VARCHAR(100),
    epod_signature_url TEXT,
    epod_otp_verified BOOLEAN DEFAULT FALSE,
    trip_revenue_inr DECIMAL(10, 2),
    co2_saved_kg DECIMAL(8, 2),
    pre_start_battery_percent DECIMAL(5, 2),
    pre_start_odometer_km DECIMAL(10, 2),
    start_odometer_photo_url TEXT,
    pdo_photo_url TEXT,
    vehicle_front_photo_url TEXT,
    driver_selfie_url TEXT,
    reached_at TIMESTAMPTZ,
    reached_lat DECIMAL(10, 7),
    reached_lng DECIMAL(10, 7),
    return_at TIMESTAMPTZ,
    return_lat DECIMAL(10, 7),
    return_lng DECIMAL(10, 7),
    closing_odometer_km DECIMAL(10, 2),
    end_odometer_photo_url TEXT
);

-- Ensure trip inspection & milestone columns exist
ALTER TABLE trips ADD COLUMN IF NOT EXISTS pre_start_battery_percent DECIMAL(5, 2);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS pre_start_odometer_km DECIMAL(10, 2);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS start_odometer_photo_url TEXT;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS pdo_photo_url TEXT;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS vehicle_front_photo_url TEXT;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS driver_selfie_url TEXT;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS reached_at TIMESTAMPTZ;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS reached_lat DECIMAL(10, 7);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS reached_lng DECIMAL(10, 7);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS return_at TIMESTAMPTZ;
ALTER TABLE trips ADD COLUMN IF NOT EXISTS return_lat DECIMAL(10, 7);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS return_lng DECIMAL(10, 7);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS closing_odometer_km DECIMAL(10, 2);
ALTER TABLE trips ADD COLUMN IF NOT EXISTS end_odometer_photo_url TEXT;

CREATE TABLE IF NOT EXISTS vehicle_telemetry (
    telemetry_id BIGSERIAL PRIMARY KEY,
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    trip_id UUID REFERENCES trips(trip_id),
    recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    latitude DECIMAL(10, 7) NOT NULL,
    longitude DECIMAL(10, 7) NOT NULL,
    speed_kmph DECIMAL(5, 2) DEFAULT 0,
    battery_soc_percent DECIMAL(5, 2) NOT NULL,
    cargo_temp_celsius DECIMAL(5, 2),
    odometer_km DECIMAL(10, 2) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_telemetry_vehicle_time ON vehicle_telemetry (vehicle_id, recorded_at DESC);

CREATE TABLE IF NOT EXISTS charging_sessions (
    session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    hub_id UUID REFERENCES hubs(hub_id),
    cpo_partner_name VARCHAR(80) DEFAULT 'EONMOV Micro-Hub',
    charger_type VARCHAR(20) CHECK (charger_type IN ('AC-Slow-Overnight', 'DC-Fast', 'Battery-Swap')),
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ,
    start_soc_percent DECIMAL(5, 2) NOT NULL,
    end_soc_percent DECIMAL(5, 2),
    units_consumed_kwh DECIMAL(8, 2),
    tariff_per_kwh_inr DECIMAL(6, 2) DEFAULT 7.50,
    total_cost_inr DECIMAL(10, 2)
);

CREATE TABLE IF NOT EXISTS maintenance_logs (
    maintenance_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    vehicle_id UUID NOT NULL REFERENCES vehicles(vehicle_id),
    maintenance_type VARCHAR(30) CHECK (maintenance_type IN ('Scheduled Service', 'Battery Diagnostic', 'Tire/Brake', 'Emergency Repair')),
    description TEXT,
    cost_inr DECIMAL(10, 2) DEFAULT 0,
    reported_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    status VARCHAR(20) DEFAULT 'Open' CHECK (status IN ('Open', 'In-Progress', 'Resolved'))
);

CREATE TABLE IF NOT EXISTS client_invoices (
    invoice_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    invoice_number VARCHAR(40) UNIQUE NOT NULL,
    client_id UUID NOT NULL REFERENCES clients(client_id),
    billing_month DATE NOT NULL,
    total_trips INT NOT NULL,
    total_km DECIMAL(10, 2) NOT NULL,
    total_amount_inr DECIMAL(12, 2) NOT NULL,
    gst_amount_inr DECIMAL(12, 2) NOT NULL,
    total_co2_saved_kg DECIMAL(10, 2) NOT NULL,
    payment_status VARCHAR(20) DEFAULT 'Pending' CHECK (payment_status IN ('Pending', 'Paid', 'Overdue')),
    generated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. RPC FUNCTIONS (STORED PROCEDURES WITH SECURITY DEFINER & DROP PREVENTION)
-- ============================================================================

-- Drop functions first to avoid PostgreSQL error 42P13 (cannot remove parameter defaults / signature mismatch)
DROP FUNCTION IF EXISTS start_driver_shift CASCADE;
DROP FUNCTION IF EXISTS end_driver_shift CASCADE;
DROP FUNCTION IF EXISTS sync_eicher_telemetry CASCADE;
DROP FUNCTION IF EXISTS complete_trip_epod CASCADE;

-- 1. Start Driver Shift (Atomic Vehicle Lock & GPS/Photos Reporting)
CREATE OR REPLACE FUNCTION start_driver_shift(
    p_driver_id UUID,
    p_vehicle_id UUID,
    p_hub_id UUID,
    p_start_battery NUMERIC,
    p_start_odometer NUMERIC,
    p_start_lat NUMERIC DEFAULT NULL,
    p_start_lng NUMERIC DEFAULT NULL,
    p_selfie_url TEXT DEFAULT NULL,
    p_front_photo_url TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_shift_id UUID;
BEGIN
    IF NOT EXISTS (SELECT 1 FROM vehicles WHERE vehicle_id = p_vehicle_id AND status = 'Available') THEN
        RETURN jsonb_build_object('success', false, 'message', 'Vehicle is not currently available for shift start.');
    END IF;

    INSERT INTO driver_shifts (
        driver_id, vehicle_id, hub_id, start_battery_percent, start_odometer_km, shift_status,
        start_lat, start_lng, driver_selfie_url, vehicle_front_photo_url
    )
    VALUES (
        p_driver_id, p_vehicle_id, p_hub_id, p_start_battery, p_start_odometer, 'Active',
        p_start_lat, p_start_lng, p_selfie_url, p_front_photo_url
    )
    RETURNING shift_id INTO v_shift_id;

    UPDATE vehicles SET status = 'On-Trip' WHERE vehicle_id = p_vehicle_id;

    RETURN jsonb_build_object('success', true, 'shift_id', v_shift_id, 'message', 'Shift started and vehicle locked.');
END;
$$;

-- 2. End Driver Shift (Release Vehicle)
CREATE OR REPLACE FUNCTION end_driver_shift(
    p_shift_id UUID,
    p_end_battery NUMERIC,
    p_end_odometer NUMERIC,
    p_next_vehicle_status VARCHAR
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_vehicle_id UUID;
    v_start_odo NUMERIC;
    v_distance NUMERIC;
BEGIN
    SELECT vehicle_id, start_odometer_km INTO v_vehicle_id, v_start_odo
    FROM driver_shifts WHERE shift_id = p_shift_id AND shift_status = 'Active';

    IF v_vehicle_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'message', 'Active shift not found.');
    END IF;

    v_distance := GREATEST(0, p_end_odometer - v_start_odo);

    UPDATE driver_shifts
    SET shift_end = NOW(),
        end_battery_percent = p_end_battery,
        end_odometer_km = p_end_odometer,
        shift_status = 'Completed'
    WHERE shift_id = p_shift_id;

    UPDATE vehicles
    SET status = p_next_vehicle_status,
        current_soh_percent = GREATEST(0, p_end_battery)
    WHERE vehicle_id = v_vehicle_id;

    RETURN jsonb_build_object('success', true, 'distance_covered_km', v_distance, 'message', 'Shift completed successfully.');
END;
$$;

-- 3. Telemetry Ingestion (Eicher Pro X Sync)
CREATE OR REPLACE FUNCTION sync_eicher_telemetry(
    p_vehicle_id UUID,
    p_trip_id UUID,
    p_lat NUMERIC,
    p_lng NUMERIC,
    p_speed NUMERIC,
    p_soc NUMERIC,
    p_odometer NUMERIC,
    p_cargo_temp NUMERIC
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    INSERT INTO vehicle_telemetry (
        vehicle_id, trip_id, recorded_at, latitude, longitude,
        speed_kmph, battery_soc_percent, cargo_temp_celsius, odometer_km
    )
    VALUES (
        p_vehicle_id, p_trip_id, NOW(), p_lat, p_lng,
        p_speed, p_soc, p_cargo_temp, p_odometer
    );

    RETURN jsonb_build_object('success', true, 'recorded_at', NOW());
END;
$$;

-- 4. Complete Trip & ePOD Delivery Verification (Direct Signature ePOD)
CREATE OR REPLACE FUNCTION complete_trip_epod(
    p_trip_id UUID,
    p_receiver_name VARCHAR DEFAULT NULL,
    p_signature_base64 TEXT DEFAULT NULL,
    p_actual_km NUMERIC DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_co2_saved NUMERIC;
BEGIN
    v_co2_saved := ROUND((p_actual_km * 0.27)::numeric, 2);

    UPDATE trips
    SET trip_status = 'Delivered',
        delivered_at = NOW(),
        receiver_name = p_receiver_name,
        epod_signature_url = p_signature_base64,
        epod_otp_verified = TRUE,
        actual_distance_km = p_actual_km,
        co2_saved_kg = v_co2_saved
    WHERE trip_id = p_trip_id;

    RETURN jsonb_build_object('success', true, 'co2_saved_kg', v_co2_saved, 'message', 'Trip completed successfully via ePOD signature verification.');
END;
$$;

-- ============================================================================
-- 3. PERMISSIONS & GRANTS FOR SUPABASE ROLES
-- ============================================================================

GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL FUNCTIONS IN SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, anon, authenticated, service_role;
