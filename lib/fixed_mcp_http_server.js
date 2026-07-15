#!/usr/bin/env node

/**
 * MCP HTTP server for integrating Wiki.js with Cursor
 * Uses the Model Context Protocol to provide tools for working with Wiki.js
 * Fixed version with support for direct tool calls via JSON-RPC
 */

import http from "http";
import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
import { dirname } from "path";
import fetch from "node-fetch";
import fs from "fs";
import { ZodError } from "zod";

// Get the current directory
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Import the Wiki.js tools
import { wikiJsTools, wikiJsToolsWithImpl } from "../dist/tools.js";

// Import the Zod schemas for validation
import {
  safeValidateToolParams,
  safeValidateToolResult,
} from "../dist/schemas.js";

// Server settings
const PORT = process.env.PORT || 3200;
const WIKIJS_BASE_URL = process.env.WIKIJS_BASE_URL || "http://localhost:3000";
const WIKIJS_TOKEN = process.env.WIKIJS_TOKEN || "";
const API_URL = `${WIKIJS_BASE_URL}/graphql`;

// Create the server log file
const logFile = fs.createWriteStream(path.join(__dirname, "fixed_server.log"), {
  flags: "a",
});

// Store for SSE clients
const sseClients = new Set();

// Logging function
function log(message) {
  const timestamp = new Date().toISOString();
  const logMessage = `[${timestamp}] ${message}`;
  console.log(logMessage);
  logFile.write(logMessage + "\n");
}

// Check whether the API is accessible
async function checkApiAccess() {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${WIKIJS_TOKEN}`,
      },
      body: JSON.stringify({
        query: `query { pages { list { id, title } } }`,
      }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data.errors) {
        log(`⚠️ API error: ${JSON.stringify(data.errors)}`);
        return false;
      }
      return true;
    }
    return false;
  } catch (error) {
    log(`⚠️ Error connecting to the Wiki.js API: ${error.message}`);
    return false;
  }
}

// Get the tool definitions for MCP
const tools = wikiJsTools.map((tool) => ({
  function: tool.function,
}));

// Names of the available tools
const toolNames = tools.map((tool) => tool.function.name);

// Convert the tools into an object for quick access by name
const toolsMap = wikiJsToolsWithImpl.reduce((acc, tool) => {
  acc[tool.function.name] = tool.implementation;
  return acc;
}, {});

// Function to send an SSE event to all clients
function sendSSEEvent(eventName, data) {
  const eventString = `event: ${eventName}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    client.write(eventString);
  }
}

// Function to send a JSON response
function sendJSONResponse(res, data) {
  res.writeHead(200, { "Content-Type": "application/json" });
  res.end(JSON.stringify(data));
}

// Function to format tool results for Cursor MCP
function formatMCPResult(toolName, result) {
  // Handle special cases for different tools
  if (Array.isArray(result)) {
    // For tools that return arrays (list_pages, search_pages, etc.)
    return {
      method: toolName,
      content: [
        {
          type: "text",
          text: JSON.stringify(result, null, 2),
        },
      ],
      result: result,
    };
  } else if (toolName === "get_page" || toolName === "get_page_content") {
    // For get_page and get_page_content
    return {
      method: toolName,
      content: [
        {
          type: "text",
          text:
            typeof result === "string"
              ? result
              : JSON.stringify(result, null, 2),
        },
      ],
      result: result,
    };
  } else if (toolName === "list_users") {
    // Special handling for list_users, which was causing errors
    return {
      method: toolName,
      content: [
        {
          type: "text",
          text: Array.isArray(result)
            ? JSON.stringify(result, null, 2)
            : JSON.stringify([], null, 2),
        },
      ],
      // Ensure that result is always an array
      result: Array.isArray(result) ? result : [],
    };
  } else if (toolName === "list_groups") {
    // Special handling for list_groups
    return {
      method: toolName,
      content: [
        {
          type: "text",
          text: Array.isArray(result)
            ? JSON.stringify(result, null, 2)
            : JSON.stringify([], null, 2),
        },
      ],
      // Ensure that result is always an array
      result: Array.isArray(result) ? result : [],
    };
  }

  // General case
  return {
    method: toolName,
    content: [
      {
        type: "text",
        text:
          typeof result === "string" ? result : JSON.stringify(result, null, 2),
      },
    ],
    result: result,
  };
}

