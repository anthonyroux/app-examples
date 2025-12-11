"""
ICEYE Task Visualizer - Backend API

A simple proxy server that:
1. Handles OAuth2 authentication with ICEYE
2. Forwards requests to ICEYE APIs
3. Returns responses to the frontend

This keeps credentials secure (never exposed to browser) and
provides a clean separation between frontend and ICEYE APIs.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import logging
from api.config import FRONTEND_URL
from api.routes import tasks, contracts

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

# Create FastAPI app
app = FastAPI(
    title="ICEYE Task Visualizer API",
    description="Simple proxy for ICEYE Tasking API v2",
    version="1.0.0"
)

# Enable CORS so frontend can call this API
# Configure FRONTEND_URL in .env for production deployment
# Restricted to only GET and OPTIONS methods (read-only application)
# Restricted to only necessary headers for security
app.add_middleware(
    CORSMiddleware,
    allow_origins=[FRONTEND_URL],
    allow_credentials=True,
    allow_methods=["GET", "OPTIONS"],  # Only GET needed for read-only operations
    allow_headers=["Content-Type", "Accept"],  # Minimal headers required
)

@app.get("/")
def root():
    """Health check endpoint."""
    return {
        "message": "ICEYE Task Visualizer API",
        "status": "running",
        "docs": "/docs"
    }

# Register API routes
app.include_router(contracts.router, prefix="/api/contracts", tags=["Contracts"])
app.include_router(tasks.router, prefix="/api/tasks", tags=["Tasks"])
