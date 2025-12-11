# Testing with Mock Server

This guide explains how to test the Task Visualizer application using the ICAS mock server.

## Prerequisites

1. **Mock Server** - The ICAS mock API server should be available at:
   ```
   ../live-api-viewer/mock-api
   ```
   If you don't have it, clone it or update the path in `dev-mock.sh`.

2. **Python 3.9+** - For backend and mock server
3. **Node.js 18+** - For frontend

## Quick Start

### Option 1: Automated Script (Recommended)

```bash
cd task-visualizer
./dev-mock.sh
```

This script will:
- ✅ Start the mock API server on port 9000
- ✅ Start the backend on port 8000 (configured to use mock server)
- ✅ Start the frontend on port 5173
- ✅ Automatically restore your original `.env` when stopped

### Option 2: Manual Setup

1. **Start Mock Server:**
   ```bash
   cd ../live-api-viewer/mock-api
   python3 server.py
   # Mock server runs on http://localhost:9000
   ```

2. **Configure Backend:**
   ```bash
   cd task-visualizer/backend
   cp .env.mock-direct .env
   ```

3. **Start Backend:**
   ```bash
   cd task-visualizer/backend
   pip install -r requirements.txt
   uvicorn api.main:app --reload --port 8000
   ```

4. **Start Frontend:**
   ```bash
   cd task-visualizer/frontend
   npm install
   npm run dev
   ```

5. **Open Browser:**
   Navigate to `http://localhost:5173`

## Creating Test Tasks

The mock server starts with an empty task list. To see tasks in the visualizer:

### Option A: Use the Tasking Demo App

1. Start the tasking-demo app (in another terminal):
   ```bash
   cd ../tasking-demo
   ./dev-mock.sh  # or use your preferred method
   ```

2. Create some tasks using the tasking-demo app
3. Switch back to the task visualizer - you should see the tasks!

### Option B: Use curl/Postman

Create tasks directly via the mock API:

```bash
# Get auth token
TOKEN=$(curl -X POST "http://localhost:9000/v1/token" \
  -H "Authorization: Basic $(echo -n 'mock-client-id:mock-client-secret' | base64)" \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=client_credentials" | jq -r '.access_token')

# Create a task
curl -X POST "http://localhost:9000/api/tasking/v2/tasks" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "contractID": "e920b068-6f60-4711-9093-66d3434e76f9",
    "imagingMode": "SPOTLIGHT_HIGH",
    "pointOfInterest": {
      "lat": 40.7128,
      "lon": -74.0060
    },
    "acquisitionWindow": {
      "start": "2024-01-01T00:00:00Z",
      "end": "2024-12-31T23:59:59Z"
    },
    "reference": "test-task-1"
  }'
```

## Mock Server Features

The mock server supports:

- ✅ **OAuth2 Authentication** - Uses `mock-client-id` and `mock-client-secret`
- ✅ **Task Creation** - Create tasks via POST `/api/tasking/v2/tasks`
- ✅ **Task Listing** - GET `/api/tasking/v2/tasks` returns all tasks
- ✅ **Task Details** - GET `/api/tasking/v2/tasks/{id}`
- ✅ **Task Products** - GET `/api/tasking/v2/tasks/{id}/products` (when FULFILLED/DONE)
- ✅ **Task Scene** - GET `/api/tasking/v2/tasks/{id}/scene` (when SCHEDULED/FULFILLED/DONE)
- ✅ **Task Status Progression** - Tasks automatically progress through statuses
- ✅ **Keyword-based Control** - Use `reference` field to control task behavior:
  - `fast-*` - Fast progression (15s total)
  - `normal-*` - Normal progression (75s total)
  - `slow-*` - Slow progression (150s total)
  - `fail-*` - Task will fail
  - `reject-*` - Task will be rejected

## Testing Search Functionality

The search feature works on all loaded tasks. Try searching for:

- **Task ID**: Partial or full task ID
- **Reference**: Task reference field
- **Imaging Mode**: e.g., "SPOTLIGHT", "STRIPMAP"
- **Priority**: e.g., "COMMERCIAL", "BACKGROUND"
- **SLA**: e.g., "SLA_12H", "12H"
- **Contract ID**: Contract identifier
- **Location**: Coordinates like "40.7128" or "-74.0060"

## Troubleshooting

### Mock Server Not Starting

- Check if port 9000 is already in use: `lsof -i :9000`
- Verify Python dependencies: `pip install -r requirements.txt` in mock-api directory
- Check mock server logs for errors

### Backend Can't Connect to Mock Server

- Verify mock server is running: `curl http://localhost:9000/docs`
- Check `.env` file points to `http://localhost:9000`
- Verify backend logs for connection errors

### No Tasks Showing

- Mock server starts with empty task list
- Create tasks using tasking-demo app or curl commands
- Check browser console for API errors
- Verify backend is proxying requests correctly

### Frontend Not Loading

- Check if port 5173 is available
- Verify `npm install` completed successfully
- Check browser console for errors
- Verify vite proxy is configured correctly

## Environment Files

- `.env.mock-direct` - Direct connection to mock server (port 9000)
- `.env.example` - Template for production credentials
- `.env` - Active configuration (created from one of the above)

## Next Steps

Once you've tested with the mock server:

1. **Test with Production**: Update `.env` with real ICAS credentials
2. **Deploy**: See deployment documentation
3. **Customize**: Modify components for your needs
