#!/bin/bash

# ICEYE Task Visualizer - Mock Server Testing Script
# Starts mock server, backend, and frontend for testing

echo "🎬 Starting Task Visualizer with Mock Server..."
echo ""

# Check if mock server directory exists
# Try multiple possible locations
MOCK_SERVER_DIR=""
if [ -d "../../live-api-viewer/mock-api" ]; then
    MOCK_SERVER_DIR="../../live-api-viewer/mock-api"
elif [ -d "../live-api-viewer/mock-api" ]; then
    MOCK_SERVER_DIR="../live-api-viewer/mock-api"
elif [ -d "../../IMAS_mock/mock-api" ]; then
    # Fallback to IMAS mock if ICAS mock not found
    echo "⚠️  Using IMAS mock server (ICAS mock not found)"
    MOCK_SERVER_DIR="../../IMAS_mock/mock-api"
else
    echo "⚠️  Mock server not found!"
    echo ""
    echo "   Tried locations:"
    echo "   - ../../live-api-viewer/mock-api"
    echo "   - ../live-api-viewer/mock-api"
    echo ""
    echo "   Please ensure the mock server is available at one of these locations"
    echo "   Or update MOCK_SERVER_DIR in this script"
    echo ""
    exit 1
fi

# Check if backend .env.mock-direct exists
if [ ! -f backend/.env.mock-direct ]; then
    echo "⚠️  backend/.env.mock-direct not found"
    echo "   Creating it now..."
    cp backend/.env.example backend/.env.mock-direct
    cat > backend/.env.mock-direct << EOF
# Mock Mode - Direct to Mock Server
ICEYE_CLIENT_ID=mock-client-id
ICEYE_CLIENT_SECRET=mock-client-secret
ICEYE_API_URL=http://localhost:9000
ICEYE_AUTH_URL=http://localhost:9000
FRONTEND_URL=http://localhost:5173
EOF
    echo "✅ Created backend/.env.mock-direct"
fi

# Backup original .env if it exists
if [ -f backend/.env ]; then
    cp backend/.env backend/.env.backup
    echo "📋 Backed up existing backend/.env"
fi

# Use mock .env
cp backend/.env.mock-direct backend/.env
echo "✅ Using mock server configuration"
echo ""

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping servers..."
    
    # Restore original .env if backup exists
    if [ -f backend/.env.backup ]; then
        mv backend/.env.backup backend/.env
        echo "✅ Restored original backend/.env"
    fi
    
    kill $(jobs -p) 2>/dev/null
    exit
}

trap cleanup EXIT INT TERM

# Start mock server
echo "📡 Starting Mock API Server..."
cd "$MOCK_SERVER_DIR"
python3 server.py &
MOCK_PID=$!
cd - > /dev/null

# Wait for mock server to start
echo "   Waiting for mock server to start..."
sleep 3

# Check if mock server is running
if ! kill -0 $MOCK_PID 2>/dev/null; then
    echo "❌ Failed to start mock server"
    exit 1
fi

echo "✅ Mock server running on http://localhost:9000"
echo ""

# Start backend
echo "📦 Starting backend (FastAPI)..."
cd backend

# Check if requirements are installed
if ! python3 -c "import fastapi" 2>/dev/null; then
    echo "   Installing backend dependencies..."
    pip3 install -r requirements.txt
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install backend dependencies"
        exit 1
    fi
    echo "✅ Backend dependencies installed"
fi

# Try to activate venv if it exists, otherwise use system Python
if [ -d "venv" ]; then
    source venv/bin/activate
    python -m uvicorn api.main:app --reload --port 8000 &
elif [ -d ".venv" ]; then
    source .venv/bin/activate
    python -m uvicorn api.main:app --reload --port 8000 &
else
    # Use system Python
    python3 -m uvicorn api.main:app --reload --port 8000 &
fi

BACKEND_PID=$!
cd ..

# Wait a bit for backend to start
sleep 2

# Start frontend
echo "⚛️  Starting frontend (React)..."
cd frontend

# Check if node_modules exists, if not install dependencies
if [ ! -d "node_modules" ]; then
    echo "   Installing frontend dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install frontend dependencies"
        exit 1
    fi
    echo "✅ Frontend dependencies installed"
fi

npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "✅ All servers running:"
echo "   📡 Mock API:  http://localhost:9000"
echo "   📦 Backend:   http://localhost:8000"
echo "   ⚛️  Frontend:  http://localhost:5173"
echo "   📚 API Docs:  http://localhost:8000/docs"
echo ""
echo "💡 Tip: Create tasks using the tasking-demo app to populate the task list!"
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

# Wait for all processes
wait
