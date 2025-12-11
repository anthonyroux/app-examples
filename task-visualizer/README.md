# ICEYE Task Visualizer

> Part of [ICEYE App Examples](https://github.com/iceye-ltd/app-examples) - Example applications demonstrating ICEYE API integration

A demo application for visualizing and managing ICEYE satellite tasking requests. View all your tasks, filter and search them, monitor their progress, and access products when ready.

[![License](https://img.shields.io/badge/license-MIT-blue)](LICENSE)
[![Python](https://img.shields.io/badge/python-3.9+-blue.svg)](https://www.python.org/downloads/)
[![Node](https://img.shields.io/badge/node-18+-green.svg)](https://nodejs.org/)

> **⚠️ Disclaimer:** This is a demo application for educational purposes. It is not intended for production use as-is. Support is provided on a best-effort basis. Before deploying to production, implement proper security measures, error handling, logging, monitoring, and follow your organization's security and compliance requirements.

---

## Overview

This demo application provides a comprehensive view of all your ICEYE tasking requests. It allows you to:

- **View All Tasks** - See all your tasking requests in one place
- **Filter & Search** - Filter by status, search by task ID, reference, or imaging mode
- **Monitor Progress** - View detailed task status, scene information, and progress
- **Access Products** - Download imagery products when tasks are fulfilled

**Use this to:** Learn how to list and manage multiple tasks, monitor task progress, and access products from the ICEYE API.

---

## Quick Start

### Prerequisites
- Python 3.9+ (with pip)
- Node.js 18+ (with npm)
- ICEYE API credentials

### Option 1: Automated Script (Recommended)

```bash
cd app-examples/task-visualizer

# Setup backend .env file
cd backend
cp .env.example .env
# IMPORTANT: Edit .env with your ICEYE credentials before continuing
cd ..

# Start everything
./dev.sh
```

This will:
- ✅ Check for dependencies and install if needed
- ✅ Start backend on port 8000
- ✅ Start frontend on port 5173
- ✅ Auto-reload on code changes

### Option 2: Manual Setup

**Backend Setup:**
```bash
cd backend
cp .env.example .env
# IMPORTANT: Edit .env with your ICEYE credentials
pip install -r requirements.txt
uvicorn api.main:app --reload --port 8000
```

**Frontend Setup (new terminal):**
```bash
cd frontend
npm install
npm run dev
```

### 3. Open Browser

Navigate to `http://localhost:5173`

**That's it!** 🎉

### Testing with Mock Server

To test with the mock server instead:
```bash
./dev-mock.sh
```

---

## Tech Stack

**Frontend:**
- React 18 + Vite 7
- Modern, responsive UI

**Backend:**
- Python 3.9+ with FastAPI
- Uvicorn ASGI server
- OAuth2 client credentials flow
- Token caching

## Project Structure

```
task-visualizer/
├── backend/              # FastAPI backend
│   ├── .env.example     # Environment template (COPY TO .env)
│   ├── api/
│   │   ├── routes/      # API endpoints
│   │   └── main.py      # App entry point
│   └── requirements.txt
│
└── frontend/            # React frontend
    ├── src/
    │   ├── components/  # React components
    │   │   ├── TaskList.jsx      # Task list with filtering
    │   │   ├── TaskDetails.jsx   # Task details and monitoring
    │   │   └── TaskProducts.jsx   # Product access
    │   ├── lib/         # API client
    │   └── App.jsx      # Main app
    ├── vite.config.js   # Proxy config
    └── package.json
```

## Features

### Task List View
- View all tasks in a grid layout
- Filter by status (RECEIVED, SCHEDULED, ACTIVE, FULFILLED, DONE, etc.)
- Search by task ID, reference, or imaging mode
- Sort by creation date or update date
- Pagination support with "Load More"
- Real-time status badges with color coding

### Task Details View
- Complete task configuration information
- Real-time status updates (auto-refreshes every 5 seconds)
- Scene details when available (imaging time, parameters)
- Product access when tasks are fulfilled
- Terminal state handling (failed, canceled, rejected, etc.)

### Product Access
- Automatic product loading when tasks reach FULFILLED or DONE status
- Product type and metadata display
- Direct download links for all product assets
- Support for multiple product types (GRD, GRD_COG, QLK, etc.)

## API Endpoints

### Tasks
- `GET /api/tasks` - List all tasks (supports filtering, pagination, sorting)
- `GET /api/tasks/{id}` - Get task details
- `GET /api/tasks/{id}/products` - Get task products
- `GET /api/tasks/{id}/scene` - Get scene details

Full API docs: http://localhost:8000/docs

## Configuration

### Backend Configuration

**Environment Variables** (`.env`):
```bash
ICEYE_API_URL=https://platform.iceye.com/api
ICEYE_AUTH_URL=your-oauth-base-url-here
ICEYE_CLIENT_ID=your-client-id-here
ICEYE_CLIENT_SECRET=your-client-secret-here
FRONTEND_URL=http://localhost:5173
```

See `.env.example` for details.

## Use Cases

This demo is perfect for:

- **Learning** - Understand how to list and manage multiple tasks
- **Monitoring** - Track task progress and status updates
- **Product Access** - Learn how to retrieve and download products
- **Reference** - See concrete patterns for task management workflows
- **Starting Point** - Customize for your specific needs

## License

MIT License - see [LICENSE](../LICENSE) file for details.

## Support

- **Issues:** [GitHub Issues](https://github.com/iceye-ltd/app-examples/issues)
- **ICEYE Docs:** https://docs.iceye.com/constellation/api/
