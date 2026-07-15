#!/bin/bash

# Script for initial setup of Wiki.js MCP Server project

# Get absolute path to the project directory (one level above scripts)
PROJECT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

# Change to project directory
cd "$PROJECT_DIR"

# Output colors
GREEN='\033[0;32m'
YELLOW='\033[0;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

echo -e "${GREEN}=== Wiki.js MCP Server Project Setup ===${NC}\n"

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}[ERROR] Node.js is not installed. Please install Node.js before continuing.${NC}"
    exit 1
fi

# Check Node.js version
NODE_VERSION=$(node -v | cut -d 'v' -f 2 | cut -d '.' -f 1)
if [ "$NODE_VERSION" -lt 18 ]; then
    echo -e "${YELLOW}[WARNING] It is recommended to use Node.js version 18 or higher. Current version: $(node -v)${NC}"
fi

echo -e "${GREEN}[STEP 1] Installing project dependencies...${NC}"
npm install

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${GREEN}[STEP 2] Creating .env configuration file...${NC}"
    cp example.env .env
    echo -e "${YELLOW}[NOTE] Created .env file. Please edit it with the correct Wiki.js connection settings.${NC}"
else
    echo -e "${GREEN}[STEP 2] .env file already exists. Skipping...${NC}"
fi

echo -e "${GREEN}[STEP 3] Building project...${NC}"
npm run build

echo -e "\n${GREEN}=== Project setup completed! ===${NC}"
echo -e "${YELLOW}To start the main HTTP server:${NC} ./scripts/start_http.sh"
echo -e "${YELLOW}To start the TypeScript version:${NC} ./scripts/start_typescript.sh"
echo -e "${YELLOW}To configure Cursor MCP:${NC} ./scripts/setup_cursor_mcp.sh"
echo -e "\n${YELLOW}Make sure you have properly configured the .env file with Wiki.js connection parameters.${NC}"
