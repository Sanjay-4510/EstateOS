# EstateOS
### AI-Powered Property Intelligence & Smart Community Management Platform

<p align="center">

**Beyond Property Listings. Into Intelligent Living.**

An integrated platform connecting AI-powered property discovery, digital twins, predictive intelligence, and residential community operations.

**Built for Snapdragon Global Hackathon 2026**

</p>

---

## 1. Overview

The real estate industry is largely focused on property discovery and transactions. However, finding a property is only one part of the experience. Understanding property conditions, monitoring building performance, managing maintenance, and maintaining residential communities are equally important.

**EstateOS** addresses this gap by bringing property discovery and intelligent residential operations together in a unified platform.

It combines a public-facing real estate website with an integrated management portal, AI-powered analysis modules, interactive 3D building visualization, and cloud-backed data management.

Rather than functioning as a conventional property listing website, EstateOS aims to create an intelligent ecosystem for property buyers, owners, tenants, and community managers.

### The Core Idea

EstateOS connects three major layers:

1. **Discover:** Find and evaluate properties through intelligent property discovery and personalized recommendations.
2. **Understand:** Analyze property and building conditions through AI intelligence and digital twin visualization.
3. **Manage:** Coordinate residential operations, maintenance, residents, documents, and energy consumption through a unified portal.

---

## 2. Problem Statement

Conventional property platforms and residential management systems often operate independently.

This creates several challenges:

- Property discovery and property evaluation are disconnected.
- Buyers lack a unified way to compare properties against their requirements.
- Residential maintenance is frequently reactive rather than proactive.
- Energy and water consumption patterns are difficult to monitor.
- Building information and property documents are scattered across different systems.
- Owners, tenants, and managers use disconnected workflows.

EstateOS addresses these challenges through an integrated property intelligence and community management platform.

---

## 3. Solution Architecture

EstateOS consists of two connected user-facing applications supported by a shared backend and cloud database.

```text
                    ESTATEOS
                       |
          +------------+------------+
          |                         |
     MAIN WEBSITE              ESTATEOS PORTAL
          |                         |
   Property Discovery          User Authentication
   Buy / Rent                  Role-Based Dashboards
   AI Matchmaker               Community Management
          |                         |
          +------------+------------+
                       |
                 FASTAPI BACKEND
                       |
          +------------+-------------+
          |            |             |
       AI ENGINE    DATA SERVICES   REST APIs
          |            |             |
     Matchmaker    Supabase       Prediction
     Water AI      PostgreSQL     Analysis
     Maintenance   Authentication Document APIs
     Energy AI     User Data
     Property Health
                       |
                CLOUD INFRASTRUCTURE
```

### Application Components

| Component | Responsibility |
|---|---|
| Main Website | Public property discovery and search |
| AI Matchmaker | Personalized property recommendations |
| EstateOS Portal | Role-based residential management |
| Digital Twin | Interactive 3D building visualization |
| FastAPI Backend | AI processing and application APIs |
| Supabase | Authentication and persistent application data |

---

# 4. Main Website — Property Discovery

The main website is the public entry point to EstateOS.

It allows visitors to explore properties and access the platform's property discovery experience.

### Functionalities

- Property discovery interface.
- Buy and rent navigation.
- Property search and filtering.
- Property information and specifications.
- Featured property sections.
- AI Property Matchmaker entry point.
- User sign-in and portal access.

### User Journey

```text
Visitor opens EstateOS
          |
          v
   Explore properties
          |
          v
  Search / Apply filters
          |
          v
  Review property details
          |
          v
  Use AI Property Matchmaker
          |
          v
  Sign in / Register when needed
          |
          v
      EstateOS Portal
```

The main website and portal are integrated within the same React application.

---

# 5. AI Property Matchmaker

### Purpose

The AI Property Matchmaker helps users identify properties that better align with their requirements.

