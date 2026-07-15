#!/usr/bin/env node

/**
 * Testing MCP server for Wiki.js via stdio
 */

import { spawn } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { config as dotenvConfig } from "dotenv";

// Load environment variables from .env file
dotenvConfig();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Start MCP server (from parent directory)
const serverPath = path.join(path.dirname(__dirname), "mcp_wikijs_stdin.js");
const serverProcess = spawn("node", [serverPath], {
  stdio: ["pipe", "pipe", "inherit"],
  env: {
    ...process.env,
    WIKIJS_BASE_URL: process.env.WIKIJS_BASE_URL || "http://localhost:3000",
    WIKIJS_TOKEN: process.env.WIKIJS_TOKEN || "your_wikijs_api_token_here",
  },
});

// Process responses from server
serverProcess.stdout.setEncoding("utf8");
let responseBuffer = "";

serverProcess.stdout.on("data", (chunk) => {
  responseBuffer += chunk;
  if (responseBuffer.includes("\n")) {
    const lines = responseBuffer.split("\n");
    responseBuffer = lines.pop(); // Keep incomplete line in buffer

    for (const line of lines) {
      if (line.trim()) {
        try {
          const response = JSON.parse(line);
          console.log("\nReceived response:", JSON.stringify(response, null, 2));
        } catch (error) {
          console.error("Error parsing response:", error.message);
          console.error("Original text:", line);
        }
      }
    }
  }
});

// Function to send request to server
function sendRequest(request) {
  console.log(`\nSending request: ${JSON.stringify(request, null, 2)}`);
  serverProcess.stdin.write(JSON.stringify(request) + "\n");
}

// Wait a bit for server to start
setTimeout(() => {
  // Request list of tools
  console.log("🔍 Testing tools request...");
  sendRequest({
    id: "1",
    type: "query",
    query: "tools",
  });

  // Request list of pages
  setTimeout(() => {
    console.log("🔍 Testing list_pages method...");
    sendRequest({
      id: "2",
      type: "function_call",
      name: "list_pages",
      parameters: {
        limit: 5,
      },
    });
  }, 2000);

  // Search pages
  setTimeout(() => {
    console.log("🔍 Testing search_pages method...");
    sendRequest({
      id: "3",
      type: "function_call",
      name: "search_pages",
      parameters: {
        query: "test",
        limit: 3,
      },
    });
  }, 4000);
}, 2000);

// Handle server shutdown
serverProcess.on("close", (code) => {
  console.log(`MCP server exited with code ${code}`);
  process.exit(0);
});

// Graceful shutdown on interrupt
process.on("SIGINT", () => {
  console.log("Received SIGINT signal, shutting down...");
  serverProcess.kill();
  process.exit(0);
});
