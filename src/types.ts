// Types for Wiki.js GraphQL API

// Tool types that MCP will provide
export interface WikiJsToolDefinition {
  type: string;
  function: {
    name: string;
    description: string;
    parameters: {
      type: string;
      properties: Record<string, any>;
      required: string[];
    };
  };
}

// Types for Wiki.js pages
export interface WikiJsPage {
  id: number;
  path: string;
  title: string;
  description?: string;
  content?: string;
  createdAt?: string;
  updatedAt?: string;
  url?: string; // Adding field for page link
}

// Type for Wiki.js users
export interface WikiJsUser {
  id: number;
  name: string;
  email: string;
  providerKey: string;
  isSystem?: boolean;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Type for Wiki.js groups
export interface WikiJsGroup {
  id: number;
  name: string;
  isSystem?: boolean;
}

// Response type for mutations
export interface ResponseResult {
  succeeded: boolean;
  errorCode?: number;
  slug?: string;
  message?: string;
}

// MCP server configuration types
export interface ServerConfig {
  port: number;
  wikijs: {
    baseUrl: string;
    token: string;
  };
}