Instead of relying only on manual browsing, users provide their preferences and receive ranked property recommendations.

### Input Parameters

- Budget.
- Preferred location.
- Property type.
- Number of bedrooms.
- Desired amenities.

### Matching Process

The backend evaluates the available property information against user preferences.

The current preference-based scoring approach uses the following weights:

| Matching Factor | Weight |
|---|---:|
| Budget compatibility | 35% |
| Location preference | 25% |
| Amenities | 20% |
| Property type | 10% |
| Bedrooms | 10% |
| **Total** | **100%** |

### Processing Flow

```text
User enters preferences
          |
          v
Frontend sends API request
          |
          v
FastAPI Matchmaker endpoint
          |
          v
Evaluate available properties
          |
          v
Calculate preference scores
          |
          v
Rank matching properties
          |
          v
Return recommendations
          |
          v
Display ranked results
```

**Current implementation:** Preference-based scoring and ranking. It should not be described as a trained machine-learning recommendation model.

---

# 6. Interactive Digital Twin

### Purpose

The Digital Twin provides an interactive visual representation of a residential building.

It connects building visualization with apartment-level information and maintenance status.

### Functionalities

- Imported 3D apartment building model.
- Building-level visualization.
- Multi-floor navigation.
- Floor selection.
- Apartment selection.
- Unit information inspector.
- Visual maintenance indicators.
- Maintenance ticket integration.
- Interior visualization mode.

### User Journey

```text
Open Digital Twin
        |
        v
View 3D Building
        |
        v
Select a Floor
        |
        v
Select an Apartment
        |
        v
Inspect Unit Information
        |
        v
Check Maintenance Status
        |
        v
Create / Resolve Maintenance Ticket
        |
        v
Update Unit Visualization
```

### Apartment Intelligence

The unit inspector displays information such as:

- Apartment number.
- Floor.
- Unit status.
- Area.
- Occupancy information.
- Health score.
- Energy and water indicators.

Maintenance ticket status can influence the corresponding apartment's visual status.

**Implementation note:** The imported 3D building model and illustrative apartment layout are demonstration visualizations. Not all displayed apartment sensor values are connected to live IoT devices.

---

# 7. AI Property Intelligence

EstateOS includes multiple intelligence modules designed to provide insights into residential building operations.

## 7.1 Property Health Score

The Property Health engine combines available building-operation indicators into a weighted score.

It evaluates factors such as:

- Maintenance performance.
- Water intelligence.
- Energy intelligence.
- Occupancy.
- Maintenance service resolution.

The engine calculates a normalized score using available data factors.

### Processing Flow

```text
Retrieve available property data
              |
              v
     Evaluate individual factors
              |
              v
      Calculate factor scores
              |
              v
   Apply configured factor weights
              |
              v
     Normalize available factors
              |
              v
       Property Health Score
              |
              v
       Recommendations
```

The engine also considers data coverage so that users can understand how much available information contributes to the result.

## 7.2 Water Intelligence

The Water Intelligence module identifies unusual water consumption patterns.

### Capabilities

- Water consumption analysis.
- Flow-rate monitoring.
- Unusual usage identification.
- Anomaly scoring.
- Risk classification.
- Explanations and recommendations.
- Prediction history.

### AI Approach

The implementation uses an Isolation Forest anomaly detection model.

### Processing Flow

```text
Water consumption data
          |
          v
     Feature processing
          |
          v
  Isolation Forest model
          |
          v
   Anomaly identification
          |
          v
    Risk classification
          |
          v
 Explanation and recommendation
```

## 7.3 Predictive Maintenance Intelligence

The maintenance module identifies unusual equipment operating patterns using telemetry-related features.

### Monitored Parameters

- Temperature.
- Vibration.
- Equipment usage.
- Equipment health indicators.

### Capabilities

- Equipment monitoring.
- Operating-pattern anomaly detection.
- Risk classification.
- Maintenance recommendations.
- Equipment status tracking.
- Maintenance ticket integration.

