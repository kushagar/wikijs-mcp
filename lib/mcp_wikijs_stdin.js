#!/usr/bin/env node

/**
 * Wiki.js MCP server for Cursor - improved version
 * MCP protocol implementation over stdio
 */

import fetch from "node-fetch";
import { wikiJsTools } from "../dist/tools.js";
import { fileURLToPath } from "url";
import path from "path";
import fs from "fs";
import { config as dotenvConfig } from "dotenv";

// Load environment variables from the .env file
dotenvConfig();

// Settings
const WIKIJS_BASE_URL = process.env.WIKIJS_BASE_URL || "http://localhost:3000";
const WIKIJS_TOKEN = process.env.WIKIJS_TOKEN || "";
const API_URL = `${WIKIJS_BASE_URL}/graphql`;

console.error("Wiki.js MCP Server (stdin) running");
console.error(`Using Wiki.js API at ${API_URL}`);

// Function to check the connection to Wiki.js
async function checkConnection() {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${WIKIJS_TOKEN}`,
      },
      body: JSON.stringify({
        query: `{ pages { list { id } } }`,
      }),
    });

    const data = await response.json();
    return data && !data.errors;
  } catch (error) {
    console.error(`Error while checking connection to Wiki.js: ${error.message}`);
    return false;
  }
}

// Check the connection on startup
checkConnection().then((isConnected) => {
  if (isConnected) {
    console.error("✅ Connection to Wiki.js established");
  } else {
    console.error("⚠️ Failed to connect to the Wiki.js API");
  }
});

// Handle requests over stdio
process.stdin.setEncoding("utf8");

let inputBuffer = "";

process.stdin.on("data", async (chunk) => {
  inputBuffer += chunk;

  // Check for a complete JSON line
  if (inputBuffer.includes("\n")) {
    const lines = inputBuffer.split("\n");
    inputBuffer = lines.pop() || ""; // Keep the incomplete line in the buffer

    for (const line of lines) {
      if (line.trim()) {
        try {
          await processRequest(line);
        } catch (error) {
          console.error(`Error processing request: ${error}`);
        }
      }
    }
  }
});

async function processRequest(requestStr) {
  try {
    const request = JSON.parse(requestStr);
    console.error(`Received request: ${JSON.stringify(request, null, 2)}`);

    if (request.type === "query") {
      if (request.query === "tools") {
        // Updated format in accordance with the latest version of the MCP protocol
        sendResponse({
          id: request.id,
          type: "response",
          body: {
            model_context_protocol: {
              version: "0.1",
              capabilities: ["tools"],
            },
            tools: wikiJsTools.map((tool) => ({
              type: "function",
              function: {
                ...tool.function,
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
              },
            })),
          },
        });
      } else {
        sendResponse({
          id: request.id,
          type: "error",
          body: { message: `Unknown query: ${request.query}` },
        });
      }
    } else if (request.type === "function_call") {
      // Execute the function call
      const toolName = request.name;
      const params = request.parameters;

      await executeFunction(request.id, toolName, params);
    } else {
      sendResponse({
        id: request.id,
        type: "error",
        body: { message: `Unknown request type: ${request.type}` },
      });
    }
  } catch (error) {
    console.error(`Error processing request: ${error.message}`);
    try {
      const request = JSON.parse(requestStr);
      sendResponse({
        id: request.id,
        type: "error",
        body: { message: `Error processing request: ${error.message}` },
      });
    } catch {
      console.error("Failed to send error response");
    }
  }
}

async function executeFunction(requestId, functionName, parameters) {
  console.error(
    `Executing function ${functionName} with parameters:`,
    parameters
  );

  try {
    let result;
    switch (functionName) {
      case "list_pages":
        result = await listPages(parameters.limit, parameters.orderBy);
        break;
      case "search_pages":
        result = await searchPages(parameters.query, parameters.limit);
        break;
      case "get_page":
        result = await getPage(parameters.id);
        break;
      case "get_page_content":
        result = await getPageContent(parameters.id);
        break;
      case "create_page":
        result = await createPage(
          parameters.title,
          parameters.content,
          parameters.path,
          parameters.description
        );
        break;
      case "update_page":
        result = await updatePage(parameters.id, parameters.content);
        break;
      case "delete_page":
        result = await deletePage(parameters.id);
        break;
      case "list_users":
        result = await listUsers();
        break;
      case "search_users":
        result = await searchUsers(parameters.query);
        break;
      case "list_groups":
        result = await listGroups();
        break;
      default:
        throw new Error(`Unknown function: ${functionName}`);
    }

    sendResponse({ id: requestId, type: "response", body: result });
  } catch (error) {
    console.error(
      `Error executing function ${functionName}: ${error.message}`
    );
    sendResponse({
      id: requestId,
      type: "error",
      body: {
        message: `Error executing function ${functionName}: ${error.message}`,
      },
    });
  }
}

// Send a response over stdout
function sendResponse(response) {
  console.error(`Sending response: ${JSON.stringify(response, null, 2)}`);
  process.stdout.write(JSON.stringify(response) + "\n");
}

// API functions
async function graphqlRequest(query, variables = {}) {
  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${WIKIJS_TOKEN}`,
      },
      body: JSON.stringify({
        query,
        variables,
      }),
    });

    const result = await response.json();

    if (result.errors) {
      throw new Error(result.errors[0].message);
    }

    return result.data;
  } catch (error) {
    console.error(`GraphQL request error: ${error.message}`);
    throw error;
  }
}