// Handle requests to the MCP HTTP server
const server = http.createServer(async (req, res) => {
  // CORS configuration
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type, Authorization");

  // Handle OPTIONS request (CORS preflight)
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Log the request
  log(`📥 ${req.method} ${req.url}`);

  // Parse the URL to extract the path and parameters
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // Handle MCP requests in JSON-RPC format for Cursor
  if (pathname === "/mcp" && req.method === "POST") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk.toString();
    });

    req.on("end", async () => {
      try {
        const request = JSON.parse(body);
        log(`📩 Received JSON-RPC request: ${JSON.stringify(request, null, 2)}`);

        // Handle JSON-RPC 2.0 requests
        if (request.jsonrpc === "2.0") {
          if (request.method === "initialize") {
            // Response to server initialization
            sendJSONResponse(res, {
              jsonrpc: "2.0",
              id: request.id,
              result: {
                protocolVersion:
                  request.params?.protocolVersion || "2023-07-01",
                capabilities: {
                  tools: { enabled: true },
                  prompts: { enabled: false },
                  resources: { enabled: false },
                  logging: { enabled: true },
                  roots: { listChanged: false },
                },
                serverInfo: {
                  name: "wikijs-mcp",
                  version: "1.0.0",
                },
              },
            });
          } else if (
            request.method === "workspace/tools" ||
            request.method === "tools/list"
          ) {
            // Convert the tools into the format expected by Cursor
            const toolsForCursor = wikiJsTools.map((tool) => ({
              name: tool.function.name,
              description: tool.function.description,
              inputSchema: tool.function.parameters,
              outputSchema: { type: "object" },
              metadata: {
                title: tool.function.name
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (c) => c.toUpperCase()),
                description: tool.function.description,
                ui: {
                  icon: "document",
                  ui_type: "default",
                },
              },
            }));

            sendJSONResponse(res, {
              jsonrpc: "2.0",
              id: request.id,
              result: {
                tools: toolsForCursor,
              },
            });
          } else if (
            request.method === "workspace/executeCommand" ||
            request.method === "tools/execute"
          ) {
            // Handle command execution
            const toolName = request.params.command || request.params.name;
            const params =
              request.params.arguments || request.params.params || {};

            log(
              `🔧 Executing tool via executeCommand: ${toolName} with parameters: ${JSON.stringify(
                params
              )}`
            );

            try {
              // Parameter validation
              const validationResult = safeValidateToolParams(toolName, params);
              if (!validationResult.success) {
                log(
                  `❌ Parameter validation error for ${toolName}: ${JSON.stringify(
                    validationResult.error.format()
                  )}`
                );

                sendJSONResponse(res, {
                  jsonrpc: "2.0",
                  id: request.id,
                  error: {
                    code: -32602,
                    message: "Invalid params",
                    data: validationResult.error.format(),
                  },
                });
                return;
              }

              // Call the tool
              const implementation = toolsMap[toolName];
              if (!implementation) {
                throw new Error(
                  `Implementation of tool ${toolName} not found`
                );
              }

              const result = await implementation(validationResult.data);

              // Validate the result
              const resultValidation = safeValidateToolResult(toolName, result);
              if (!resultValidation.success) {
                log(
                  `⚠️ Warning: the result of tool ${toolName} does not match the schema: ${JSON.stringify(
                    resultValidation.error
                  )}`
                );
              }

              sendJSONResponse(res, {
                jsonrpc: "2.0",
                id: request.id,
                result: {
                  content:
                    typeof result === "string"
                      ? [{ type: "text", text: result }]
                      : [
                          {
                            type: "text",
                            text: JSON.stringify(result, null, 2),
                          },
                        ],
                },
              });

              log(`✅ Tool ${toolName} executed successfully`);

              // Send a command execution event
              sendSSEEvent("command_executed", {
                tool: toolName,
                status: "success",
              });
            } catch (error) {
              log(
                `❌ Error executing tool ${toolName}: ${error.message}`
              );

              sendJSONResponse(res, {
                jsonrpc: "2.0",
                id: request.id,
                error: {
                  code: -32603,
                  message: "Internal error",
                  data: error.message,
                },
              });

              // Send an error event
              sendSSEEvent("command_error", {
                tool: toolName,
                error: error.message,
              });
            }
          } else if (request.method === "tools/call") {
            // Handle a tool call via tools/call
            const toolName = request.params.name;
            const params = request.params.arguments || {};

            log(
              `🔧 Executing tool via tools/call: ${toolName} with parameters: ${JSON.stringify(
                params
              )}`
            );

            try {
              // Special handling for the search_users tool (Cursor expects the 'q' parameter)
              if (toolName === "search_users" && params.q && !params.query) {
                log(
                  `ℹ️ Converting parameter q -> query for the search_users tool. q=${params.q}`
                );
                params.query = params.q;
                delete params.q;
                log(
                  `ℹ️ Parameters after conversion: ${JSON.stringify(params)}`
                );
              }

              // Special handling for tools without parameters
              if (toolName === "list_users" || toolName === "list_groups") {
                log(
                  `ℹ️ Tool ${toolName} does not require parameters, skipping validation`
                );

                // Call the tool directly
                const implementation = toolsMap[toolName];
                if (!implementation) {
                  throw new Error(
                    `Implementation of tool ${toolName} not found`
                  );
                }

                const result = await implementation({});

                // Format the result to meet MCP requirements
                const formattedResult = formatMCPResult(toolName, result);

                // Return the result
                sendJSONResponse(res, {
                  jsonrpc: "2.0",
                  id: request.id,
                  result: formattedResult,
                });

                log(
                  `✅ Tool ${toolName} executed successfully via tools/call`
                );
                return;
              }

              // Parameter validation for the remaining tools
              const validationResult = safeValidateToolParams(toolName, params);
              if (!validationResult.success) {
                log(
                  `❌ Parameter validation error for ${toolName}: ${JSON.stringify(
                    validationResult.error.format()
                  )}`
                );

                sendJSONResponse(res, {
                  jsonrpc: "2.0",
                  id: request.id,
                  error: {
                    code: -32602,
                    message: "Invalid params",
                    data: validationResult.error.format(),
                  },
                });
                return;
              }

              // Call the tool
              const implementation = toolsMap[toolName];
              if (!implementation) {
                throw new Error(
                  `Implementation of tool ${toolName} not found`
                );
              }

              const result = await implementation(validationResult.data);

              // Validate the result
              const resultValidation = safeValidateToolResult(toolName, result);
              if (!resultValidation.success) {
                log(
                  `⚠️ Warning: the result of tool ${toolName} does not match the schema: ${JSON.stringify(
                    resultValidation.error
                  )}`
                );
              }

              // Format the result to meet MCP requirements
              const formattedResult = formatMCPResult(toolName, result);

              // Return the result in JSON-RPC format
              sendJSONResponse(res, {
                jsonrpc: "2.0",
                id: request.id,
                result: formattedResult,
              });

              log(
                `✅ Tool ${toolName} executed successfully via tools/call`
              );

              // Send a tool execution event
              sendSSEEvent("tool_executed", {
                tool: toolName,
                status: "success",
              });
            } catch (error) {
              log(
                `❌ Error executing tool ${toolName} via tools/call: ${error.message}`
              );

              sendJSONResponse(res, {
                jsonrpc: "2.0",
                id: request.id,
                error: {
                  code: -32603,
                  message: "Internal error",
                  data: error.message,
                },
              });

              // Send an error event
              sendSSEEvent("tool_error", {
                tool: toolName,
                error: error.message,
              });
            }
          } else if (toolNames.includes(request.method)) {
            // NEW FEATURE: Direct tool call by method name
            const toolName = request.method;
            const params = request.params || {};

            log(
              `🔧 Direct tool call: ${toolName} with parameters: ${JSON.stringify(
                params
              )}`
            );

            try {
              // Special handling for the search_users tool (Cursor expects the 'q' parameter)
              if (toolName === "search_users" && params.q && !params.query) {
                log(
                  `ℹ️ Converting parameter q -> query for the search_users tool. q=${params.q}`
                );
                params.query = params.q;
                delete params.q;
                log(
                  `ℹ️ Parameters after conversion: ${JSON.stringify(params)}`
                );
              }

              // Special handling for tools without parameters
              if (toolName === "list_users" || toolName === "list_groups") {
                log(
                  `ℹ️ Tool ${toolName} does not require parameters, skipping validation`
                );

                // Call the tool directly
                const implementation = toolsMap[toolName];
                if (!implementation) {
                  throw new Error(
                    `Implementation of tool ${toolName} not found`
                  );
                }

                const result = await implementation({});

                // Format the result to meet MCP requirements
                const formattedResult = formatMCPResult(toolName, result);

                // Return the result
                sendJSONResponse(res, {
                  jsonrpc: "2.0",
                  id: request.id,
                  result: formattedResult,
                });

                log(`✅ Tool ${toolName} executed successfully`);

                // Send a tool execution event
                sendSSEEvent("tool_executed", {
                  tool: toolName,
                  status: "success",
                });

                return;
              }

              // Parameter validation for the remaining tools
              const validationResult = safeValidateToolParams(toolName, params);
              if (!validationResult.success) {
                log(
                  `❌ Parameter validation error for ${toolName}: ${JSON.stringify(
                    validationResult.error.format()
                  )}`
                );

                sendJSONResponse(res, {
                  jsonrpc: "2.0",
                  id: request.id,
                  error: {
                    code: -32602,
                    message: "Invalid params",
                    data: validationResult.error.format(),
                  },
                });
                return;
              }

              // Call the tool
              const implementation = toolsMap[toolName];
              if (!implementation) {
                throw new Error(
                  `Implementation of tool ${toolName} not found`
                );
              }

              const result = await implementation(validationResult.data);

              // Validate the result
              const resultValidation = safeValidateToolResult(toolName, result);
              if (!resultValidation.success) {
                log(
                  `⚠️ Warning: the result of tool ${toolName} does not match the schema: ${JSON.stringify(
                    resultValidation.error
                  )}`
                );
              }

              // Format the result to meet MCP requirements for direct calls
              const formattedResult = formatMCPResult(toolName, result);

              // Return the result in the standard JSON-RPC format
              sendJSONResponse(res, {
                jsonrpc: "2.0",
                id: request.id,
                result: formattedResult,
              });

              log(`✅ Tool ${toolName} executed successfully`);

              // Send a tool execution event
              sendSSEEvent("tool_executed", {
                tool: toolName,
                status: "success",
              });
            } catch (error) {
              log(
                `❌ Error executing tool ${toolName}: ${error.message}`
              );

              sendJSONResponse(res, {
                jsonrpc: "2.0",
                id: request.id,
                error: {
                  code: -32603,
                  message: "Internal error",
                  data: error.message,
                },
              });

              // Send an error event
              sendSSEEvent("tool_error", {
                tool: toolName,
                error: error.message,
              });
            }
          } else {
            // Unknown method
            sendJSONResponse(res, {
              jsonrpc: "2.0",
              id: request.id,
              error: {
                code: -32601,
                message: "Method not found",
              },
            });
          }
        } else {
          // Handle non-standard requests
          sendJSONResponse(res, {
            error: {
              code: -32600,
              message: "Invalid Request",
            },
          });
        }
      } catch (error) {
        log(`❌ Error handling JSON-RPC request: ${error.message}`);
        sendJSONResponse(res, {
          jsonrpc: "2.0",
          id: null,
          error: {
            code: -32700,
            message: "Parse error",
            data: error.message,
          },
        });
      }
    });
    return;
  }

  // Handle SSE connections for MCP events
  if (pathname === "/mcp/events") {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });

    // Send the initial message
    res.write("event: connected\ndata: {}\n\n");

    // Add the client to the list
    sseClients.add(res);

    // Handle connection close
    req.on("close", () => {
      sseClients.delete(res);
      log(`📤 SSE client disconnected, active clients: ${sseClients.size}`);
    });

    log(`📥 New SSE connection, active clients: ${sseClients.size}`);
    return;
  }

  // Handle the server health check request
  if (pathname === "/health") {
    const isApiAccessible = await checkApiAccess();
    sendJSONResponse(res, {
      status: isApiAccessible ? "ok" : "error",
      message: isApiAccessible
        ? "MCP Server is running and connected to Wiki.js"
        : "MCP Server is running but Wiki.js API is not accessible",
    });
    return;
  }

  // Handle the request to the root
  if (pathname === "/") {
    sendJSONResponse(res, {
      status: "ok",
      message: "Wiki.js MCP Server is running",
      version: "1.0.0",
      endpoints: {
        "/health": "Server health check",
        "/tools": "List of available tools",
        "/mcp": "MCP JSON-RPC endpoint for Cursor",
        "/mcp/events": "SSE endpoint for MCP events",
        "/{tool_name}": "Direct tool call by name",
      },
    });
    return;
  }

  // Get the list of tools
  if (pathname === "/tools") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(tools));
    return;
  }

  // Extract the tool name from the URL
  const toolName = pathname.substring(1); // Remove the leading "/"

  // Check whether the tool exists
  if (!toolNames.includes(toolName)) {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        error: `Tool "${toolName}" not found`,
        available_tools: toolNames,
      })
    );
    return;
  }

  try {
    // Object for storing the tool parameters
    let params = {};

    // Get the parameters depending on the request method
    if (req.method === "GET") {
      // For GET, parameters are taken from the URL
      for (const [key, value] of url.searchParams.entries()) {
        // Convert string parameters into the appropriate types
        if (value === "true") {
          params[key] = true;
        } else if (value === "false") {
          params[key] = false;
        } else if (!isNaN(Number(value)) && value.trim() !== "") {
          params[key] = Number(value);
        } else {
          params[key] = value;
        }
      }
    } else if (req.method === "POST") {
      // For POST, parameters are taken from the request body
      const bodyChunks = [];
      req.on("data", (chunk) => {
        bodyChunks.push(chunk);
      });

      await new Promise((resolve, reject) => {
        req.on("end", resolve);
        req.on("error", reject);
      });

      const bodyRaw = Buffer.concat(bodyChunks).toString();
      if (bodyRaw) {
        try {
          params = JSON.parse(bodyRaw);
        } catch (e) {
          res.writeHead(400, { "Content-Type": "application/json" });
          res.end(
            JSON.stringify({
              error: "Invalid JSON format in the request body",
            })
          );
          return;
        }
      }
    } else {
      // Unsupported request method
      res.writeHead(405, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: `Method ${req.method} is not supported`,
        })
      );
      return;
    }

    // Validate the parameters using Zod
    const validationResult = safeValidateToolParams(toolName, params);

    if (!validationResult.success) {
      log(
        `❌ Parameter validation error for ${toolName}: ${JSON.stringify(
          validationResult.error.format()
        )}`
      );

      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: "Parameter validation error",
          details: validationResult.error.format(),
        })
      );
      return;
    }

    // Use the validated parameters
    params = validationResult.data;

    // Log the tool call
    log(
      `🔧 Calling tool ${toolName} with parameters: ${JSON.stringify(
        params
      )}`
    );

    // Call the tool
    const implementation = toolsMap[toolName];
    if (!implementation) {
      throw new Error(`Implementation of tool ${toolName} not found`);
    }

    const result = await implementation(params);

    // Validate the result using Zod
    const resultValidation = safeValidateToolResult(toolName, result);

    if (!resultValidation.success) {
      log(
        `⚠️ Warning: the result of tool ${toolName} does not match the schema: ${JSON.stringify(
          resultValidation.error
        )}`
      );
      // Continue execution, but log the error
    }

    // Return the result
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify(result));

    // Log the successful execution
    log(`✅ Tool ${toolName} executed successfully`);

    // Send a tool execution event
    sendSSEEvent("tool_executed", {
      tool: toolName,
      status: "success",
    });
  } catch (error) {
    // Handle Zod errors separately
    if (error instanceof ZodError) {
      log(`❌ Validation error: ${error.message}`);
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          error: "Validation error",
          details: error.format(),
        })
      );
      return;
    }

    // Handle the remaining errors
    log(`❌ Error executing tool ${toolName}: ${error.message}`);
    res.writeHead(500, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify({
        error: `Error executing tool: ${error.message}`,
      })
    );

    // Send an error event
    sendSSEEvent("tool_error", {
      tool: toolName,
      error: error.message,
    });
  }
});

// Start the server
server.listen(PORT, async () => {
  log(`🚀 MCP HTTP server started on port ${PORT}`);
  log(`🔗 Connecting to the Wiki.js API: ${API_URL}`);
  log(`🔌 MCP JSON-RPC endpoint: http://localhost:${PORT}/mcp`);
  log(`📡 MCP SSE events endpoint: http://localhost:${PORT}/mcp/events`);

  const isApiAccessible = await checkApiAccess();
  if (isApiAccessible) {
    log(`✅ Connection to the Wiki.js API established successfully`);
    log(`📋 ${tools.length} tools available: ${toolNames.join(", ")}`);
  } else {
    log(`⚠️ Failed to connect to the Wiki.js API. Check the settings.`);
  }
});