### AI Approach

An Isolation Forest model is trained using synthetic equipment telemetry.

**Important:** This is an anomaly detection prototype. It identifies unusual operating patterns; it does not establish verified equipment failures or calculate remaining useful life.

## 7.4 Energy Intelligence

The Energy Intelligence module helps users understand building energy consumption.

### Capabilities

- Monthly energy consumption tracking.
- Estimated electricity cost.
- Average consumption per occupied unit.
- Peak usage analysis.
- Historical consumption charts.
- Anomaly detection.
- Energy-saving recommendations.

### Analysis Approach

The backend uses statistical anomaly detection based on historical readings, including mean, standard deviation, and anomaly scores.

### Processing Flow

```text
Historical energy readings
             |
             v
       Calculate baseline
             |
             v
     Analyze current reading
             |
             v
      Calculate anomaly score
             |
             v
       Determine risk level
             |
             v
      Generate recommendation
```

Energy readings are currently user-entered demonstration data rather than automatically collected smart-meter data.

---

# 8. Community Management

EstateOS includes a portal designed for residential community operations.

### Resident Management

- Resident information management.
- Building association.
- Unit information.
- Occupancy status.
- Resident registration.

### Building Management

- Building registration.
- Building information.
- Location details.
- Total unit information.

### Maintenance Management

- Maintenance ticket creation.
- Ticket tracking.
- Status updates.
- Maintenance history.
- Integration with Digital Twin indicators.

### Role-Based Experience

EstateOS supports three user roles:

| Role | Primary Responsibilities |
|---|---|
| Owner | Property and building management |
| Tenant | Resident-facing services and information |
| Manager | Community and operational management |

The portal provides role-based navigation and dashboards.

---

# 9. Digital Property Passport

The Digital Property Passport provides a centralized location for property-related documents.

### Functionalities

- Upload property documents.
- Store document information.
- Access uploaded documents.
- Download documents.
- Delete documents.

This module is designed to make property documentation easier to organize and access.

---

# 10. Document Intelligence

The Document Intelligence module extracts and identifies useful information from supported PDF documents.

### Capabilities

- PDF text extraction.
- Keyword-based document classification.
- Date extraction.
- Amount identification.
- Reference identification.
- Document flagging.

### Processing Flow

```text
Upload PDF
    |
    v
Extract document text
    |
    v
Identify keywords and patterns
    |
    v
Extract dates / amounts / references
    |
    v
Classify document
    |
    v
Display extracted information
```

**Current scope:** The implementation uses PDF text extraction and rule-based analysis. It does not currently provide full OCR for scanned documents or general-purpose AI document understanding.

---

# 11. Community Digital Twin Simulator

The simulator allows users to explore illustrative changes to building conditions.

### Capabilities

- Baseline building information.
- Interactive simulation controls.
- Simulated property health.
- Baseline-versus-simulated comparison.
- Illustrative energy scenarios.

The simulator is intended to demonstrate how changing selected operational assumptions can affect building-level indicators.

Its outputs are simulations, not verified predictions of real-world building performance.

---

# 12. Technology Stack

### Frontend

| Technology | Usage |
|---|---|
| React | User interface |
| TypeScript | Type safety |
| Vite | Development and build tooling |
| CSS | Interface styling |
| Lucide React | Icons |
| Three.js | 3D rendering |
| React Three Fiber | React-based 3D integration |
| Drei | 3D visualization utilities |

### Backend

| Technology | Usage |
|---|---|
| Python | Backend development |
| FastAPI | REST API framework |
| Scikit-learn | Machine-learning models |
| Isolation Forest | Anomaly detection |
| Joblib | Model serialization |
| ONNX Runtime | Model execution where available |
| PDF processing libraries | Document text extraction |

### Database and Infrastructure

