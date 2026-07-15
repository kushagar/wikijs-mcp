import {
  WikiJsToolDefinition,
  WikiJsPage,
  WikiJsUser,
  WikiJsGroup,
  ResponseResult,
} from "./types.js";
import { GraphQLClient, gql } from "graphql-request";

// GraphQL API response interfaces
interface PageResponse {
  pages: {
    single: WikiJsPage;
  };
}

interface PageContentResponse {
  pages: {
    single: {
      content: string;
    };
  };
}

interface PagesListResponse {
  pages: {
    list: WikiJsPage[];
  };
}

interface PagesSearchResponse {
  pages: {
    search: {
      results: {
        id: string;
        title: string;
        description: string;
        path: string;
        locale: string;
      }[];
      suggestions: string[];
      totalHits: number;
    };
  };
}

interface PageCreateResponse {
  pages: {
    create: {
      responseResult: ResponseResult;
      page: WikiJsPage;
    };
  };
}

interface PageUpdateResponse {
  pages: {
    update: {
      responseResult: ResponseResult;
      page: WikiJsPage;
    };
  };
}

interface PageForUpdateResponse {
  pages: {
    single: {
      path: string;
      title: string;
      description: string | null;
      isPrivate: boolean | null;
      isPublished: boolean | null;
      editor: string | null;
      locale: string | null;
      tags: { tag: string }[] | null;
      scriptCss: string | null;
      scriptJs: string | null;
    };
  };
}

interface PageDeleteResponse {
  pages: {
    delete: {
      responseResult: ResponseResult;
    };
  };
}

interface UsersListResponse {
  users: {
    list: WikiJsUser[];
  };
}

interface UsersSearchResponse {
  users: {
    search: WikiJsUser[];
  };
}

interface GroupsListResponse {
  groups: {
    list: WikiJsGroup[];
  };
}

interface UserCreateResponse {
  users: {
    create: WikiJsUser;
  };
}

interface UserUpdateResponse {
  users: {
    update: WikiJsUser;
  };
}

// MCP tools list for working with Wiki.js
export const wikiJsTools: WikiJsToolDefinition[] = [
  // Get page by ID
  {
    type: "function",
    function: {
      name: "get_page",
      description: "Gets Wiki.js page information by its ID",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID in Wiki.js",
          },
        },
        required: ["id"],
      },
    },
  },

  // Get page content by ID
  {
    type: "function",
    function: {
      name: "get_page_content",
      description: "Gets Wiki.js page content by its ID",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID in Wiki.js",
          },
        },
        required: ["id"],
      },
    },
  },

  // Get list of pages
  {
    type: "function",
    function: {
      name: "list_pages",
      description: "Gets Wiki.js pages list with sorting option",
      parameters: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description:
              "Maximum number of pages to return (default 50)",
          },
          orderBy: {
            type: "string",
            description: "Field for sorting (TITLE, CREATED, UPDATED)",
          },
        },
        required: [],
      },
    },
  },

  // Search pages
  {
    type: "function",
    function: {
      name: "search_pages",
      description: "Search pages by query in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query",
          },
          limit: {
            type: "number",
            description:
              "Maximum number of results (default 10)",
          },
        },
        required: ["query"],
      },
    },
  },

  // Create page
  {
    type: "function",
    function: {
      name: "create_page",
      description: "Creates a new page in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Page title",
          },
          content: {
            type: "string",
            description: "Page content (in Markdown format)",
          },
          path: {
            type: "string",
            description: "Page path (e.g., 'folder/page')",
          },
          description: {
            type: "string",
            description: "Brief page description",
          },
          tags: {
            type: "array",
            items: {
              type: "string",
            },
            description: "Page tags",
          },
        },
        required: ["title", "content", "path"],
      },
    },
  },

  // Update page
  {
    type: "function",
    function: {
      name: "update_page",
      description: "Updates an existing page in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to update",
          },
          content: {
            type: "string",
            description: "New page content (in Markdown format)",
          },
        },
        required: ["id", "content"],
      },
    },
  },

  // Delete page
  {
    type: "function",
    function: {
      name: "delete_page",
      description: "Deletes a page from Wiki.js",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to delete",
          },
        },
        required: ["id"],
      },
    },
  },

  // Get list of users
  {
    type: "function",
    function: {
      name: "list_users",
      description: "Gets Wiki.js users list",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },

  // Search users
  {
    type: "function",
    function: {
      name: "search_users",
      description: "Search users by query in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query (name or email)",
          },
        },
        required: ["query"],
      },
    },
  },

  // Get list of groups
  {
    type: "function",
    function: {
      name: "list_groups",
      description: "Gets Wiki.js user groups list",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
  },

  // Create user
  {
    type: "function",
    function: {
      name: "create_user",
      description: "Creates a new user in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          email: {
            type: "string",
            description: "User email",
          },
          name: {
            type: "string",
            description: "User name",
          },
          passwordRaw: {
            type: "string",
            description: "User password (plaintext)",
          },
          providerKey: {
            type: "string",
            description:
              "Authentication provider key (default 'local')",
          },
          groups: {
            type: "array",
            items: {
              type: "number",
            },
            description:
              "Array of group IDs to add the user to (default [2])",
          },
          mustChangePassword: {
            type: "boolean",
            description:
              "Require password change on next login (default false)",
          },
          sendWelcomeEmail: {
            type: "boolean",
            description: "Send welcome email (default false)",
          },
        },
        required: ["email", "name", "passwordRaw"],
      },
    },
  },

  // Update user
  {
    type: "function",
    function: {
      name: "update_user",
      description: "Updates Wiki.js user information",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "User ID to update",
          },
          name: {
            type: "string",
            description: "New user name",
          },
        },
        required: ["id", "name"],
      },
    },
  },

  // Get all pages (including unpublished)
  {
    type: "function",
    function: {
      name: "list_all_pages",
      description:  "Gets all Wiki.js pages including unpublished with sorting option",
      parameters: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description:
              "Maximum number of pages to return (default 50)",
          },
          orderBy: {
            type: "string",
            description: "Field for sorting (TITLE, CREATED, UPDATED)",
          },
          includeUnpublished: {
            type: "boolean",
            description: "Include unpublished pages (default true)",
          },
        },
        required: [],
      },
    },
  },

  // Search unpublished pages
  {
    type: "function",
    function: {
      name: "search_unpublished_pages",
      description: "Search unpublished pages by query in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query",
          },
          limit: {
            type: "number",
            description:
              "Maximum number of results (default 10)",
          },
        },
        required: ["query"],
      },
    },
  },

  // Force delete page (including unpublished)
  {
    type: "function",
    function: {
      name: "force_delete_page",
      description:  "Force deletes a page from Wiki.js (including unpublished pages)",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to delete",
          },
        },
        required: ["id"],
      },
    },
  },

  // Get page publication status
  {
    type: "function",
    function: {
      name: "get_page_status",
      description: "Gets publication status and detailed page information",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID in Wiki.js",
          },
        },
        required: ["id"],
      },
    },
  },

  // Publish page
  {
    type: "function",
    function: {
      name: "publish_page",
      description: "Publishes an unpublished page in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to publish",
          },
        },
        required: ["id"],
      },
    },
  },

  // Get blog prompt template
  {
    type: "function",
    function: {
      name: "get_blog_prompt",
      description:
        "Fetches a blog-writing prompt/template from Wiki.js (under blogs/_prompt/versions/<version>). Call this FIRST when drafting a blog post: pass a version to get that template's text, or omit version to list the available versions. After reading the returned prompt, write the post following its guidance combined with the user's request, then call create_blog_draft with the result.",
      parameters: {
        type: "object",
        properties: {
          version: {
            type: "string",
            description:
              'Prompt template version to fetch (e.g. "v1"). Omit to list available versions.',
          },
        },
        required: [],
      },
    },
  },

  // Create an unpublished blog draft
  {
    type: "function",
    function: {
      name: "create_blog_draft",
      description:
        "Creates an UNPUBLISHED blog draft under blogs/drafts/<slug> in Wiki.js. Use after writing a post guided by get_blog_prompt. The page is saved as a draft (not published) for review.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Blog post title" },
          content: {
            type: "string",
            description: "Post content in Markdown",
          },
          slug: {
            type: "string",
            description:
              "URL slug for the draft (optional; derived from the title if omitted). Final path is blogs/drafts/<slug>.",
          },
          description: {
            type: "string",
            description: "Short description/summary (optional)",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: 'Tags (optional; defaults to ["blog", "draft"]).',
          },
        },
        required: ["title", "content"],
      },
    },
  },
];

