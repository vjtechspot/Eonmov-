-- EONMOV Sample Test Data (Hub + Client + Eicher Pro X EV + Driver + Sample Trip)
DO $$
DECLARE
    v_hub_id UUID;
    v_client_id UUID;
    v_vehicle_id UUID;
    v_driver_id UUID;
BEGIN
    -- 1. Ensure Default Hub exists
    INSERT INTO hubs (
        hub_code, hub_name, city, address, latitude, longitude, total_charging_bays
    )
    VALUES (
        'BLR-HUB-01', 'Koramangala EV Micro-Hub', 'Bengaluru',
        '80ft Road, Koramangala 4th Block, Bengaluru', 12.9352000, 77.6245000, 12
    )
    ON CONFLICT (hub_code) DO UPDATE SET is_active = TRUE
    RETURNING hub_id INTO v_hub_id;

    IF v_hub_id IS NULL THEN
        SELECT hub_id INTO v_hub_id FROM hubs WHERE hub_code = 'BLR-HUB-01';
    END IF;

    -- 2. Ensure Default Client exists
    INSERT INTO clients (
        company_name, vertical, billing_model, contract_rate_inr,
        contact_person, contact_email, gst_number
    )
    VALUES (
        'Zepto Quick Commerce', 'Quick Commerce', 'Per-Trip/Manifest', 1250.00,
        'Operations Lead', 'fleet@zepto-partner.in', '29AAAAA0000A1Z5'
    )
    ON CONFLICT (contact_email) DO UPDATE SET status = 'Active'
    RETURNING client_id INTO v_client_id;

    IF v_client_id IS NULL THEN
        SELECT client_id INTO v_client_id FROM clients WHERE contact_email = 'fleet@zepto-partner.in';
    END IF;

    -- 3. Seed Test Vehicle (Eicher Pro X EV 10ft Container)
    INSERT INTO vehicles (
        registration_number, oem_manufacturer, model_name, vehicle_category,
        is_cold_chain, battery_capacity_kwh, current_soh_percent, home_hub_id,
        assigned_client_id, status, commissioned_date
    )
    VALUES (
        'KA-01-EV-9001', 'Eicher', 'Pro X EV 10ft Container', '4W-SCV',
        TRUE, 32.00, 99.50, v_hub_id, v_client_id, 'Available', '2026-09-01'
    )
    ON CONFLICT (registration_number) DO UPDATE SET status = 'Available'
    RETURNING vehicle_id INTO v_vehicle_id;

    IF v_vehicle_id IS NULL THEN
        SELECT vehicle_id INTO v_vehicle_id FROM vehicles WHERE registration_number = 'KA-01-EV-9001';
    END IF;

    -- 4. Seed Test Driver with Complete KYC & Emergency Contact
    INSERT INTO drivers (
        employee_code, full_name, phone_number, license_number,
        license_expiry, home_hub_id, training_certified, joined_date,
        login_pin, aadhaar_number, pan_number, emergency_contact_name,
        emergency_contact_phone, emergency_contact_relation,
        bank_account_number, bank_ifsc_code, kyc_status
    )
    VALUES (
        'DRV-BLR-001', 'Karthik Kumar', '9876543210', 'KA0120200012345',
        '2032-12-31', v_hub_id, TRUE, '2026-09-15',
        '4829', '987654321012', 'ABCDE1234F', 'Suresh Kumar',
        '9123456789', 'Father',
        '5010023489123', 'HDFC0001234', 'Verified'
    )
    ON CONFLICT (employee_code) DO UPDATE SET
        login_pin = EXCLUDED.login_pin,
        aadhaar_number = EXCLUDED.aadhaar_number,
        pan_number = EXCLUDED.pan_number,
        emergency_contact_name = EXCLUDED.emergency_contact_name,
        emergency_contact_phone = EXCLUDED.emergency_contact_phone,
        emergency_contact_relation = EXCLUDED.emergency_contact_relation,
        kyc_status = 'Verified'
    RETURNING driver_id INTO v_driver_id;

    IF v_driver_id IS NULL THEN
        SELECT driver_id INTO v_driver_id FROM drivers WHERE employee_code = 'DRV-BLR-001';
    END IF;

    -- 5. Seed System Users (Admin, Ops Manager & Ops Executive Roles)
    INSERT INTO system_users (username, password_hash, full_name, role, phone_number)
    VALUES
        ('admin', 'Eonmov@26', 'System Administrator', 'Admin', '9000000001'),
        ('ops_manager', 'Eonmov@26', 'Operations Manager (Fleet Lead)', 'Ops_Manager', '9000000002'),
        ('ops_exec', 'Eonmov@26', 'Operations Executive', 'Ops_Executive', '9000000003')
    ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash;

    -- 6. Seed Test Manifest/Trip
    INSERT INTO trips (
        manifest_code, client_id, vehicle_id, driver_id,
        origin_location, destination_location, planned_distance_km,
        packages_count, trip_status, delivery_otp, trip_revenue_inr
    )
    VALUES (
        'MAN-BLR-2026-101', v_client_id, v_vehicle_id, v_driver_id,
        'Koramangala Dark Store #4, Bengaluru', 'Indiranagar 100ft Road Hub, Bengaluru',
        12.5, 42, 'Scheduled', '4829', 1250.00
    )
    ON CONFLICT (manifest_code) DO NOTHING;

    -- 7. Seed Sample Driver Expense Claim
    INSERT INTO driver_claims (
        driver_id, claim_type, amount_inr, notes, status
    )
    VALUES (
        v_driver_id, 'Food Expenses', 350.00, 'Highway lunch & water during trip MAN-BLR-2026-101', 'Pending'
    )
    ON CONFLICT DO NOTHING;
END $$;