| Technology | Usage |
|---|---|
| Supabase | Backend-as-a-service |
| PostgreSQL | Persistent database |
| Supabase Auth | Authentication |
| Row Level Security | Database access control |
| Git | Version control |
| GitHub | Source-code repository |
| Vercel | Planned frontend hosting |
| Render | Planned backend hosting |

---

# 13. Repository Structure

The repository is organized into frontend and backend applications.

```text
snap_hackthon_pblm2/
│
├── frontend/
│   ├── public/
│   │   └── models/
│   │
│   ├── src/
│   │   ├── lib/
│   │   ├── portal/
│   │   ├── App.tsx
│   │   ├── App.css
│   │   └── main.tsx
│   │
│   ├── package.json
│   ├── vite.config.ts
│   └── .env
│
├── ai-backend/
│   ├── src/
│   │   ├── api.py
│   │   ├── energy_intelligence.py
│   │   └── AI modules
│   │
│   ├── requirements.txt
│   └── venv/
│
├── README.md
└── .gitignore
```

*This is a simplified architectural representation. Actual modules and supporting files may be organized differently.*

---

# 14. Local Installation and Setup

## Prerequisites

Install:

- Node.js and npm.
- Python 3.10 or newer.
- Git.
- Visual Studio Code.
- A Supabase project.

## Step 1: Clone the Repository

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
cd snap_hackthon_pblm2
```

Replace the URL with the actual repository URL.

## Step 2: Configure the Frontend

```powershell
cd frontend
npm install
```

Create a `.env` file inside the frontend directory.

```env
VITE_SUPABASE_URL=YOUR_SUPABASE_PROJECT_URL
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
VITE_API_BASE_URL=YOUR_BACKEND_API_URL
```

For local backend development, configure the API URL to:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Run the frontend:

```powershell
npm.cmd run dev
```

Frontend:

http://localhost:5173

## Step 3: Configure the Backend

Open another terminal:

```powershell
cd ai-backend
```

Create a virtual environment:

```powershell
python -m venv venv
```

Install the backend dependencies:

```powershell
.\venv\Scripts\python.exe -m pip install -r requirements.txt
```

Start the backend:

```powershell
.\venv\Scripts\python.exe -m uvicorn src.api:app --reload --host 0.0.0.0 --port 8000
```

Backend:

http://localhost:8000

Interactive API documentation:

http://localhost:8000/docs

---

# 15. Cloud Deployment

The intended deployment architecture separates the frontend and backend while retaining Supabase as the cloud database and authentication service.

| Service | Deployment Platform |
|---|---|
| React frontend | Vercel |
| FastAPI backend | Render |
| PostgreSQL database | Supabase |
| Authentication | Supabase Auth |

### Deployment Flow

```text
Developer pushes code to GitHub
              |
              v
       GitHub Repository
              |
        +-----+-----+
        |           |
        v           v
      Vercel      Render
        |           |
        v           v
   React Website  FastAPI Backend
        |           |
        +-----+-----+
              |
              v
           Supabase
        Database and Auth
```

### Frontend Deployment

- Connect the GitHub repository to Vercel.
- Set the frontend root directory to `frontend`.
- Build command: `npm run build`.
- Output directory: `dist`.
- Configure Supabase and backend environment variables.

### Backend Deployment

- Connect the GitHub repository to Render.
- Set the backend root directory to `ai-backend`.
- Build command:

```bash
pip install -r requirements.txt
```

- Start command:

```bash
uvicorn src.api:app --host 0.0.0.0 --port $PORT
```

- Configure the backend environment variables.
- Configure CORS to allow the deployed frontend domain.

### Production Configuration

Before public deployment:

- Replace local API addresses with the deployed backend URL.
- Configure the frontend environment variables.
- Configure Supabase Site URL and allowed redirect URLs.
- Verify database Row Level Security policies.
- Ensure private environment variables are not exposed.
- Test authentication and all backend-dependent features.

**Deployment status:** The hosting architecture above describes the planned deployment configuration. Update this section with the actual public URLs once deployment is completed.

---

# 16. API Architecture

The FastAPI backend provides endpoints for AI processing and application functionality.

The documented application endpoints include:

| Endpoint | Purpose |
|---|---|
| `/docs` | Interactive API documentation |
| `/health` | Backend health check |
| `/match/properties` | Property matching |
| `/energy/analyze` | Energy anomaly analysis |

Additional endpoints are available in the backend implementation.

API documentation can be accessed locally at:

`http://localhost:8000/docs`

