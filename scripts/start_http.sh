#!/bin/bash

# Script to start MCP HTTP server for Wiki.js
# Main working version with JSON-RPC and direct tool calls support

# Get absolute path to the project directory (one level above scripts)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Change to project directory
cd "$PROJECT_DIR"

# Kill existing MCP server processes if they are running
echo "Stopping existing MCP servers..."
pkill -f "fixed_mcp_http_server.js" || true
pkill -f "mcp_wikijs_stdin.js" || true
pkill -f "mcp_http_server.js" || true

# Wait for processes to finish
sleep 1

# Load environment variables from .env file
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo "Loaded variables from .env file"
else
    echo ".env file not found. It is recommended to create it based on example.env"
fi

# Set default values if variables are not set
export PORT=${PORT:-3200}
export WIKIJS_BASE_URL=${WIKIJS_BASE_URL:-http://localhost:3000}

# Check for required variables
if [ -z "$WIKIJS_TOKEN" ]; then
    echo "Error: WIKIJS_TOKEN is not set. Create a .env file based on example.env"
    exit 1
fi

# Start the fixed HTTP server
echo "Starting MCP HTTP server for Wiki.js on port $PORT with base URL $WIKIJS_BASE_URL"
node lib/fixed_mcp_http_server.js > fixed_server.log 2>&1 &

# Save PID
echo $! > server.pid
echo "MCP HTTP server started, PID: $(cat server.pid)"

# Check API availability after 2 seconds
sleep 2
if curl -s http://localhost:$PORT/health > /dev/null; then
  echo "API is available, server is running correctly"
  curl -s http://localhost:$PORT/health
else
  echo "Error: API is not available"
  cat fixed_server.log
fi 