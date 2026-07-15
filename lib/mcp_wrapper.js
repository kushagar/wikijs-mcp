#!/usr/bin/env node

/**
 * Wrapper script to launch the MCP server with configuration from Cursor
 * Automatically reads settings from .cursor/mcp.json
 */

import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { spawn } from "child_process";
import { config as dotenvConfig } from "dotenv";

// Load environment variables from the .env file
dotenvConfig();

// Get the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Load configuration from .cursor/mcp.json
function loadConfig() {
  try {
    // First try the local configuration
    const homeDir = process.env.HOME || process.env.USERPROFILE;
    const localConfigPath = path.join(process.cwd(), ".cursor", "mcp.json");
    const globalConfigPath = path.join(homeDir, ".cursor", "mcp.json");

    let config;

    if (fs.existsSync(localConfigPath)) {
      config = JSON.parse(fs.readFileSync(localConfigPath, "utf8"));
      console.log("Using local MCP configuration");
    } else if (fs.existsSync(globalConfigPath)) {
      config = JSON.parse(fs.readFileSync(globalConfigPath, "utf8"));
      console.log("Using global MCP configuration");
    } else {
      console.warn(
        "MCP configuration not found, using default values"
      );
      return null;
    }

    return config;
  } catch (error) {
    console.error("Error while loading configuration:", error);
    return null;
  }
}

// Load the configuration
const config = loadConfig();

// Start the corresponding MCP server
function startServer() {
  // Get the settings for Wiki.js
  if (config && config.mcpServers && config.mcpServers.wikijs) {
    const wikiJsConfig = config.mcpServers.wikijs;

    // Set environment variables from the configuration
    if (wikiJsConfig.env) {
      process.env = { ...process.env, ...wikiJsConfig.env };
      console.log("Environment variables configured from the configuration");
    }

    // Determine which transport to use
    const transport = wikiJsConfig.transport || "stdio";

    if (transport === "http") {
      // Start the HTTP server (fixed version)
      const serverProc = spawn("node", ["fixed_mcp_http_server.js"], {
        stdio: "inherit",
        cwd: __dirname,
      });

      console.log(`MCP HTTP server started, PID: ${serverProc.pid}`);

      // Handle termination
      serverProc.on("close", (code) => {
        console.log(`MCP HTTP server exited with code ${code}`);
        process.exit(code);
      });
    } else {
      // Start the stdio server
      console.log("Starting MCP server in stdio mode");
      // For stdio mode, simply import and run mcp_wikijs_stdin.js
      import("./mcp_wikijs_stdin.js");
    }
  } else {
    console.error("Could not find configuration for Wiki.js MCP");
    process.exit(1);
  }
}

// Start the server
startServer();
