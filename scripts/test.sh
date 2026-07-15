#!/bin/bash

# Script for testing Wiki.js MCP servers

# Get absolute path to the project directory (one level above scripts)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Change to project directory
cd "$PROJECT_DIR"

# Load environment variables from .env file
if [ -f .env ]; then
    export $(cat .env | grep -v '^#' | xargs)
    echo "Loaded variables from .env file"
else
    echo ".env file not found. It is recommended to create it based on example.env"
fi

# Set default values
export PORT=${PORT:-3200}
export WIKIJS_BASE_URL=${WIKIJS_BASE_URL:-http://localhost:3000}

echo "=== Starting Wiki.js MCP server tests ==="
echo "Port: $PORT"
echo "Wiki.js URL: $WIKIJS_BASE_URL"
echo

# Run tests
echo "Running main HTTP server test..."
node scripts/test_mcp.js

echo
echo "Running STDIN server test..."
node scripts/test_mcp_stdin.js 