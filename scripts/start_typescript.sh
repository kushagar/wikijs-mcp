#!/bin/bash

# Script to start TypeScript version of MCP server for Wiki.js
# Runs the compiled version from the dist/ directory

# Get absolute path to the project directory (one level above scripts)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Change to project directory
cd "$PROJECT_DIR"

# Kill existing server process if it is running
pkill -f "node dist/server.js" || true

# Load environment variables from .env file
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo "Loaded variables from .env file"
else
    echo ".env file not found. It is recommended to create it based on example.env"
fi

# Set default values if variables are not set
export PORT=${PORT:-8000}
export WIKIJS_BASE_URL=${WIKIJS_BASE_URL:-http://localhost:3000}

# Check for required variables
if [ -z "$WIKIJS_TOKEN" ]; then
    echo "Error: WIKIJS_TOKEN is not set. Create a .env file based on example.env"
    exit 1
fi

# Check if TypeScript code is compiled
if [ ! -f "dist/server.js" ]; then
    echo "TypeScript code not compiled. Running build..."
    npm run build
fi

# Start server
echo "Starting TypeScript version of MCP server for Wiki.js on port $PORT with base URL $WIKIJS_BASE_URL"
node dist/server.js > server.log 2>&1 &

# Save PID
echo $! > server.pid
echo "MCP server started, PID: $(cat server.pid)"

# Check API availability after 2 seconds
sleep 2
if curl -s http://localhost:$PORT/health > /dev/null; then
  echo "API is available, server is running correctly"
  curl -s http://localhost:$PORT/health
else
  echo "Error: API is not available"
  cat server.log
fi 