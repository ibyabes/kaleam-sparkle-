#!/bin/bash

# Start Both Servers
cd "$(dirname "$0")"

echo "🚀 Starting Kaleam Wash Application"
echo "=================================="
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "⚠️  .env.local not found. Creating it..."
    echo "VITE_API_URL=http://localhost:3000" > .env.local
    echo "✓ .env.local created"
    echo ""
fi

# Start backend in background
echo "📦 Starting backend server..."
cd kaleam-backend/api
npm run start:dev > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ../..
echo "✓ Backend started (PID: $BACKEND_PID)"
echo "  Logs: kaleam-backend/backend.log"
echo ""

# Wait a bit for backend to start
sleep 5

# Start frontend
echo "🎨 Starting frontend server..."
npm run dev &
FRONTEND_PID=$!
echo "✓ Frontend started (PID: $FRONTEND_PID)"
echo ""

echo "=================================="
echo "✅ Both servers are starting!"
echo ""
echo "📍 Backend:  http://localhost:3000"
echo "📍 Frontend: http://localhost:5173"
echo ""
echo "To stop servers, run:"
echo "  kill $BACKEND_PID $FRONTEND_PID"
echo ""
echo "Or press Ctrl+C to stop this script"
echo ""

# Wait for user interrupt
wait

