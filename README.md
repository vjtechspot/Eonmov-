# EONMOV Fleet & Driver OS (v1.1)

Complete Smart Electric Commercial Fleet Operations Platform featuring:
1. **Fleet & Admin Control Console** (`AdminControlConsole.jsx`): Real-time EV fleet status grid, live Eicher Pro X EV telemetry (SOC, Odometer, Speed, GPS), active locked shifts monitor, trip manifest dispatch, and ESG CO2 savings audit.
2. **Driver App** (`DriverApp.jsx` & `ActiveShiftOperations.jsx`): Biometric/Employee Code shift login, atomic vehicle locking, live Eicher telemetry sync, and ePOD (Touch Signature + 4-Digit Customer OTP).

## Folder Structure
```text
eonmov-fleet-driver-os/
├── database/
│   ├── 01_eonmov_complete_schema.sql   # Full tables, views, & RPC functions
│   └── 02_seed_test_data.sql           # Sample Eicher Pro X EV, driver & manifest
├── src/
│   ├── components/
│   │   ├── AdminControlConsole.jsx     # Live Fleet Grid, Telemetry & Manifest Dispatch
│   │   ├── DriverApp.jsx               # Driver login, atomic vehicle lock & shift close
│   │   └── ActiveShiftOperations.jsx   # Eicher Pro X EV telemetry & ePOD OTP/Signature
│   ├── lib/
│   │   └── supabaseClient.js           # Supabase client initialization
│   ├── App.jsx                         # Portal switcher (Fleet Console <-> Driver App)
│   ├── index.css
│   └── main.jsx
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── postcss.config.js
├── README.md
├── tailwind.config.js
└── vite.config.js
```

## Quick Setup & GitHub Push
1. Copy `.env.example` to `.env` and add your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
2. Execute `database/01_eonmov_complete_schema.sql` in Supabase SQL Editor to create database tables and RPC functions. Then run `database/02_seed_test_data.sql` (`Run without RLS`) to populate test vehicle `KA-01-EV-9001`, driver `DRV-BLR-001` (Phone: `9876543210`), and manifest `MAN-BLR-2026-101` (OTP: `4829`).
3. Install & run:
   ```bash
   npm install
   npm run dev
   ```
4. Push to GitHub:
   ```bash
   git init
   git add .
   git commit -m "Add EONMOV Fleet Control Console & Driver OS v1.1"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/eonmov-fleet-driver-os.git
   git push -u origin main
   ```
