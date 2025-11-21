#!/bin/bash

# Script to check and start backend and frontend servers

echo "🔍 Checking server status..."
echo ""

# Colors
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check Backend (port 3000)
BACKEND_PID=$(lsof -ti:3000 2>/dev/null)
if [ -z "$BACKEND_PID" ]; then
    echo -e "${RED}❌ Backend server (port 3000) is NOT running${NC}"
    echo -e "${YELLOW}   To start: cd kaleam-backend/api && npm run start:dev${NC}"
else
    echo -e "${GREEN}✅ Backend server (port 3000) is running (PID: $BACKEND_PID)${NC}"
fi

# Check Frontend (port 8080)
FRONTEND_PID=$(lsof -ti:8080 2>/dev/null)
if [ -z "$FRONTEND_PID" ]; then
    echo -e "${RED}❌ Frontend server (port 8080) is NOT running${NC}"
    echo -e "${YELLOW}   To start: npm run dev${NC}"
else
    echo -e "${GREEN}✅ Frontend server (port 8080) is running (PID: $FRONTEND_PID)${NC}"
fi

echo ""
echo "📋 Configuration:"
echo "   Backend URL: http://localhost:3000"
echo "   Frontend URL: http://localhost:8080"
echo "   API Client: ${VITE_API_URL:-http://localhost:3000}"

echo ""
echo "🧪 Testing Backend connection..."
if curl -s http://localhost:3000 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Backend is responding${NC}"
else
    echo -e "${RED}❌ Backend is not responding${NC}"
fi

echo ""
echo "🧪 Testing Frontend connection..."
if curl -s http://localhost:8080 > /dev/null 2>&1; then
    echo -e "${GREEN}✅ Frontend is responding${NC}"
else
    echo -e "${RED}❌ Frontend is not responding${NC}"
fi