async function listPages(limit = 50, orderBy = "TITLE") {
  const query = `
    query ($limit: Int, $orderBy: PageOrderBy) {
      pages {
        list(limit: $limit, orderBy: $orderBy) {
          id
          path
          title
          description
          createdAt
          updatedAt
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { limit, orderBy });
  return result.pages.list;
}

async function searchPages(searchQuery, limit = 10) {
  const query = `
    query ($query: String!, $limit: Int) {
      pages {
        search(query: $query, limit: $limit) {
          id
          path
          title
          description
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { query: searchQuery, limit });
  return result.pages.search;
}

async function getPage(id) {
  const query = `
    query ($id: Int!) {
      pages {
        single(id: $id) {
          id
          path
          title
          description
          createdAt
          updatedAt
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { id });
  return result.pages.single;
}

async function getPageContent(id) {
  const query = `
    query ($id: Int!) {
      pages {
        single(id: $id) {
          content
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { id });
  return { content: result.pages.single.content };
}

async function createPage(title, content, path, description = "") {
  const query = `
    mutation ($input: PageCreateInput!) {
      pages {
        create(content: $input) {
          id
          path
          title
        }
      }
    }
  `;

  const input = {
    title,
    content,
    path,
    description,
    editor: "markdown",
    locale: "en",
    isPublished: true,
  };

  const result = await graphqlRequest(query, { input });
  return result.pages.create;
}

async function updatePage(id, content) {
  const query = `
    mutation ($id: Int!, $content: String!) {
      pages {
        update(id: $id, content: $content) {
          responseResult {
            succeeded
            message
          }
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { id, content });
  return result.pages.update.responseResult;
}

async function deletePage(id) {
  const query = `
    mutation ($id: Int!) {
      pages {
        delete(id: $id) {
          responseResult {
            succeeded
            message
          }
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { id });
  return result.pages.delete.responseResult;
}

async function listUsers() {
  const query = `
    query {
      users {
        list {
          id
          name
          email
          createdAt
          isActive
        }
      }
    }
  `;

  const result = await graphqlRequest(query);
  return result.users.list;
}

async function searchUsers(searchQuery) {
  const query = `
    query ($query: String!) {
      users {
        search(query: $query) {
          id
          name
          email
          isActive
        }
      }
    }
  `;

  const result = await graphqlRequest(query, { query: searchQuery });
  return result.users.search;
}

async function listGroups() {
  const query = `
    query {
      groups {
        list {
          id
          name
          isSystem
        }
      }
    }
  `;

  const result = await graphqlRequest(query);
  return result.groups.list;
}

// Handle signals for graceful shutdown
process.on("SIGINT", () => {
  console.error("Received SIGINT signal, shutting down...");
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.error("Received SIGTERM signal, shutting down...");
  process.exit(0);
});
