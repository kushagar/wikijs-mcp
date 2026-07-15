#!/bin/bash

# Script to configure the Wiki.js project MCP server in Cursor
# Creates a project configuration for the current project

# Output color definitions
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Get absolute path to the project directory (one level above scripts)
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Load environment variables from .env file
if [ -f "$SCRIPT_DIR/.env" ]; then
    source "$SCRIPT_DIR/.env"
    echo -e "${GREEN}Environment variables loaded from .env file${NC}"
else
    echo -e "${YELLOW}.env file not found. Using default values.${NC}"
    echo -e "${YELLOW}It is recommended to create a .env file based on example.env${NC}"
fi

# Set default values if variables are not set
WIKIJS_BASE_URL="${WIKIJS_BASE_URL:-http://localhost:3000}"
WIKIJS_TOKEN="${WIKIJS_TOKEN:-your_wikijs_api_token_here}"
PORT="${PORT:-3200}"

# Create .cursor directory in the current project
PROJECT_CURSOR_DIR="$SCRIPT_DIR/.cursor"
if [ ! -d "$PROJECT_CURSOR_DIR" ]; then
    echo -e "${YELLOW}Creating directory $PROJECT_CURSOR_DIR${NC}"
    mkdir -p "$PROJECT_CURSOR_DIR"
fi

# Create MCP configuration
MCP_CONFIG_FILE="$PROJECT_CURSOR_DIR/mcp.json"

# Check if configuration file already exists
if [ -f "$MCP_CONFIG_FILE" ]; then
    echo -e "${YELLOW}Existing MCP configuration file found.${NC}"
    echo -e "${YELLOW}Creating backup.${NC}"
    cp "$MCP_CONFIG_FILE" "$MCP_CONFIG_FILE.backup"
    echo -e "${GREEN}Backup created: $MCP_CONFIG_FILE.backup${NC}"
fi

# Create new configuration
echo -e "${GREEN}Creating project MCP configuration for Wiki.js...${NC}"

cat > "$MCP_CONFIG_FILE" << EOF
{
  "mcpServers": {
    "wikijs": {
      "transport": "http",
      "url": "http://localhost:$PORT/mcp",
      "events": "http://localhost:$PORT/mcp/events",
      "cwd": "$SCRIPT_DIR",
      "env": {
        "WIKIJS_BASE_URL": "$WIKIJS_BASE_URL",
        "WIKIJS_TOKEN": "$WIKIJS_TOKEN"
      }
    }
  }
}
EOF

# Also create a copy in the repository as an example (with placeholders)
EXAMPLE_MCP_CONFIG="$SCRIPT_DIR/.cursor/mcp.json"
if [ ! -f "$EXAMPLE_MCP_CONFIG" ] || [ "$MCP_CONFIG_FILE" != "$EXAMPLE_MCP_CONFIG" ]; then
cat > "$EXAMPLE_MCP_CONFIG" << EOF
{
  "mcpServers": {
    "wikijs": {
      "transport": "http",
      "url": "http://localhost:3200/mcp",
      "events": "http://localhost:3200/mcp/events",
      "cwd": ".",
      "env": {
        "WIKIJS_BASE_URL": "http://localhost:3000",
        "WIKIJS_TOKEN": "your_wikijs_api_token_here"
      }
    }
  }
}
EOF
echo -e "${GREEN}Example configuration also saved to .cursor/mcp.json${NC}"
fi

echo -e "${GREEN}Project MCP configuration successfully created: $MCP_CONFIG_FILE${NC}"

if [ "$WIKIJS_TOKEN" = "your_wikijs_api_token_here" ]; then
    echo -e "${YELLOW}IMPORTANT: Configure environment variables in .env file:${NC}"
    echo -e "${YELLOW}       - WIKIJS_BASE_URL (current: $WIKIJS_BASE_URL)${NC}"
    echo -e "${YELLOW}       - WIKIJS_TOKEN (Wiki.js API token)${NC}"
else
    echo -e "${GREEN}Configuration created using variables from .env${NC}"
fi

echo -e "${GREEN}Restart Cursor for changes to take effect.${NC}"
