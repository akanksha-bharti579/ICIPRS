# ICIPRS – Intelligent Campus Issue Prediction & Resolution System

## 🚀 Project Overview
**ICIPRS** is a centralized, AI-enhanced, full-stack web platform designed to streamline the reporting, tracking, and resolution of campus maintenance and infrastructure issues. Built with modern web technologies, it eliminates manual reporting (e.g., WhatsApp groups or physical registers) by providing dedicated role-based portals, a robust ticketing system, SLA tracking, and an AI-driven predictive analytics engine.

This repository contains the complete frontend UI implementation demonstrating the architectural pattern, design system, and core user flows required for a production-ready SaaS application.

---

## 🏗️ System Architecture

The application follows a standard **3-Tier Architecture**:

1. **Presentation Layer (Frontend UI)**
   - Built with Vanilla HTML5, CSS3, and JavaScript (ES6+).
   - Custom Glassmorphism design system for a premium aesthetic.
   - Dynamic UI state management without heavy frameworks, ensuring ultra-fast load times.
   
2. **Business Logic Layer (Backend API - Planned)**
   - Designed to integrate with a Node.js / Express OR Python FastAPI backend.
   - RESTful API endpoints mapped out for authentication, issue ingestion, assignment workflows, and analytics.
   
3. **Data Layer (Database - Planned)**
   - Document-oriented NoSQL database (MongoDB Atlas) structured to handle unstructured data like issue logs, image metadata, and telemetry.

---

## 🌟 Core Modules & Features

### 1. Unified Authentication System
- Secure login and registration flows.
- **Role-Based Access Control (RBAC):** Automatically routes users to their specific dashboards based on their role (Student/User, Administrator, Technician).
- Password strength validation and JWT authorization structure.

### 2. Intelligent Issue Management (User Portal)
- Multi-step wizard for raising comprehensive tickets.
- **Geo-location Tagging:** Auto-detects the user's campus block/building.
- **Evidence Upload:** Drag-and-drop interface for attaching images to provide proof of the issue.
- Real-time SLA (Service Level Agreement) countdown timers tracking target resolution times based on priority (Low, Medium, High, Critical).

### 3. Command Center (Admin Portal)
- **Bird’s Eye Analytics:** Chart.js integration visualizing issue trends, category breakdown, and technician resolution rates.
- **Smart Technician Assignment:** Workflow to assign issues to technicians based on workload balancing and specialty matching.
- **Kanban Board:** Visual drag-and-drop style workflow to track issues from `Pending` → `Closed`.

### 4. Technician Workflow (Tech Portal)
- Prioritized task queue highlighting SLA-breached or critical issues.
- One-click status updates and work-note logging.

### 5. Prediction Engine (AI Module)
- **Proactive Maintenance Alerts:** Analyzes historical failure rates, frequency patterns, and asset lifespans to predict upcoming issues (e.g., *Network dropout probability high during exam week in Library*).
- Suggests pre-emptive maintenance tickets to administrators.

---

## 📁 Repository Structure

```text
ICIPRS/
│
├── frontend/
│   ├── index.html                   # Main Landing Page
│   │
│   ├── css/
│   │   ├── global.css               # Design System Variables & Base Styles
│   │   ├── landing.css              # Landing page specific styles
│   │   ├── auth.css                 # Login/Register UI
│   │   └── dashboard.css            # Common dashboard components (cards, kanban, stats)
│   │
│   ├── js/
│   │   ├── utils.js                 # Global helpers (formatting, SLAs, toast UI)
│   │   ├── auth.js                  # Mock State Store & Auth routing logic
│   │   ├── landing.js               # Landing page animations
│   │   ├── dashboard.js             # User/Student Portal logic
│   │   ├── admin.js                 # Admin Command Center logic
│   │   └── technician.js            # Technician Task management logic
│   │
│   └── pages/
│       ├── login.html               # Authentication Portal
│       ├── register.html            # Account Creation
│       ├── user-dashboard.html      # Student interface
│       ├── admin-dashboard.html     # Administration interface
│       └── technician-dashboard.html# Workforce interface
│
└── README.md                        # Documentation
```

---

## 💻 Tech Stack Justification

- **UI/UX Design:** Built entirely from scratch using CSS Variables and Flexbox/Grid to prove deep understanding of browser rendering and modern aesthetics without relying on pre-built templates like Bootstrap.
- **Data Visualization:** `Chart.js` is leveraged in the Admin dashboard for lightweight, highly customizable data rendering.
- **State Management:** Uses browser `localStorage` as a mock NoSQL document store to demonstrate full CRUD capabilities, relational data mapping (Assignee -> Technician), and persistence prior to backend integration.

---

## 🚀 How to Run Locally

Because the frontend is built using native web technologies, no build step (`npm install` or `webpack`) is required.

1. Clone or download the repository.
2. Ensure you have a local web server (like VS Code Live Server extension or `python -m http.server`).
3. Serve the directory root and open `frontend/index.html` in your browser.
4. Use the **Quick Demo Login** buttons on the Login page to instantly preview the different role-based views.

---

*Designed and engineered for a Smarter Campus.*
