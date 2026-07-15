#!/usr/bin/env node

/**
 * MCP client for working with the Wiki.js MCP server
 * Demonstrates using MCP in client mode
 */

import { spawn } from "child_process";
import { v4 as uuidv4 } from "uuid";
import readline from "readline";
import { config as dotenvConfig } from "dotenv";

// Load environment variables from the .env file
dotenvConfig();

// Settings
const SERVER_COMMAND = "node";
const SERVER_ARGS = ["lib/mcp_wikijs_stdin.js"];
const SERVER_ENV = {
  WIKIJS_BASE_URL: process.env.WIKIJS_BASE_URL || "http://localhost:3000",
  WIKIJS_TOKEN: process.env.WIKIJS_TOKEN || "",
};

// Storage for response handlers
const responseHandlers = new Map();
let tools = [];

console.log("Starting the MCP client for Wiki.js...");

// Start the MCP server as a child process
const serverProcess = spawn(SERVER_COMMAND, SERVER_ARGS, {
  env: { ...process.env, ...SERVER_ENV },
});

// Set up error handling
serverProcess.on("error", (err) => {
  console.error(`Error starting the MCP server: ${err.message}`);
  process.exit(1);
});

// Handle the server's error output
serverProcess.stderr.on("data", (data) => {
  console.error(`[MCP Server]: ${data.toString().trim()}`);
});

// Buffer for server responses
let responseBuffer = "";

// Handle server responses
serverProcess.stdout.on("data", (data) => {
  responseBuffer += data.toString();

  // Process complete JSON lines
  if (responseBuffer.includes("\n")) {
    const lines = responseBuffer.split("\n");
    responseBuffer = lines.pop() || ""; // Keep the incomplete line in the buffer

    for (const line of lines) {
      if (line.trim()) {
        try {
          const response = JSON.parse(line);
          processResponse(response);
        } catch (error) {
          console.error(`Error parsing response: ${error.message}`);
        }
      }
    }
  }
});

// Response handling
function processResponse(response) {
  const { id, type, body } = response;

  if (responseHandlers.has(id)) {
    const handler = responseHandlers.get(id);
    responseHandlers.delete(id);
    handler(type, body);
  } else {
    console.log(`Received an unexpected response: ${JSON.stringify(response)}`);
  }
}

// Function for sending requests to the MCP server
function sendRequest(type, params) {
  return new Promise((resolve, reject) => {
    const id = uuidv4();
    const request = { id, type, ...params };

    // Register a handler for the response
    responseHandlers.set(id, (responseType, responseBody) => {
      if (responseType === "error") {
        reject(new Error(responseBody.message));
      } else {
        resolve(responseBody);
      }
    });

    // Send the request
    serverProcess.stdin.write(JSON.stringify(request) + "\n");
  });
}

// Load the available tools
async function loadTools() {
  try {
    const response = await sendRequest("query", { query: "tools" });
    tools = response.tools;
    console.log(`Loaded ${tools.length} tools:`);
    tools.forEach((tool) => {
      console.log(` - ${tool.function.name}: ${tool.function.description}`);
    });
    return tools;
  } catch (error) {
    console.error(`Error loading tools: ${error.message}`);
    throw error;
  }
}

// Function for calling a tool
async function callTool(name, parameters) {
  try {
    console.log(`Calling tool '${name}' with parameters:`, parameters);
    const result = await sendRequest("function_call", { name, parameters });
    return result;
  } catch (error) {
    console.error(`Error calling tool ${name}: ${error.message}`);
    throw error;
  }
}

