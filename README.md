# Smart Campus Asset Lifecycle Management System (SCALMS)

An enterprise campus asset lifecycle management portal built to track physical IT, computing, and laboratory hardware across procurement, registration, allocation, maintenance, transfer, retirement, and disposal.

## Key Features

- **Executive Asset Overview:** Real-time telemetry tracking total registered assets, procured valuation, active maintenance items, and upcoming warranty/AMC expirations.
- **Core Lifecycle Modules:**
  - **Dashboard:** Interactive category breakdown and operational readiness analytics across lifecycle states.
  - **Asset Inventory:** Centralized registry of campus hardware (laptops, desktop workstations, monitors, projectors, lab equipment).
  - **Procurement (POs):** End-to-end purchase order tracking and capital equipment outlay management.
  - **Allocations & Transfers:** Seamless assignment and inter-departmental movement of hardware assets.
  - **Maintenance Work:** Repair expenditure logging and active service tracking.
  - **Retirement & Disposal:** Structured end-of-life asset decommissioning workflows.
  - **Vendor Directory:** Centralized supplier and AMC contract management.
- **Role-Based Persona Switching:** Supports multi-role workflows across **Admin**, **Procurement**, **Asset Manager**, **Technician**, **HOD**, and **Faculty Staff** views.

## Tech Stack

- **Frontend:** React, TypeScript, Vite
- **Backend / Server:** Node.js / TypeScript (`server.ts`)
- **Database & Authentication:** Firebase Firestore & Firebase Auth
- **Package Manager:** Bun / npm

## Getting Started

### 1. Clone the Repository
```bash
git clone [https://github.com/Kshama-Hiremath/scalms-campus-portal.git](https://github.com/Kshama-Hiremath/scalms-campus-portal.git)
cd scalms-campus-portal

├── public/assets/aistudio/   # Static assets
├── src/                      # Application components, pages, and services
├── firebase-applet-config.json
├── index.html
├── package.json
├── server.ts                 # Backend server entry point
├── tsconfig.json
└── vite.config.ts
