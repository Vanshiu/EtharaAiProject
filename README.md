# Invenio: Inventory & Order Management System

A production-quality, fast, and secure **Inventory & Order Management System** built with Python FastAPI, PostgreSQL, and React. The system utilizes SQLAlchemy ORM, Pydantic V2 validations, database transactions, and pessimistic row-level locking for secure checkout stock tracking.

---

## 🚀 Key Features

- **📊 Dashboard Overview**: Real-time KPI summaries (Total Products, Registered Customers, Order Volume) and visual CSS bar charts outlining low inventory warnings.
- **📦 Product Management**: Clean CRUD workflow supporting SKU uniqueness, positive pricing bounds, and stock tracking.
- **👥 Customer Directory**: Registration forms enforcing email validation and uniqueness constraint checks.
- **🛒 Concurrency-Safe Orders**: Multi-item shopping rows, live subtotal calculations, client-side stock alert warnings, and detailed invoice receipts.
- **🔒 Relational Integrity & Concurrency**:
  - Employs pessimistic row-level locking (`SELECT ... FOR UPDATE`) during order checkout to prevent stock race-conditions under concurrent requests.
  - Transactions auto-rollback on any intermediate validation failures.
  - Deleting customers or products associated with active orders is blocked at the database level (`ON DELETE RESTRICT`).
  - Deleting orders automatically cascade-removes related line items and replenishes inventory stock.

---

## 🛠️ Technology Stack

- **Backend Core**: Python 3.10, FastAPI, Uvicorn, SQLAlchemy ORM (PostgreSQL driver).
- **Backend Validation**: Pydantic V2.
- **Frontend Core**: React (Vite), React Router v7, Axios API Client.
- **Frontend Aesthetics**: Vanilla CSS with customized dark-themed glassmorphism cards, glowing neon states, and responsive grids.
- **Database**: PostgreSQL 15.
- **Orchestration**: Docker, Docker Compose (Multi-stage build caches).

---

## 📁 Project Structure

```text
etheraAiPRoject/
├── backend/
│   ├── app/
│   │   ├── database.py   # Connection sessions and engine setup
│   │   ├── models.py     # SQLAlchemy relation models
│   │   ├── schemas.py    # Pydantic V2 validators
│   │   └── main.py       # FastAPI application and CRUD endpoints
│   ├── Dockerfile        # Backend runner context
│   └── requirements.txt  # Python requirements
├── frontend/
│   ├── src/
│   │   ├── assets/       # Media visual assets
│   │   ├── components/   # Layout Sidebar, Header, custom widgets
│   │   ├── pages/        # Dashboard, Products, Customers, Orders
│   │   ├── services/     # Axios client configuration
│   │   ├── App.jsx       # Main routing layout
│   │   ├── main.jsx      # Vite entrypoint
│   │   └── index.css     # Premium styling stylesheet
│   ├── Dockerfile        # Multi-stage production Nginx dockerfile
│   ├── nginx.conf        # Nginx server static asset configurations
│   └── package.json      # Node package requirements
├── docker-compose.yml    # Database + API + Web App orchestration
├── TESTING.md            # Detailed manual testing checklists
└── README.md             # Technical submission document
```

---

## ⚡ Setup & Run Instructions

Ensure you have **Docker** and **Docker Compose** installed on your machine.

### 🐳 Quick Start: Docker Compose (Recommended)

1. Clone or navigate to the workspace directory.
2. Build and launch all services with a single command:
   ```bash
   docker compose up --build
   ```
