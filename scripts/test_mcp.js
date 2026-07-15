#!/usr/bin/env node

/**
 * Test script to start and verify MCP Wiki.js
 * Starts the HTTP server directly and checks its availability
 */

import { spawn } from "child_process";
import path from "path";
import fetch from "node-fetch";
import { fileURLToPath } from "url";
import { dirname } from "path";

// Get current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load environment variables from .env file
import { config as dotenvConfig } from "dotenv";
dotenvConfig();

// Configuration
const PORT = process.env.PORT || 3200;
const WIKIJS_BASE_URL = process.env.WIKIJS_BASE_URL || "http://localhost:3000";
const WIKIJS_TOKEN = process.env.WIKIJS_TOKEN || "your_wikijs_api_token_here";

let mcp_process = null;

async function checkServerHealth(retries = 5, delayMs = 1000) {
  for (let i = 0; i < retries; i++) {
    try {
      const response = await fetch(`http://localhost:${PORT}/health`);
      if (response.ok) {
        const data = await response.json();
        return { ok: true, status: data.status, message: data.message };
      }
    } catch (error) {
        console.log(
          `Connection attempt ${i + 1}/${retries} failed: ${error.message}`
        );
    }

    // Wait before next attempt
    await new Promise((resolve) => setTimeout(resolve, delayMs));
  }

  return {
    ok: false,
    message: "Failed to connect to MCP server after several attempts",
  };
}

async function getTools() {
  try {
    const response = await fetch(`http://localhost:${PORT}/tools`);
    if (response.ok) {
      return await response.json();
    }
    return [];
  } catch (error) {
    console.error("Error getting tools:", error.message);
    return [];
  }
}

function startMCPServer() {
  console.log("Starting HTTP MCP server for Wiki.js...");

  // Kill previous process instances if they exist
  if (mcp_process) {
    mcp_process.kill();
  }

  // Start HTTP server directly
  const env = {
    ...process.env,
    PORT,
    WIKIJS_BASE_URL,
    WIKIJS_TOKEN,
  };

  mcp_process = spawn("node", ["fixed_mcp_http_server.js"], {
    stdio: "inherit",
    cwd: path.dirname(__dirname), // Change to parent directory
    env,
  });

  mcp_process.on("error", (err) => {
    console.error(`Error starting MCP server: ${err.message}`);
  });

  mcp_process.on("close", (code) => {
    console.log(`MCP server exited with code ${code}`);
    mcp_process = null;
  });

  // Handle process shutdown
  process.on("exit", () => {
    if (mcp_process) {
      console.log("Shutting down MCP server...");
      mcp_process.kill();
    }
  });

  // Handle signals
  process.on("SIGINT", () => {
    console.log("Received SIGINT signal, shutting down...");
    if (mcp_process) mcp_process.kill();
    process.exit(0);
  });

  process.on("SIGTERM", () => {
    console.log("Received SIGTERM signal, shutting down...");
    if (mcp_process) mcp_process.kill();
    process.exit(0);
  });

  return mcp_process;
}

async function runTests() {
  console.log("Starting MCP Wiki.js testing...");

  // Start MCP server
  startMCPServer();

  // Check that server started and is running
  console.log("Checking MCP server availability...");

  // Wait a bit for server to start
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Check API availability
  const healthStatus = await checkServerHealth();

  if (healthStatus.ok) {
    console.log(`✅ MCP server is available: ${healthStatus.message}`);

    // Get list of tools
    const tools = await getTools();

    if (tools.length > 0) {
      console.log(`✅ Received ${tools.length} MCP tools:`);
      tools.forEach((tool) => {
        console.log(`  - ${tool.function.name}: ${tool.function.description}`);
      });
    } else {
      console.error("❌ Failed to get list of tools");
    }
  } else {
    console.error(`❌ Error: ${healthStatus.message}`);
  }
}

// Run tests
runTests();