// Interactive menu to demonstrate the available features
async function showInteractiveMenu() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  function question(query) {
    return new Promise((resolve) => rl.question(query, resolve));
  }

  while (true) {
    console.log("\n--- Wiki.js MCP client menu ---");
    console.log("1. Get the list of pages");
    console.log("2. Search pages");
    console.log("3. Get page content");
    console.log("4. Create a page");
    console.log("5. Update a page");
    console.log("6. Delete a page");
    console.log("7. Get the list of users");
    console.log("8. Exit");

    const choice = await question("Choose an action (1-8): ");

    try {
      if (choice === "1") {
        const limit = await question(
          "Enter a limit (or press Enter for the default value): "
        );
        const orderBy = await question(
          "Enter the sort order (TITLE, CREATED, UPDATED, or Enter for the default value): "
        );

        const params = {};
        if (limit) params.limit = parseInt(limit);
        if (orderBy) params.orderBy = orderBy;

        const result = await callTool("list_pages", params);
        console.log("Result:", JSON.stringify(result, null, 2));
      } else if (choice === "2") {
        const query = await question("Enter a search query: ");
        if (!query) {
          console.log("The search query cannot be empty");
          continue;
        }

        const limit = await question(
          "Enter a limit (or press Enter for the default value): "
        );
        const params = { query };
        if (limit) params.limit = parseInt(limit);

        const result = await callTool("search_pages", params);
        console.log("Result:", JSON.stringify(result, null, 2));
      } else if (choice === "3") {
        const id = await question("Enter the page ID: ");
        if (!id || isNaN(parseInt(id))) {
          console.log("The ID must be a number");
          continue;
        }

        const result = await callTool("get_page_content", { id: parseInt(id) });
        console.log("Page content:", result);
      } else if (choice === "4") {
        const title = await question("Enter the page title: ");
        const path = await question(
          "Enter the page path (for example, folder/page): "
        );
        const description = await question(
          "Enter the page description (optional): "
        );
        console.log(
          "Enter the page content (Markdown, finish by entering an empty line):"
        );

        let content = "";
        let line;
        while ((line = await question("> ")) !== "") {
          content += line + "\n";
        }

        if (!title || !path || !content) {
          console.log("Title, path, and content are required");
          continue;
        }

        const params = { title, path, content };
        if (description) params.description = description;

        const result = await callTool("create_page", params);
        console.log("Result:", JSON.stringify(result, null, 2));
      } else if (choice === "5") {
        const id = await question("Enter the ID of the page to update: ");
        if (!id || isNaN(parseInt(id))) {
          console.log("The ID must be a number");
          continue;
        }

        console.log(
          "Enter the new page content (Markdown, finish by entering an empty line):"
        );
        let content = "";
        let line;
        while ((line = await question("> ")) !== "") {
          content += line + "\n";
        }

        if (!content) {
          console.log("The content cannot be empty");
          continue;
        }

        const result = await callTool("update_page", {
          id: parseInt(id),
          content,
        });
        console.log("Result:", JSON.stringify(result, null, 2));
      } else if (choice === "6") {
        const id = await question("Enter the ID of the page to delete: ");
        if (!id || isNaN(parseInt(id))) {
          console.log("The ID must be a number");
          continue;
        }

        const confirm = await question(
          "Are you sure you want to delete the page? (yes/no): "
        );
        if (confirm.toLowerCase() !== "yes") {
          console.log("Operation canceled");
          continue;
        }

        const result = await callTool("delete_page", { id: parseInt(id) });
        console.log("Result:", JSON.stringify(result, null, 2));
      } else if (choice === "7") {
        const result = await callTool("list_users", {});
        console.log("List of users:", JSON.stringify(result, null, 2));
      } else if (choice === "8") {
        console.log("Shutting down...");
        break;
      } else {
        console.log("Invalid choice. Please choose a number from 1 to 8.");
      }
    } catch (error) {
      console.error(`Error: ${error.message}`);
    }
  }

  rl.close();
}

// Main function
async function main() {
  try {
    await loadTools();
    await showInteractiveMenu();

    // Close the server after finishing
    serverProcess.stdin.end();
    serverProcess.kill();
    process.exit(0);
  } catch (error) {
    console.error(`Critical error: ${error.message}`);
    serverProcess.kill();
    process.exit(1);
  }
}

main();
