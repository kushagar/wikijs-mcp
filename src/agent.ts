import fetch from "node-fetch";

// Agent class for interacting with the Wiki.js MCP server
export class WikiJsAgent {
  private baseUrl: string;
  private tools: any[] = [];
  private systemMessage: string;

  constructor(baseUrl: string, systemMessage: string = "") {
    this.baseUrl = baseUrl;
    this.systemMessage = systemMessage;
  }

  // Initialize agent - load available tools
  async initialize(): Promise<void> {
    try {
      // Get list of available tools from MCP server
      const response = await fetch(`${this.baseUrl}/tools`);
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const data = await response.json();
      this.tools = data as any[];
      console.log(
        `Loaded ${this.tools.length} tools from MCP server.`
      );
    } catch (error) {
      console.error("Error initializing agent:", error);
      throw error;
    }
  }

  // Check server health
  async checkHealth(): Promise<{ status: string; message: string }> {
    try {
      const response = await fetch(`${this.baseUrl}/health`);
      if (!response.ok) {
        throw new Error(`HTTP Error: ${response.status}`);
      }
      const data = await response.json();
      return data as { status: string; message: string };
    } catch (error) {
      console.error("Error checking MCP server health:", error);
      return {
        status: "error",
        message: `Connection error with MCP server: ${error}`,
      };
    }
  }

  // Get available tools
  getTools(): any[] {
    return this.tools;
  }

  // Call MCP server tool
  async callTool(toolName: string, params: any = {}): Promise<any> {
    try {
      // Determine request method based on tool name
      const method =
        toolName.startsWith("create_") ||
        toolName.startsWith("update_") ||
        toolName.startsWith("delete_")
          ? "POST"
          : "GET";

      // For GET requests, convert parameters to query string
      let url = `${this.baseUrl}/${toolName}`;

      if (method === "GET" && Object.keys(params).length > 0) {
        const queryParams = new URLSearchParams();
        for (const [key, value] of Object.entries(params)) {
          queryParams.append(key, String(value));
        }
        url += `?${queryParams.toString()}`;
      }

      // Make request to MCP server
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: method === "POST" ? JSON.stringify(params) : undefined,
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP Error ${response.status}: ${errorText}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error calling tool ${toolName}:`, error);
      throw error;
    }
  }

  // Create LLM request with tool usage
  createLLMRequest(messages: any[] = [], useTools: boolean = true): any {
    return {
      model: "gpt-4",
      messages: [{ role: "system", content: this.systemMessage }, ...messages],
      tools: useTools ? this.tools : [],
      tool_choice: "auto",
    };
  }

  // Example method for processing LLM response and executing tool calls
  async processLLMResponse(llmResponse: any): Promise<any> {
    if (!llmResponse.tool_calls || !llmResponse.tool_calls.length) {
      return llmResponse.content; // No tool calls
    }

    const results = [];
    for (const toolCall of llmResponse.tool_calls) {
      const toolName = toolCall.function.name;
      const params = JSON.parse(toolCall.function.arguments);
      try {
        const result = await this.callTool(toolName, params);
        results.push({
          tool_call_id: toolCall.id,
          role: "tool",
          name: toolName,
          content: JSON.stringify(result),
        });
      } catch (error) {
        results.push({
          tool_call_id: toolCall.id,
          role: "tool",
          name: toolName,
          content: JSON.stringify({ error: String(error) }),
        });
      }
    }
    return results;
  }
}

// Example agent usage
async function example() {
  const agent = new WikiJsAgent(
    "http://localhost:8000",
    "You are a helper for working with Wiki.js. Use available tools to complete user tasks."
  );

  try {
    // Agent initialization
    await agent.initialize();

    // Check server health
    const health = await agent.checkHealth();
    console.log("MCP server status:", health);

    // Example tool call: get pages list
    const pages = await agent.callTool("list_pages", { limit: 5 });
    console.log("Pages list:", pages);

    // Example usage in LLM chat cycle
    const llmRequest = agent.createLLMRequest([
      {
        role: "user",
        content: 'Find all pages related to the term "documentation"',
      },
    ]);
    console.log("LLM request:", JSON.stringify(llmRequest, null, 2));

    // Actual LLM API call with llmRequest should be here
    // Example LLM response with tool call
    const fakeLLMResponse = {
      tool_calls: [
        {
          id: "call_123",
          function: {
            name: "search_pages",
            arguments: JSON.stringify({ query: "documentation" }),
          },
        },
      ],
    };

    // Processing response and executing tool calls
    const toolResults = await agent.processLLMResponse(fakeLLMResponse);
    console.log("Tool call results:", toolResults);
  } catch (error) {
    console.error("Error executing example:", error);
  }
}

// Run example on direct script invocation
if (require.main === module) {
  example();
}
