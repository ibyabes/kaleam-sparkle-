#!/bin/bash

# Start Frontend Server
cd "$(dirname "$0")"

echo "🚀 Starting Vite frontend server..."
echo "📍 Frontend will run on: http://localhost:5173"
echo ""

npm run dev