3. Once the database health checks pass, access the platforms:
   - **React Frontend**: [http://localhost:3000](http://localhost:3000)
   - **FastAPI API Swagger UI**: [http://localhost:8000/docs](http://localhost:8000/docs)
   - **API Health Check**: [http://localhost:8000/health](http://localhost:8000/health)

---

### 💻 Local Development Setup (Manual)

If you prefer to run services manually on your local system:

#### 1. Database Setup
- Set up a local **PostgreSQL** instance and create a database named `inventory_db`.
- Configure your connection parameters in a local environment.

#### 2. Backend Server
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a virtual environment and install packages:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows use: venv\Scripts\activate
   pip install -r requirements.txt
   ```
3. Set your connection string in your environment and start the server:
   ```bash
   # Windows PowerShell
   $env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/inventory_db"
   uvicorn app.main:app --reload --port 8000
   ```

#### 3. Frontend Client
1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install npm modules:
   ```bash
   npm install
   ```
3. Start the Vite development build server:
   ```bash
   npm run dev
   ```
4. Access the web dashboard at `http://localhost:5173`.

---

## 🔧 Environment Configurations

Customize properties using environmental flags:

| Key | Description | Default (Docker Network) |
|-----|-------------|--------------------------|
| `POSTGRES_USER` | Admin username for PostgreSQL | `postgres` |
| `POSTGRES_PASSWORD` | Admin password for PostgreSQL | `postgres` |
| `POSTGRES_DB` | Sub-database target name | `inventory_db` |
| `DATABASE_URL` | Complete connection string for engine | `postgresql://postgres:postgres@db:5432/inventory_db` |
| `VITE_API_URL` | API target server URL for frontend Axios | `http://localhost:8000` |

---

## 🌐 Production Cloud Deployment Guides

### ☁️ Backend Deployment: Render (FastAPI + PostgreSQL)

1. **Provision PostgreSQL Database**:
   - Create a new **PostgreSQL Database** on Render.
   - Note down the **Internal Database URL** for service connections or **External Database URL** for remote management.
2. **Deploy FastAPI Web Service**:
   - Register a new **Web Service** pointing to your Git repository.
   - Choose environment: `Docker` (Render automatically detects the `backend/Dockerfile` if configured).
   - In Render **Advanced settings**, set the **Docker Build Context** to `backend`.
   - Add the following environment variables:
     - `DATABASE_URL` = (Your Render Database URL)
   - Launch! The backend will spin up, auto-migrate database tables, and expose a secure API link.

---

### ☁️ Frontend Deployment: Vercel (React Vite App)

1. Create a Vercel project connected to your GitHub project workspace.
2. Set configuration parameters:
   - **Framework Preset**: `Vite`
   - **Root Directory**: `frontend`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add the API server target variable in **Environment Variables**:
   - `VITE_API_URL` = (Your Render deployed backend URL, e.g. `https://my-backend-app.onrender.com`)
4. Click **Deploy**. Vercel will bundle assets, configure edge caching, and export a live public HTTPS address.

---

## 📝 API Endpoint Documentation Summary

| Method | Endpoint | Description |
|--------|----------|-------------|
| **GET** | `/products` | Lists all products sorted alphabetically |
| **POST** | `/products` | Registers product. Validates unique SKUs |
| **GET** | `/products/{id}` | Returns single product details |
| **PUT** | `/products/{id}` | Updates existing product catalog card |
| **DELETE** | `/products/{id}` | Removes product, or blocks if referenced in orders |
| **GET** | `/customers` | Lists all clients in directory |
| **POST** | `/customers` | Registers customer profile. Enforces unique email |
| **GET** | `/customers/{id}` | Returns client directory details |
| **DELETE** | `/customers/{id}` | Deletes client, or blocks if order history exists |
| **GET** | `/orders` | Fetches sales checkout log |
| **POST** | `/orders` | Places order. Pessimistic locks stock rows, deducts, auto-calculates total |
| **GET** | `/orders/{id}` | Returns invoice items subtotal details |
| **DELETE** | `/orders/{id}` | Deletes order. Cascade-deletes items and replenishes inventory |
| **GET** | `/dashboard` | Returns summary counts and lowest stock warnings |

---

## 🏁 Submission Verification Checklist

Ensure the following properties are checked before submitting the final repository:
- [x] **Repository Ready**: Folder structure is clean; local test files, virtual environments (`venv/`), and `node_modules/` are blacklisted via `.gitignore` and `.dockerignore`.
- [x] **Docker Compose Active**: The entire platform boots up in order via database checks with persistent Named Volumes configured.
- [x] **Relational Safety Ensured**: Double check that trying to buy items with stock count $> \text{Inventory}$ rolls back the SQL database transaction.
- [x] **Aesthetics Wow Factor**: Open the interface at port `3000` to review interactive dashboard indicators, active warnings, and glowing modals.
- [x] **Readmes Prepared**: `README.md` and `TESTING.md` guides are complete.
