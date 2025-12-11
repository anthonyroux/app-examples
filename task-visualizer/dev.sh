#!/bin/bash

# ICEYE Task Visualizer - Development Script
# Starts backend and frontend with hot reload (using real ICAS API)

echo "🚀 Starting ICEYE Task Visualizer..."
echo ""

# Check if backend .env exists
if [ ! -f backend/.env ]; then
    echo "⚠️  Warning: backend/.env not found"
    echo "   Copy backend/.env.example to backend/.env and add your ICEYE credentials"
    echo ""
    echo "   Required environment variables:"
    echo "   - ICEYE_CLIENT_ID"
    echo "   - ICEYE_CLIENT_SECRET"
    echo "   - ICEYE_API_URL"
    echo "   - ICEYE_AUTH_URL"
    echo ""
    exit 1
fi

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "🛑 Stopping servers..."
    kill $(jobs -p) 2>/dev/null
    exit
}

trap cleanup EXIT INT TERM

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
echo "✅ Servers running:"
echo "   📦 Backend:   http://localhost:8000"
echo "   ⚛️  Frontend:  http://localhost:5173"
echo "   📚 API Docs:  http://localhost:8000/docs"
echo ""
echo "💡 Make sure your backend/.env has valid ICEYE credentials!"
echo ""
echo "Press Ctrl+C to stop both servers"
echo ""

# Wait for both processes
wait
