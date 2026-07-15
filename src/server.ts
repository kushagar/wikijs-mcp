import fastify from "fastify";
import { WikiJsApi } from "./api.js";
import { wikiJsTools } from "./tools.js";
import { ServerConfig } from "./types.js";
import { config as dotenvConfig } from "dotenv";

// Load environment variables from .env file
dotenvConfig();

// Load configuration from environment variables
const config: ServerConfig = {
  port: parseInt(process.env.PORT || "8000"),
  wikijs: {
    baseUrl: process.env.WIKIJS_BASE_URL || "http://localhost:3000",
    token: process.env.WIKIJS_TOKEN || "",
  },
};

// Output current configuration for debugging
console.log("MCP server configuration:");
console.log(`PORT: ${config.port}`);
console.log(`WIKIJS_BASE_URL: ${config.wikijs.baseUrl}`);
console.log(`WIKIJS_TOKEN: ${config.wikijs.token.substring(0, 10)}...`);

// Create Fastify instance
const server = fastify({ logger: true });

// Create Wiki.js API instance
const wikiJsApi = new WikiJsApi(config.wikijs.baseUrl, config.wikijs.token);

// Health check route
server.get("/health", async () => {
  try {
    const isConnected = await wikiJsApi.checkConnection();
    return {
      status: isConnected ? "ok" : "error",
      message: isConnected
        ? "Connected to Wiki.js"
        : "Failed to connect to Wiki.js",
    };
  } catch (error) {
    return {
      status: "error",
      message: "Failed to connect to Wiki.js",
      error: String(error),
    };
  }
});

// Route to get the list of available tools
server.get("/tools", async () => {
  return wikiJsTools;
});

// Routes for each tool
// Get page by ID
server.get("/get_page", async (request) => {
  const { id } = request.query as { id: string };
  try {
    return await wikiJsApi.getPageById(parseInt(id));
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Get page content
server.get("/get_page_content", async (request) => {
  const { id } = request.query as { id: string };
  try {
    return { content: await wikiJsApi.getPageContent(parseInt(id)) };
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Get list of pages
server.get("/list_pages", async (request) => {
  const { limit, orderBy } = request.query as {
    limit?: string;
    orderBy?: string;
  };
  try {
    return await wikiJsApi.getPagesList(
      limit ? parseInt(limit) : undefined,
      orderBy || undefined
    );
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Search pages
server.get("/search_pages", async (request) => {
  const { query, limit } = request.query as { query: string; limit?: string };
  try {
    return await wikiJsApi.searchPages(
      query,
      limit ? parseInt(limit) : undefined
    );
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Create page
server.post("/create_page", async (request) => {
  const { title, content, path, description } = request.body as {
    title: string;
    content: string;
    path: string;
    description?: string;
  };
  try {
    return await wikiJsApi.createPage(title, content, path, description);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Update page
server.post("/update_page", async (request) => {
  const { id, content } = request.body as { id: number; content: string };
  try {
    return await wikiJsApi.updatePage(id, content);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Delete page
server.post("/delete_page", async (request) => {
  const { id } = request.body as { id: number };
  try {
    return await wikiJsApi.deletePage(id);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Get list of users
server.get("/list_users", async () => {
  try {
    return await wikiJsApi.getUsersList();
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Search users
server.get("/search_users", async (request) => {
  const { query } = request.query as { query: string };
  try {
    return await wikiJsApi.searchUsers(query);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Get list of groups
server.get("/list_groups", async () => {
  try {
    return await wikiJsApi.getGroupsList();
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Create user
server.post("/create_user", async (request) => {
  const {
    email,
    name,
    passwordRaw,
    providerKey,
    groups,
    mustChangePassword,
    sendWelcomeEmail,
  } = request.body as {
    email: string;
    name: string;
    passwordRaw: string;
    providerKey?: string;
    groups?: number[];
    mustChangePassword?: boolean;
    sendWelcomeEmail?: boolean;
  };
  try {
    return await wikiJsApi.createUser(
      email,
      name,
      passwordRaw,
      providerKey,
      groups,
      mustChangePassword,
      sendWelcomeEmail
    );
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Update user
server.post("/update_user", async (request) => {
  const { id, name } = request.body as { id: number; name: string };
  try {
    return await wikiJsApi.updateUser(id, name);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Get all pages including unpublished
server.get("/list_all_pages", async (request) => {
  const { limit, orderBy, includeUnpublished } = request.query as {
    limit?: string;
    orderBy?: string;
    includeUnpublished?: string;
  };
  try {
    return await wikiJsApi.getAllPagesList(
      limit ? parseInt(limit) : undefined,
      orderBy || undefined,
      includeUnpublished !== "false"
    );
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Search unpublished pages
server.get("/search_unpublished_pages", async (request) => {
  const { query, limit } = request.query as { query: string; limit?: string };
  try {
    return await wikiJsApi.searchUnpublishedPages(
      query,
      limit ? parseInt(limit) : undefined
    );
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Force delete page
server.post("/force_delete_page", async (request) => {
  const { id } = request.body as { id: number };
  try {
    return await wikiJsApi.forceDeletePage(id);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Get page publication status
server.get("/get_page_status", async (request) => {
  const { id } = request.query as { id: string };
  try {
    return await wikiJsApi.getPageStatus(parseInt(id));
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Publish page
server.post("/publish_page", async (request) => {
  const { id } = request.body as { id: number };
  try {
    return await wikiJsApi.publishPage(id);
  } catch (error) {
    server.log.error(error);
    return { error: String(error) };
  }
});

// Start server
const start = async () => {
  try {
    // Check connection to Wiki.js before starting server
    const isConnected = await wikiJsApi.checkConnection();
    if (!isConnected) {
      console.warn(
        "⚠️ Could not connect to Wiki.js API. Server started but functionality will be limited."
      );
      // Do not exit process, continue working
      // process.exit(1);
    }

    await server.listen({ port: config.port, host: "0.0.0.0" });
    console.log(`MCP server for Wiki.js started on port ${config.port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

start();
