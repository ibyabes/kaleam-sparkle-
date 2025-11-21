#!/bin/bash

# Start Backend Server
cd "$(dirname "$0")/kaleam-backend/api"

echo "🚀 Starting NestJS backend server..."
echo "📍 Backend will run on: http://localhost:3000"
echo ""

npm run start:dev