---

# 17. Security and Data Handling

EstateOS uses Supabase authentication and PostgreSQL Row Level Security for user-related data access.

Security considerations include:

- Authenticated user access.
- Role-based portal experiences.
- User-scoped data queries.
- Database Row Level Security.
- Environment-based configuration.
- Separation of public and private credentials.

**Security requirements for deployment:**

- Never commit `.env` files.
- Never expose Supabase service-role keys in frontend code.
- Restrict backend CORS to trusted domains.
- Protect sensitive API endpoints.
- Validate and sanitize uploaded documents.
- Configure production authentication redirect URLs.

---

# 18. Current Implementation Scope

EstateOS is a functional hackathon prototype with connected frontend, backend, database, and AI demonstration modules.

The current implementation includes:

- Main property discovery website.
- Integrated owner, tenant, and manager portal.
- AI Property Matchmaker.
- Interactive 3D Digital Twin.
- Property Health Score.
- Water anomaly detection.
- Equipment operating-pattern anomaly detection.
- Energy analysis.
- Resident and building management.
- Digital Property Passport.
- Document Intelligence.
- Community Digital Twin Simulator.

### Prototype Limitations

Some modules use synthetic or user-entered demonstration data.

In particular:

- The 3D building does not represent a continuously synchronized live building model.
- Equipment anomaly detection does not establish actual equipment failures.
- Water and energy analysis depend on available historical or demonstration readings.
- The property matching engine uses configured preference scoring.
- Document Intelligence currently supports text-based PDF extraction rather than full scanned-document OCR.
- The simulator generates illustrative scenarios rather than verified engineering forecasts.

These limitations are documented to distinguish implemented functionality from future production capabilities.

---

# 19. Future Roadmap

EstateOS can be extended with:

- Live IoT building sensor integration.
- Real-time water and energy monitoring.
- Advanced property recommendation models.
- Computer vision for property inspections.
- OCR for scanned property documents.
- More detailed 3D interior digital twins.
- Predictive equipment maintenance using real failure history.
- Real-time resident and maintenance notifications.
- Advanced analytics for property managers.
- Mobile application support.

---

# 20. Git and Contribution Workflow

Clone the repository:

```bash
git clone YOUR_GITHUB_REPOSITORY_URL
```

Check repository status:

```bash
git status
```

Stage changes:

```bash
git add .
```

Commit:

```bash
git commit -m "Update EstateOS platform"
```

Push:

```bash
git push
```

For the first push, if the remote is not configured:

```bash
git remote add origin YOUR_GITHUB_REPOSITORY_URL
git branch -M main
git push -u origin main
```

Do not commit:

- `.env` files.
- API secrets.
- Service-role keys.
- Private credentials.
- Virtual environment directories.
- Local database backups containing sensitive data.

---

# 21. Project Vision

EstateOS aims to move beyond traditional property discovery by creating an integrated intelligence layer for residential real estate.

By combining property matching, digital twins, AI-based operational insights, and community management, the platform demonstrates how real estate experiences can evolve from disconnected services into a unified digital ecosystem.

**Discover smarter. Understand better. Manage intelligently.**

<p align="center">

### ESTATEOS

**Beyond Property Listings. Into Intelligent Living.**

Built for Snapdragon Global Hackathon 2026.

</p>