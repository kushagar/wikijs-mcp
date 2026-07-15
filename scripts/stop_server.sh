#!/bin/bash

# Script to stop MCP servers for Wiki.js
# Stops all running MCP server processes

# Get absolute path to the project directory (one level above scripts)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Change to project directory
cd "$PROJECT_DIR"

echo "🛑 Stopping Wiki.js MCP servers..."

# Stop by PID file if it exists
if [ -f server.pid ]; then
    PID=$(cat server.pid)
    if ps -p $PID > /dev/null 2>&1; then
        echo "Stopping process with PID: $PID"
        kill $PID
        sleep 2
        # Force stop if process is still running
        if ps -p $PID > /dev/null 2>&1; then
            echo "Force stopping process $PID"
            kill -9 $PID
        fi
    else
        echo "Process with PID $PID is already not running"
    fi
    rm -f server.pid
    echo "server.pid file deleted"
fi

# Stop all MCP server processes by name
echo "Stopping all MCP server processes..."
pkill -f "fixed_mcp_http_server.js" && echo "✅ Stopped fixed_mcp_http_server.js" || echo "ℹ️ fixed_mcp_http_server.js is not running"
pkill -f "mcp_wikijs_stdin.js" && echo "✅ Stopped mcp_wikijs_stdin.js" || echo "ℹ️ mcp_wikijs_stdin.js is not running"
pkill -f "mcp_http_server.js" && echo "✅ Stopped mcp_http_server.js" || echo "ℹ️ mcp_http_server.js is not running"

# Wait for processes to finish
sleep 1

# Check if there are still running processes
RUNNING_PROCESSES=$(ps aux | grep -E "(fixed_mcp_http_server|mcp_wikijs_stdin|mcp_http_server)" | grep -v grep | wc -l)

if [ $RUNNING_PROCESSES -eq 0 ]; then
    echo "✅ All MCP servers successfully stopped"
else
    echo "⚠️ Detected still running MCP processes:"
    ps aux | grep -E "(fixed_mcp_http_server|mcp_wikijs_stdin|mcp_http_server)" | grep -v grep
    echo ""
    echo "To force stop, run:"
    echo "pkill -9 -f 'mcp'"
fi

# Delete log files if they exist
if [ -f fixed_server.log ]; then
    rm -f fixed_server.log
    echo "🗑️ Deleted log file fixed_server.log"
fi

echo "🏁 Stop completed"