// Base class for Wiki.js API
class WikiJsAPI {
  private client: GraphQLClient;
  private token: string;
  private baseUrl: string;
  private locale: string;

  constructor(
    baseUrl: string = "http://localhost:3000",
    token: string = "",
    locale: string = "en"
  ) {
    console.log(
      `[WikiJsAPI] Constructor called. baseUrl: ${baseUrl}, token: ${
        token ? "provided" : "missing"
      }, locale: ${locale}`
    );
    this.client = new GraphQLClient(`${baseUrl}/graphql`);
    this.token = token;
    this.baseUrl = baseUrl;
    this.locale = locale;

    if (token) {
      console.log("[WikiJsAPI] Setting Authorization header.");
      this.client.setHeader("Authorization", `Bearer ${token}`);
    }
  }

  // Method to generate page URL
  private generatePageUrl(path: string): string {
    return generatePageUrl(this.baseUrl, this.locale, path);
  }

  // Get page by ID
  async getPage(id: number): Promise<WikiJsPage> {
    console.log(`[WikiJsAPI] getPage called with id: ${id}`);
    const query = gql`
      query GetPage($id: Int!) {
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

    const variables = { id };
    console.log(
      `[WikiJsAPI] getPage: sending GraphQL query with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<PageResponse>(query, variables);
      console.log("[WikiJsAPI] getPage: query successful.");
      const page = data.pages.single;
      // Add URL to page
      return {
        ...page,
        url: this.generatePageUrl(page.path),
      };
    } catch (error) {
      console.error(
        `[WikiJsAPI] getPage: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Get page content by ID
  async getPageContent(id: number): Promise<string> {
    console.log(`[WikiJsAPI] getPageContent called with id: ${id}`);
    const query = gql`
      query GetPageContent($id: Int!) {
        pages {
          single(id: $id) {
            content
          }
        }
      }
    `;

    const variables = { id };
    console.log(
      `[WikiJsAPI] getPageContent: sending GraphQL query with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<PageContentResponse>(
        query,
        variables
      );
      console.log("[WikiJsAPI] getPageContent: query successful.");
      return data.pages.single.content;
    } catch (error) {
    console.error(
      `[WikiJsAPI] getPageContent: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Get page content via HTTP (alternative method)
  async getPageContentViaHTTP(path: string): Promise<string> {
    console.log(`[WikiJsAPI] getPageContentViaHTTP called with path: ${path}`);
    const url = this.generatePageUrl(path);

    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const html = await response.text();

      // Extract text content from HTML
      // Look for content in <template slot="contents"> block
      const contentRegex =
        /<template[^>]*slot="contents"[^>]*>([\s\S]*?)<\/template>/i;
      const match = html.match(contentRegex);

      if (match) {
        // Remove HTML tags and decode entities
        return match[1]
          .replace(/<[^>]*>/g, " ")
          .replace(/&nbsp;/g, " ")
          .replace(/&lt;/g, "<")
          .replace(/&gt;/g, ">")
          .replace(/&amp;/g, "&")
          .replace(/\s+/g, " ")
          .trim();
      }

      // If content not found in template block, try to extract all text
      return html
        .replace(/<script[\s\S]*?<\/script>/gi, "")
        .replace(/<style[\s\S]*?<\/style>/gi, "")
        .replace(/<[^>]*>/g, " ")
        .replace(/&nbsp;/g, " ")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/&amp;/g, "&")
        .replace(/\s+/g, " ")
        .trim();
    } catch (error) {
      console.error(
        `[WikiJsAPI] getPageContentViaHTTP: error during HTTP request: ${error}`
      );
      throw error;
    }
  }

  // Get list of pages
  async listPages(
    limit: number = 50,
    orderBy: string = "TITLE"
  ): Promise<WikiJsPage[]> {
    console.log(
      `[WikiJsAPI] listPages called with limit: ${limit}, orderBy: ${orderBy}`
    );
    const query = gql`
      query ListPages($limit: Int, $orderBy: PageOrderBy) {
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

    const variables = { limit, orderBy };
    console.log(
      `[WikiJsAPI] listPages: sending GraphQL query with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<PagesListResponse>(
        query,
        variables
      );
      console.log("[WikiJsAPI] listPages: query successful.");
      // Add URL to each page
      return data.pages.list.map((page) => ({
        ...page,
        url: this.generatePageUrl(page.path),
      }));
    } catch (error) {
      console.error(
        `[WikiJsAPI] listPages: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Search pages (enhanced: by content and titles)
  async searchPages(query: string, limit: number = 10): Promise<WikiJsPage[]> {
    console.log(
      `[WikiJsAPI] searchPages called with query: ${query}, limit: ${limit}`
    );

    const results: WikiJsPage[] = [];
    const foundIds = new Set<number>();

    // 1. Search via GraphQL API (works by content index)
    try {
      const gqlQuery = gql`
        query SearchPages($query: String!) {
          pages {
            search(query: $query) {
              results {
                id
                title
                description
                path
                locale
              }
              suggestions
              totalHits
            }
          }
        }
      `;

      const variables = { query };
      console.log(
        `[WikiJsAPI] searchPages: sending GraphQL search with variables: ${JSON.stringify(
          variables
        )}`
      );

      const data = await this.client.request<PagesSearchResponse>(
        gqlQuery,
        variables
      );
      console.log(
        `[WikiJsAPI] searchPages: GraphQL search returned ${data.pages.search.results.length} results`
      );

      // Add results from GraphQL search
      data.pages.search.results.forEach((result) => {
        const id = parseInt(result.id, 10);
        if (!foundIds.has(id)) {
          foundIds.add(id);
          results.push({
            id,
            path: result.path,
            title: result.title,
            description: result.description || "",
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            url: this.generatePageUrl(result.path),
          });
        }
      });
    } catch (error) {
      console.warn(
        `[WikiJsAPI] searchPages: GraphQL search failed: ${error}`
      );
    }

    // 2. Search by titles via listPages (extended limit for search)
    try {
      console.log(
        `[WikiJsAPI] searchPages: performing title search via listPages`
      );
      const allPages = await this.listPages(200, "UPDATED");
      const queryLower = query.toLowerCase();

      const titleMatches = allPages.filter((page) => {
        const titleMatch = page.title.toLowerCase().includes(queryLower);
        const pathMatch = page.path.toLowerCase().includes(queryLower);
        const descMatch = page.description?.toLowerCase().includes(queryLower);

        return (titleMatch || pathMatch || descMatch) && !foundIds.has(page.id);
      });

      console.log(
        `[WikiJsAPI] searchPages: found ${titleMatches.length} additional matches by titles/paths`
      );

      titleMatches.forEach((page) => {
        if (!foundIds.has(page.id)) {
          foundIds.add(page.id);
          results.push(page);
        }
      });
    } catch (error) {
      console.warn(
        `[WikiJsAPI] searchPages: title search failed: ${error}`
      );
    }

    // 3. Search by page content via HTTP (alternative method)
    if (results.length < 3 && query.length > 2) {
      try {
        console.log(
          `[WikiJsAPI] searchPages: performing content search via HTTP`
        );
        const searchLimit = Math.min(30, limit * 3); // Limit for HTTP search
        const recentPages = await this.listPages(searchLimit, "UPDATED");

        for (const page of recentPages) {
          if (foundIds.has(page.id)) continue;

          try {
            // Try GraphQL first
            let content = "";
            try {
              content = await this.getPageContent(page.id);
            } catch (graphqlError) {
              // If GraphQL failed, use HTTP
              content = await this.getPageContentViaHTTP(page.path);
            }

            if (content.toLowerCase().includes(query.toLowerCase())) {
              console.log(
                `[WikiJsAPI] searchPages: match found in page content ${page.id}: ${page.title}`
              );
              foundIds.add(page.id);
              results.push(page);

              // Stop search if enough results
              if (results.length >= limit) break;
            }
          } catch (contentError) {
            console.warn(
              `[WikiJsAPI] searchPages: failed to get page content ${page.id}: ${contentError}`
            );
          }
        }
      } catch (error) {
        console.warn(
          `[WikiJsAPI] searchPages: content search failed: ${error}`
        );
      }
    }

    // 4. Additional search on known pages (if main methods failed)
    if (results.length === 0 && query.length > 2) {
      console.log(
        `[WikiJsAPI] searchPages: trying search on known pages with IDs 103-110`
      );
      const knownPageIds = [103, 104, 105, 106, 107, 108, 109, 110];

      for (const pageId of knownPageIds) {
        if (foundIds.has(pageId)) continue;

        try {
          // Get page metadata
          const page = await this.getPage(pageId);

          // Get content via HTTP
          const content = await this.getPageContentViaHTTP(page.path);

          if (content.toLowerCase().includes(query.toLowerCase())) {
            console.log(
              `[WikiJsAPI] searchPages: match found in known page ${page.id}: ${page.title}`
            );
            foundIds.add(page.id);
            results.push(page);

            if (results.length >= limit) break;
          }
        } catch (error) {
          console.warn(
            `[WikiJsAPI] searchPages: error checking known page ${pageId}: ${error}`
          );
        }
      }
    }

    console.log(
      `[WikiJsAPI] searchPages: total result: ${results.length} pages found`
    );

    // Limit result to requested limit
    return limit > 0 ? results.slice(0, limit) : results;
  }

  // Create page
  async createPage(
    title: string,
    content: string,
    path: string,
    description: string = "",
    tags: string[] = ["mcp", "test"],
    isPublished: boolean = true
  ): Promise<WikiJsPage> {
    console.log(
      `[WikiJsAPI] createPage called with title: ${title}, path: ${path}, description: ${description}, tags: ${tags.join(
        ", "
      )}, isPublished: ${isPublished}`
    );
    const mutation = gql`
      mutation CreatePage(
        $content: String!
        $description: String!
        $editor: String!
        $isPublished: Boolean!
        $isPrivate: Boolean!
        $locale: String!
        $path: String!
        $publishEndDate: Date
        $publishStartDate: Date
        $scriptCss: String
        $scriptJs: String
        $tags: [String]!
        $title: String!
      ) {
        pages {
          create(
            content: $content
            description: $description
            editor: $editor
            isPublished: $isPublished
            isPrivate: $isPrivate
            locale: $locale
            path: $path
            publishEndDate: $publishEndDate
            publishStartDate: $publishStartDate
            scriptCss: $scriptCss
            scriptJs: $scriptJs
            tags: $tags
            title: $title
          ) {
            responseResult {
              succeeded
              slug
              message
            }
            page {
              id
              path
              title
              description
              createdAt
              updatedAt
            }
          }
        }
      }
    `;

    const variables = {
      content,
      description: description || "",
      editor: "markdown",
      isPublished,
      isPrivate: false,
      locale: this.locale,
      path,
      tags: tags,
      title,
    };

    console.log(
      `[WikiJsAPI] createPage: sending GraphQL mutation with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<PageCreateResponse>(
        mutation,
        variables
      );
      console.log("[WikiJsAPI] createPage: mutation successful.");
      if (!data.pages.create.responseResult.succeeded) {
        throw new Error(
          `Page creation error: ${
            data.pages.create.responseResult.message || "Unknown error"
          }`
        );
      }
      const page = data.pages.create.page;
      // Add URL to created page
      return {
        ...page,
        url: this.generatePageUrl(page.path),
      };
    } catch (error) {
      console.error(
        `[WikiJsAPI] createPage: error during GraphQL mutation: ${error}`,
        error
      );
      throw error;
    }
  }

  // Update page
  async updatePage(id: number, content: string): Promise<WikiJsPage> {
    console.log(`[WikiJsAPI] updatePage called with id: ${id}`);

    // Wiki.js's pages.update resolver maps over several arguments (notably
    // `tags`) and throws server-side if they are undefined. Fetch the page's
    // current metadata so we can resubmit it unchanged and only replace the
    // content — mirroring how the Wiki.js editor itself saves a page.
    const currentQuery = gql`
      query GetPageForUpdate($id: Int!) {
        pages {
          single(id: $id) {
            path
            title
            description
            isPrivate
            isPublished
            editor
            locale
            tags {
              tag
            }
            scriptCss
            scriptJs
          }
        }
      }
    `;
    const current = (
      await this.client.request<PageForUpdateResponse>(currentQuery, { id })
    ).pages.single;

    const mutation = gql`
      mutation UpdatePage(
        $id: Int!
        $content: String!
        $description: String!
        $editor: String!
        $isPublished: Boolean!
        $isPrivate: Boolean!
        $locale: String!
        $path: String!
        $tags: [String]!
        $title: String!
        $scriptCss: String
        $scriptJs: String
      ) {
        pages {
          update(
            id: $id
            content: $content
            description: $description
            editor: $editor
            isPublished: $isPublished
            isPrivate: $isPrivate
            locale: $locale
            path: $path
            tags: $tags
            title: $title
            scriptCss: $scriptCss
            scriptJs: $scriptJs
          ) {
            responseResult {
              succeeded
              slug
              message
            }
            page {
              id
              path
              title
              description
              updatedAt
            }
          }
        }
      }
    `;

    const variables = {
      id,
      content,
      description: current.description || "",
      editor: current.editor || "markdown",
      isPublished: current.isPublished ?? true,
      isPrivate: current.isPrivate ?? false,
      locale: current.locale || this.locale,
      path: current.path,
      tags: (current.tags || []).map((t) => t.tag),
      title: current.title,
      scriptCss: current.scriptCss ?? "",
      scriptJs: current.scriptJs ?? "",
    };
    console.log(
      `[WikiJsAPI] updatePage: sending GraphQL mutation with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<PageUpdateResponse>(
        mutation,
        variables
      );
      console.log("[WikiJsAPI] updatePage: mutation successful.");

      // Surface a rejected mutation instead of reporting false success.
      const result = data.pages.update?.responseResult;
      if (result && !result.succeeded) {
        throw new Error(
          `Page update failed: ${result.message || "Unknown error"}`
        );
      }

      // Mutation succeeded but page object was not returned in the response.
      if (!data.pages.update || !data.pages.update.page) {
        console.log(
          "[WikiJsAPI] updatePage: page not returned, fetching current page"
        );
        return await this.getPage(id);
      }

      const page = data.pages.update.page;
      // Add URL to updated page
      return {
        ...page,
        url: this.generatePageUrl(page.path),
      };
    } catch (error) {
      console.error(
        `[WikiJsAPI] updatePage: error during GraphQL mutation: ${error}`,
        error
      );
      throw error;
    }
  }

  // Delete page
  async deletePage(
    id: number
  ): Promise<{ success: boolean; message: string | undefined }> {
    console.log(`[WikiJsAPI] deletePage called with id: ${id}`);
    const mutation = gql`
      mutation DeletePage($id: Int!) {
        pages {
          delete(id: $id) {
            responseResult {
              succeeded
              slug
              message
            }
          }
        }
      }
    `;

    const variables = { id };
    console.log(
      `[WikiJsAPI] deletePage: sending GraphQL mutation with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<PageDeleteResponse>(
        mutation,
        variables
      );
      console.log("[WikiJsAPI] deletePage: mutation successful.");
      return {
        success: data.pages.delete.responseResult.succeeded,
        message: data.pages.delete.responseResult.message,
      };
    } catch (error) {
      console.error(
        `[WikiJsAPI] deletePage: error during GraphQL mutation: ${error}`,
        error
      );
      throw error;
    }
  }

  // Get list of users
  async listUsers(): Promise<WikiJsUser[]> {
    console.log("[WikiJsAPI] listUsers called.");
    const query = gql`
      query ListUsers {
        users {
          list {
            id
            name
            email
            isActive
            createdAt
            updatedAt
          }
        }
      }
    `;
    console.log("[WikiJsAPI] listUsers: sending GraphQL query.");
    try {
      const data = await this.client.request<UsersListResponse>(query);
      console.log("[WikiJsAPI] listUsers: query successful.");
      return data.users.list;
    } catch (error) {
      console.error(
        `[WikiJsAPI] listUsers: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Search users
  async searchUsers(query: string): Promise<WikiJsUser[]> {
    console.log(`[WikiJsAPI] searchUsers called with query: ${query}`);
    const gqlQuery = gql`
      query SearchUsers($query: String!) {
        users {
          search(query: $query) {
            id
            name
            email
            isActive
            createdAt
            updatedAt
          }
        }
      }
    `;

    const variables = { query };
    console.log(
      `[WikiJsAPI] searchUsers: sending GraphQL query with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<UsersSearchResponse>(
        gqlQuery,
        variables
      );
      console.log("[WikiJsAPI] searchUsers: query successful.");
      return data.users.search;
    } catch (error) {
      console.error(
        `[WikiJsAPI] searchUsers: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Get list of groups
  async listGroups(): Promise<WikiJsGroup[]> {
    console.log("[WikiJsAPI] listGroups called.");
    const query = gql`
      query ListGroups {
        groups {
          list {
            id
            name
            isSystem
            createdAt
            updatedAt
          }
        }
      }
    `;
    console.log("[WikiJsAPI] listGroups: sending GraphQL query.");
    try {
      const data = await this.client.request<GroupsListResponse>(query);
      console.log("[WikiJsAPI] listGroups: query successful.");
      return data.groups.list;
    } catch (error) {
      console.error(
        `[WikiJsAPI] listGroups: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Create user
  async createUser(
    email: string,
    name: string,
    passwordRaw: string,
    providerKey: string = "local",
    groups: number[] = [2],
    mustChangePassword: boolean = false,
    sendWelcomeEmail: boolean = false
  ): Promise<WikiJsUser> {
    console.log(
      `[WikiJsAPI] createUser called with email: ${email}, name: ${name}`
    );
    const mutation = gql`
      mutation CreateUser(
        $email: String!
        $name: String!
        $passwordRaw: String!
        $providerKey: String!
        $groups: [Int]!
        $mustChangePassword: Boolean!
        $sendWelcomeEmail: Boolean!
      ) {
        users {
          create(
            email: $email
            name: $name
            passwordRaw: $passwordRaw
            providerKey: $providerKey
            groups: $groups
            mustChangePassword: $mustChangePassword
            sendWelcomeEmail: $sendWelcomeEmail
          ) {
            id
            name
            email
            providerKey
            isActive
            createdAt
            updatedAt
          }
        }
      }
    `;

    const variables = {
      email,
      name,
      passwordRaw,
      providerKey,
      groups,
      mustChangePassword,
      sendWelcomeEmail,
    };

    console.log(
      `[WikiJsAPI] createUser: sending GraphQL mutation with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<UserCreateResponse>(
        mutation,
        variables
      );
      console.log("[WikiJsAPI] createUser: mutation successful.");
      return data.users.create;
    } catch (error) {
      console.error(
        `[WikiJsAPI] createUser: error during GraphQL mutation: ${error}`,
        error
      );
      throw error;
    }
  }

  // Update user
  async updateUser(id: number, name: string): Promise<WikiJsUser> {
    console.log(`[WikiJsAPI] updateUser called with id: ${id}, name: ${name}`);
    const mutation = gql`
      mutation UpdateUser($id: Int!, $name: String!) {
        users {
          update(id: $id, name: $name) {
            id
            name
            email
            isActive
            updatedAt
          }
        }
      }
    `;

    const variables = { id, name };
    console.log(
      `[WikiJsAPI] updateUser: sending GraphQL mutation with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      const data = await this.client.request<UserUpdateResponse>(
        mutation,
        variables
      );
      console.log("[WikiJsAPI] updateUser: mutation successful.");
      return data.users.update;
    } catch (error) {
      console.error(
        `[WikiJsAPI] updateUser: error during GraphQL mutation: ${error}`,
        error
      );
      throw error;
    }
  }

  // Get all pages including unpublished
  async listAllPages(
    limit: number = 50,
    orderBy: string = "TITLE",
    includeUnpublished: boolean = true
  ): Promise<(WikiJsPage & { isPublished: boolean })[]> {
    console.log(
      `[WikiJsAPI] listAllPages called with limit: ${limit}, orderBy: ${orderBy}, includeUnpublished: ${includeUnpublished}`
    );
    const query = gql`
      query ListAllPages($limit: Int, $orderBy: PageOrderBy) {
        pages {
          list(limit: $limit, orderBy: $orderBy) {
            id
            path
            title
            description
            createdAt
            updatedAt
            isPublished
          }
        }
      }
    `;

    const variables = { limit, orderBy };
    console.log(
      `[WikiJsAPI] listAllPages: sending GraphQL query with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      interface AllPagesListResponse {
        pages: {
          list: (WikiJsPage & { isPublished: boolean })[];
        };
      }

      const data = await this.client.request<AllPagesListResponse>(
        query,
        variables
      );
      console.log("[WikiJsAPI] listAllPages: query successful.");

      let pages = data.pages.list;

      // Filter by publication status if needed
      if (!includeUnpublished) {
        pages = pages.filter((page) => page.isPublished);
      }

      // Add URL to each page
      return pages.map((page) => ({
        ...page,
        url: this.generatePageUrl(page.path),
      }));
    } catch (error) {
      console.error(
        `[WikiJsAPI] listAllPages: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Search unpublished pages
  async searchUnpublishedPages(
    query: string,
    limit: number = 10
  ): Promise<(WikiJsPage & { isPublished: boolean })[]> {
    console.log(
      `[WikiJsAPI] searchUnpublishedPages called with query: ${query}, limit: ${limit}`
    );

    try {
      // Get all pages including unpublished
      const allPages = await this.listAllPages(200, "UPDATED", true);

      // Filter only unpublished pages
      const unpublishedPages = allPages.filter((page) => !page.isPublished);

      // Search by query in title, path, or description
      const queryLower = query.toLowerCase();
      const matches = unpublishedPages.filter((page) => {
        const titleMatch = page.title.toLowerCase().includes(queryLower);
        const pathMatch = page.path.toLowerCase().includes(queryLower);
        const descMatch = page.description?.toLowerCase().includes(queryLower);

        return titleMatch || pathMatch || descMatch;
      });

      console.log(
        `[WikiJsAPI] searchUnpublishedPages: found ${matches.length} unpublished pages`
      );

      return matches.slice(0, limit);
    } catch (error) {
      console.error(
        `[WikiJsAPI] searchUnpublishedPages: error during search: ${error}`,
        error
      );
      throw error;
    }
  }

  // Force delete page (including unpublished)
  async forceDeletePage(
    id: number
  ): Promise<{ success: boolean; message: string | undefined }> {
    console.log(`[WikiJsAPI] forceDeletePage called with id: ${id}`);

    // First try standard deletion
    try {
      return await this.deletePage(id);
    } catch (error) {
      console.warn(
        `[WikiJsAPI] forceDeletePage: standard deletion failed, trying alternative methods: ${error}`
      );
    }

    // If standard deletion didn't work, try alternative methods
    const mutations = [
      // Try deletion with additional parameters
      gql`
        mutation ForceDeletePage($id: Int!) {
          pages {
            delete(id: $id, purge: true) {
              responseResult {
                succeeded
                errorCode
                message
              }
            }
          }
        }
      `,
      // Try render mutation for deletion
      gql`
        mutation DeletePageRender($id: Int!) {
          pages {
            render(id: $id, mode: DELETE) {
              responseResult {
                succeeded
                errorCode
                message
              }
            }
          }
        }
      `,
      // Alternative deletion mutation
      gql`
        mutation AlternativeDelete($id: Int!) {
          pages {
            deletePage(id: $id) {
              responseResult {
                succeeded
                errorCode
                message
              }
            }
          }
        }
      `,
    ];

    for (const [index, mutation] of mutations.entries()) {
      try {
        console.log(
          `[WikiJsAPI] forceDeletePage: attempt ${
            index + 1
          } to delete page ${id}`
        );

        const variables = { id };
        const data = await this.client.request<PageDeleteResponse>(
          mutation,
          variables
        );

        if (data.pages.delete?.responseResult?.succeeded) {
          console.log(
            `[WikiJsAPI] forceDeletePage: page ${id} successfully deleted on attempt ${
              index + 1
            }`
          );
          return {
            success: true,
            message: data.pages.delete.responseResult.message,
          };
        }
      } catch (error) {
        console.warn(
          `[WikiJsAPI] forceDeletePage: attempt ${
            index + 1
          } failed: ${error}`
        );
      }
    }

    // If all attempts failed, return error
    const errorMessage = `Could not delete page ${id} by any available method`;
    console.error(`[WikiJsAPI] forceDeletePage: ${errorMessage}`);
    return {
      success: false,
      message: errorMessage,
    };
  }

  // Get page publication status
  async getPageStatus(
    id: number
  ): Promise<WikiJsPage & { isPublished: boolean }> {
    console.log(`[WikiJsAPI] getPageStatus called with id: ${id}`);
    const query = gql`
      query GetPageStatus($id: Int!) {
        pages {
          single(id: $id) {
            id
            path
            title
            description
            createdAt
            updatedAt
            isPublished
          }
        }
      }
    `;

    const variables = { id };
    console.log(
      `[WikiJsAPI] getPageStatus: sending GraphQL query with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      interface PageStatusResponse {
        pages: {
          single: WikiJsPage & { isPublished: boolean };
        };
      }

      const data = await this.client.request<PageStatusResponse>(
        query,
        variables
      );
      console.log("[WikiJsAPI] getPageStatus: query successful.");
      const page = data.pages.single;
      // Add URL to page
      return {
        ...page,
        url: this.generatePageUrl(page.path),
      };
    } catch (error) {
      console.error(
        `[WikiJsAPI] getPageStatus: error during GraphQL query: ${error}`,
        error
      );
      throw error;
    }
  }

  // Publish page
  async publishPage(
    id: number
  ): Promise<{ success: boolean; message: string | undefined }> {
    console.log(`[WikiJsAPI] publishPage called with id: ${id}`);
    const mutation = gql`
      mutation PublishPage($id: Int!) {
        pages {
          render(id: $id) {
            responseResult {
              succeeded
              errorCode
              message
            }
          }
        }
      }
    `;

    const variables = { id };
    console.log(
      `[WikiJsAPI] publishPage: sending GraphQL mutation with variables: ${JSON.stringify(
        variables
      )}`
    );
    try {
      interface PublishPageResponse {
        pages: {
          render: {
            responseResult: ResponseResult;
          };
        };
      }

      const data = await this.client.request<PublishPageResponse>(
        mutation,
        variables
      );
      console.log("[WikiJsAPI] publishPage: mutation successful.");

      const result = data.pages.render.responseResult;
      return {
        success: result.succeeded,
        message: result.message,
      };
    } catch (error) {
      console.error(
        `[WikiJsAPI] publishPage: error during GraphQL mutation: ${error}`,
        error
      );
      return {
        success: false,
        message: `Error publishing page: ${error}`,
      };
    }
  }

  // Fetch a blog prompt template by version from blogs/_prompt/versions/<version>.
  // With no version, returns the list of available versions so the caller can pick.
  async getBlogPrompt(version?: string): Promise<{
    version: string | null;
    path: string | null;
    prompt: string | null;
    availableVersions: string[];
    instruction: string;
  }> {
    console.log(
      `[WikiJsAPI] getBlogPrompt called with version: ${version ?? "(none)"}`
    );
    const base = BLOG_PROMPT_VERSIONS_PATH;
    const prefix = `${base}/`;
    const pages = await this.listPages(1000, "TITLE");
    const versionPages = pages.filter((p) => p.path.startsWith(prefix));
    const availableVersions = versionPages.map((p) =>
      p.path.slice(prefix.length)
    );

    if (!version) {
      return {
        version: null,
        path: null,
        prompt: null,
        availableVersions,
        instruction:
          availableVersions.length > 0
            ? `No version specified. Available versions: ${availableVersions.join(
                ", "
              )}. Call get_blog_prompt again with one of these versions.`
            : `No blog prompt versions found under "${base}". Create one before drafting.`,
      };
    }

    const targetPath = `${base}/${version}`;
    const match = versionPages.find((p) => p.path === targetPath);
    if (!match) {
      throw new Error(
        `Blog prompt version "${version}" not found at "${targetPath}". Available versions: ${
          availableVersions.length ? availableVersions.join(", ") : "(none)"
        }`
      );
    }

    const prompt = await this.getPageContent(match.id);
    return {
      version,
      path: targetPath,
      prompt,
      availableVersions,
      instruction:
        "Write the blog post following the guidelines in `prompt`, combined with the user's request, then call create_blog_draft with the finished title and content.",
    };
  }

  // Create an unpublished blog draft under blogs/drafts/<slug>.
  async createBlogDraft(
    title: string,
    content: string,
    slug?: string,
    description: string = "",
    tags: string[] = ["blog", "draft"]
  ): Promise<WikiJsPage> {
    const finalSlug = slug && slug.trim() ? slugify(slug) : slugify(title);
    const path = `${BLOG_DRAFTS_PATH}/${finalSlug}`;
    console.log(
      `[WikiJsAPI] createBlogDraft called with title: ${title}, path: ${path}`
    );
    return await this.createPage(
      title,
      content,
      path,
      description,
      tags,
      false
    );
  }
}

// Create API client for use within module
const WIKIJS_BASE_URL = process.env.WIKIJS_BASE_URL || "http://localhost:3000";
const WIKIJS_TOKEN = process.env.WIKIJS_TOKEN || "";
const WIKIJS_LOCALE = process.env.WIKIJS_LOCALE || "en";

// Blog conventions (configurable via env)
// Prompt templates live under <base>/<version>; drafts are created under <drafts>/<slug>.
const BLOG_PROMPT_VERSIONS_PATH =
  process.env.WIKIJS_BLOG_PROMPT_PATH || "blogs/_prompt/versions";
const BLOG_DRAFTS_PATH =
  process.env.WIKIJS_BLOG_DRAFTS_PATH || "blogs/drafts";

// Function to generate page URL
function generatePageUrl(
  baseUrl: string,
  locale: string,
  path: string
): string {
  // Remove trailing slash from base URL if present
  const cleanBaseUrl = baseUrl.endsWith("/") ? baseUrl.slice(0, -1) : baseUrl;
  // Remove leading slash from path if present
  const cleanPath = path.startsWith("/") ? path.slice(1) : path;
  return `${cleanBaseUrl}/${locale}/${cleanPath}`;
}

// Convert a string into a URL-friendly slug (lowercase, hyphen-separated)
function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "untitled"
  );
}

const api = new WikiJsAPI(WIKIJS_BASE_URL, WIKIJS_TOKEN, WIKIJS_LOCALE);

// Tool implementations
const implementations = {
  get_page: async (params: any) => {
    console.log(
      `[Implementations] get_page called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.getPage(params.id);
  },
  get_page_content: async (params: any) => {
    console.log(
      `[Implementations] get_page_content called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.getPageContent(params.id);
  },
  list_pages: async (params: any) => {
    console.log(
      `[Implementations] list_pages called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.listPages(params.limit, params.orderBy);
  },
  search_pages: async (params: any) => {
    console.log(
      `[Implementations] search_pages called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.searchPages(params.query, params.limit);
  },
  create_page: async (params: any) => {
    console.log(
      `[Implementations] create_page called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.createPage(
      params.title,
      params.content,
      params.path,
      params.description,
      params.tags || ["mcp", "test"]
    );
  },

  get_blog_prompt: async (params: any) => {
    console.log(
      `[Implementations] get_blog_prompt called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.getBlogPrompt(params.version);
  },

  create_blog_draft: async (params: any) => {
    console.log(
      `[Implementations] create_blog_draft called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.createBlogDraft(
      params.title,
      params.content,
      params.slug,
      params.description,
      params.tags
    );
  },
  update_page: async (params: any) => {
    console.log(
      `[Implementations] update_page called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.updatePage(params.id, params.content);
  },
  delete_page: async (params: any) => {
    console.log(
      `[Implementations] delete_page called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.deletePage(params.id);
  },
  list_users: async (params: any) => {
    console.log(
      `[Implementations] list_users called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.listUsers();
  },
  search_users: async (params: any) => {
    console.log(
      `[Implementations] search_users called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.searchUsers(params.query);
  },
  list_groups: async (params: any) => {
    console.log(
      `[Implementations] list_groups called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.listGroups();
  },
  create_user: async (params: any) => {
    console.log(
      `[Implementations] create_user called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.createUser(
      params.email,
      params.name,
      params.passwordRaw || "tempPassword123",
      params.providerKey,
      params.groups,
      params.mustChangePassword,
      params.sendWelcomeEmail
    );
  },
  update_user: async (params: any) => {
    console.log(
      `[Implementations] update_user called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.updateUser(params.id, params.name);
  },
  list_all_pages: async (params: any) => {
    console.log(
      `[Implementations] list_all_pages called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.listAllPages(
      params.limit,
      params.orderBy,
      params.includeUnpublished
    );
  },
  search_unpublished_pages: async (params: any) => {
    console.log(
      `[Implementations] search_unpublished_pages called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.searchUnpublishedPages(params.query, params.limit);
  },
  force_delete_page: async (params: any) => {
    console.log(
      `[Implementations] force_delete_page called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.forceDeletePage(params.id);
  },
  get_page_status: async (params: any) => {
    console.log(
      `[Implementations] get_page_status called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.getPageStatus(params.id);
  },
  publish_page: async (params: any) => {
    console.log(
      `[Implementations] publish_page called with parameters: ${JSON.stringify(
        params
      )}`
    );
    return await api.publishPage(params.id);
  },
};

export const wikiJsToolsWithImpl = [
  // Get page by ID
  {
    type: "function",
    function: {
      name: "get_page",
      description: "Gets Wiki.js page information by its ID",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID in Wiki.js",
          },
        },
        required: ["id"],
      },
    },
    implementation: implementations.get_page,
  },
  // Get page content by ID
  {
    type: "function",
    function: {
      name: "get_page_content",
      description: "Gets Wiki.js page content by its ID",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID in Wiki.js",
          },
        },
        required: ["id"],
      },
    },
    implementation: implementations.get_page_content,
  },
  // Get list of pages
  {
    type: "function",
    function: {
      name: "list_pages",
      description: "Gets Wiki.js pages list with sorting option",
      parameters: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description:
              "Maximum number of pages to return (default 50)",
          },
          orderBy: {
            type: "string",
            description: "Field for sorting (TITLE, CREATED, UPDATED)",
          },
        },
        required: [],
      },
    },
    implementation: implementations.list_pages,
  },
  // Search pages
  {
    type: "function",
    function: {
      name: "search_pages",
      description: "Search pages by query in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query",
          },
          limit: {
            type: "number",
            description:
              "Maximum number of results (default 10)",
          },
        },
        required: ["query"],
      },
    },
    implementation: implementations.search_pages,
  },
  // Create page
  {
    type: "function",
    function: {
      name: "create_page",
      description: "Creates a new page in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          title: {
            type: "string",
            description: "Page title",
          },
          content: {
            type: "string",
            description: "Page content (in Markdown format)",
          },
          path: {
            type: "string",
            description: "Page path (e.g., 'folder/page')",
          },
          description: {
            type: "string",
            description: "Brief page description",
          },
          tags: {
            type: "array",
            items: {
              type: "string",
            },
            description: "Page tags",
          },
        },
        required: ["title", "content", "path"],
      },
    },
    implementation: implementations.create_page,
  },
  // Update page
  {
    type: "function",
    function: {
      name: "update_page",
      description: "Updates an existing page in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to update",
          },
          content: {
            type: "string",
            description: "New page content (in Markdown format)",
          },
        },
        required: ["id", "content"],
      },
    },
    implementation: implementations.update_page,
  },
  // Delete page
  {
    type: "function",
    function: {
      name: "delete_page",
      description: "Deletes a page from Wiki.js",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to delete",
          },
        },
        required: ["id"],
      },
    },
    implementation: implementations.delete_page,
  },
  // Get list of users
  {
    type: "function",
    function: {
      name: "list_users",
      description: "Gets Wiki.js users list",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
    implementation: implementations.list_users,
  },
  // Search users
  {
    type: "function",
    function: {
      name: "search_users",
      description: "Search users by query in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query (name or email)",
          },
        },
        required: ["query"],
      },
    },
    implementation: implementations.search_users,
  },
  // Get list of groups
  {
    type: "function",
    function: {
      name: "list_groups",
      description: "Gets Wiki.js user groups list",
      parameters: {
        type: "object",
        properties: {},
        required: [],
      },
    },
    implementation: implementations.list_groups,
  },
  // Create user
  {
    type: "function",
    function: {
      name: "create_user",
      description: "Creates a new user in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          email: {
            type: "string",
            description: "User email",
          },
          name: {
            type: "string",
            description: "User name",
          },
          passwordRaw: {
            type: "string",
            description: "User password (plaintext)",
          },
          providerKey: {
            type: "string",
            description:
              "Authentication provider key (default 'local')",
          },
          groups: {
            type: "array",
            items: {
              type: "number",
            },
            description:
              "Array of group IDs to add the user to (default [2])",
          },
          mustChangePassword: {
            type: "boolean",
            description:
              "Require password change on next login (default false)",
          },
          sendWelcomeEmail: {
            type: "boolean",
            description: "Send welcome email (default false)",
          },
        },
        required: ["email", "name", "passwordRaw"],
      },
    },
    implementation: implementations.create_user,
  },
  // Update user
  {
    type: "function",
    function: {
      name: "update_user",
      description: "Updates Wiki.js user information",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "User ID to update",
          },
          name: {
            type: "string",
            description: "New user name",
          },
        },
        required: ["id", "name"],
      },
    },
    implementation: implementations.update_user,
  },
  // Get all pages including unpublished
  {
    type: "function",
    function: {
      name: "list_all_pages",
      description: "Gets all Wiki.js pages including unpublished with sorting option",
      parameters: {
        type: "object",
        properties: {
          limit: {
            type: "number",
            description:
              "Maximum number of pages to return (default 50)",
          },
          orderBy: {
            type: "string",
            description: "Field for sorting (TITLE, CREATED, UPDATED)",
          },
          includeUnpublished: {
            type: "boolean",
            description: "Include unpublished pages (default true)",
          },
        },
        required: [],
      },
    },
    implementation: implementations.list_all_pages,
  },
  // Search unpublished pages
  {
    type: "function",
    function: {
      name: "search_unpublished_pages",
      description: "Search unpublished pages by query in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          query: {
            type: "string",
            description: "Search query",
          },
          limit: {
            type: "number",
            description:
              "Maximum number of results (default 10)",
          },
        },
        required: ["query"],
      },
    },
    implementation: implementations.search_unpublished_pages,
  },
  // Force delete page (including unpublished)
  {
    type: "function",
    function: {
      name: "force_delete_page",
      description: "Force deletes a page from Wiki.js (including unpublished pages)",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to delete",
          },
        },
        required: ["id"],
      },
    },
    implementation: implementations.force_delete_page,
  },
  // Get page publication status
  {
    type: "function",
    function: {
      name: "get_page_status",
      description: "Gets publication status and detailed page information",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID in Wiki.js",
          },
        },
        required: ["id"],
      },
    },
    implementation: implementations.get_page_status,
  },
  // Publish page
  {
    type: "function",
    function: {
      name: "publish_page",
      description: "Publishes an unpublished page in Wiki.js",
      parameters: {
        type: "object",
        properties: {
          id: {
            type: "number",
            description: "Page ID to publish",
          },
        },
        required: ["id"],
      },
    },
    implementation: implementations.publish_page,
  },

  // Get blog prompt template
  {
    type: "function",
    function: {
      name: "get_blog_prompt",
      description:
        "Fetches a blog-writing prompt/template from Wiki.js (under blogs/_prompt/versions/<version>). Call this FIRST when drafting a blog post: pass a version to get that template's text, or omit version to list the available versions. After reading the returned prompt, write the post following its guidance combined with the user's request, then call create_blog_draft with the result.",
      parameters: {
        type: "object",
        properties: {
          version: {
            type: "string",
            description:
              'Prompt template version to fetch (e.g. "v1"). Omit to list available versions.',
          },
        },
        required: [],
      },
    },
    implementation: implementations.get_blog_prompt,
  },

  // Create an unpublished blog draft
  {
    type: "function",
    function: {
      name: "create_blog_draft",
      description:
        "Creates an UNPUBLISHED blog draft under blogs/drafts/<slug> in Wiki.js. Use after writing a post guided by get_blog_prompt. The page is saved as a draft (not published) for review.",
      parameters: {
        type: "object",
        properties: {
          title: { type: "string", description: "Blog post title" },
          content: {
            type: "string",
            description: "Post content in Markdown",
          },
          slug: {
            type: "string",
            description:
              "URL slug for the draft (optional; derived from the title if omitted). Final path is blogs/drafts/<slug>.",
          },
          description: {
            type: "string",
            description: "Short description/summary (optional)",
          },
          tags: {
            type: "array",
            items: { type: "string" },
            description: 'Tags (optional; defaults to ["blog", "draft"]).',
          },
        },
        required: ["title", "content"],
      },
    },
    implementation: implementations.create_blog_draft,
  },
];

export {
  WikiJsToolDefinition,
  WikiJsPage,
  WikiJsUser,
  WikiJsGroup,
  ResponseResult,
  WikiJsAPI,
};
