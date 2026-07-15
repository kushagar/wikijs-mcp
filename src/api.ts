import { GraphQLClient } from "graphql-request";
import {
  WikiJsPage,
  WikiJsUser,
  WikiJsGroup,
  ResponseResult,
} from "./types.js";

// Class for interacting with Wiki.js GraphQL API
export class WikiJsApi {
  private client: GraphQLClient;

  constructor(baseUrl: string, token: string) {
    // Wiki.js GraphQL endpoint
    this.client = new GraphQLClient(`${baseUrl}/graphql`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  // Check connection to Wiki.js
  async checkConnection(): Promise<boolean> {
    try {
      const query = `
        {
          pages {
            list (limit: 1) {
              title
            }
          }
        }
      `;
      const response = await this.client.request(query);
      return !!response;
    } catch (error) {
      console.error("Connection error to Wiki.js:", error);
      return false;
    }
  }

  // Get page by ID
  async getPageById(id: number): Promise<WikiJsPage> {
    const query = `
      {
        pages {
          single (id: ${id}) {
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
    const response: any = await this.client.request(query);
    return response.pages.single;
  }

  // Get page content
  async getPageContent(id: number): Promise<string> {
    const query = `
      {
        pages {
          single (id: ${id}) {
            content
          }
        }
      }
    `;
    const response: any = await this.client.request(query);
    return response.pages.single.content;
  }

  // Get list of pages
  async getPagesList(
    limit: number = 50,
    orderBy: string = "TITLE"
  ): Promise<WikiJsPage[]> {
    const query = `
      {
        pages {
          list (limit: ${limit}, orderBy: ${orderBy}) {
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
    const response: any = await this.client.request(query);
    return response.pages.list;
  }

  // Search pages
  async searchPages(query: string, limit: number = 10): Promise<WikiJsPage[]> {
    const gqlQuery = `
      {
        pages {
          search (query: "${query}", limit: ${limit}) {
            id
            path
            title
            description
          }
        }
      }
    `;
    const response: any = await this.client.request(gqlQuery);
    return response.pages.search;
  }

  // Create new page
  async createPage(
    title: string,
    content: string,
    path: string,
    description: string = ""
  ): Promise<ResponseResult> {
    const mutation = `
      mutation {
        pages {
          create (
            content: ${JSON.stringify(content)}
            description: ${JSON.stringify(description)}
            editor: "markdown"
            isPublished: true
            locale: "en"
            path: ${JSON.stringify(path)}
            title: ${JSON.stringify(title)}
          ) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
            page {
              id
              path
              title
            }
          }
        }
      }
    `;
    const response: any = await this.client.request(mutation);
    return response.pages.create.responseResult;
  }

  // Update page
  async updatePage(id: number, content: string): Promise<ResponseResult> {
    const mutation = `
      mutation {
        pages {
          update (
            id: ${id}
            content: ${JSON.stringify(content)}
          ) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }
    `;
    const response: any = await this.client.request(mutation);
    return response.pages.update.responseResult;
  }

  // Delete page
  async deletePage(id: number): Promise<ResponseResult> {
    const mutation = `
      mutation {
        pages {
          delete (
            id: ${id}
          ) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }
    `;
    const response: any = await this.client.request(mutation);
    return response.pages.delete.responseResult;
  }

  // Get list of users
  async getUsersList(): Promise<WikiJsUser[]> {
    const query = `
      {
        users {
          list {
            id
            name
            email
            providerKey
            isSystem
            isActive
            createdAt
            updatedAt
          }
        }
      }
    `;
    const response: any = await this.client.request(query);
    return response.users.list;
  }

  // Search users
  async searchUsers(query: string): Promise<WikiJsUser[]> {
    const gqlQuery = `
      {
        users {
          search (query: "${query}") {
            id
            name
            email
          }
        }
      }
    `;
    const response: any = await this.client.request(gqlQuery);
    return response.users.search;
  }

  // Get list of groups
  async getGroupsList(): Promise<WikiJsGroup[]> {
    const query = `
      {
        groups {
          list {
            id
            name
            isSystem
          }
        }
      }
    `;
    const response: any = await this.client.request(query);
    return response.groups.list;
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
  ): Promise<ResponseResult> {
    const mutation = `
      mutation {
        users {
          create (
            email: ${JSON.stringify(email)}
            name: ${JSON.stringify(name)}
            passwordRaw: ${JSON.stringify(passwordRaw)}
            providerKey: ${JSON.stringify(providerKey)}
            groups: [${groups.join(",")}]
            mustChangePassword: ${mustChangePassword}
            sendWelcomeEmail: ${sendWelcomeEmail}
          ) {
            responseResult {
              succeeded
              slug
              message
            }
            user {
              id
            }
          }
        }
      }
    `;
    const response: any = await this.client.request(mutation);
    return response.users.create.responseResult;
  }

  // Update user
  async updateUser(id: number, name: string): Promise<ResponseResult> {
    const mutation = `
      mutation {
        users {
          update (
            id: ${id}
            name: ${JSON.stringify(name)}
          ) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }
    `;
    const response: any = await this.client.request(mutation);
    return response.users.update.responseResult;
  }

  // Get all pages including unpublished
  async getAllPagesList(
    limit: number = 50,
    orderBy: string = "TITLE",
    includeUnpublished: boolean = true
  ): Promise<(WikiJsPage & { isPublished: boolean })[]> {
    const query = `
      {
        pages {
          list (limit: ${limit}, orderBy: ${orderBy}) {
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
    const response: any = await this.client.request(query);
    let pages = response.pages.list;

    // Filter by publication status if needed
    if (!includeUnpublished) {
      pages = pages.filter((page: any) => page.isPublished);
    }

    return pages;
  }

  // Search unpublished pages
  async searchUnpublishedPages(
    query: string,
    limit: number = 10
  ): Promise<(WikiJsPage & { isPublished: boolean })[]> {
    // Get all pages including unpublished
    const allPages = await this.getAllPagesList(200, "UPDATED", true);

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

    return matches.slice(0, limit);
  }

  // Force delete page (including unpublished)
  async forceDeletePage(id: number): Promise<ResponseResult> {
    // Try several deletion options
    const mutations = [
      // Standard deletion
      `mutation {
        pages {
          delete (id: ${id}) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }`,
      // Deletion with purge parameter
      `mutation {
        pages {
          delete (id: ${id}, purge: true) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }`,
      // Alternative mutation via render
      `mutation {
        pages {
          render (id: ${id}, mode: DELETE) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }`,
    ];

    for (const [index, mutation] of mutations.entries()) {
      try {
        console.log(`Attempt ${index + 1} to delete page ${id}`);
        const response: any = await this.client.request(mutation);

        if (
          response.pages.delete?.responseResult?.succeeded ||
          response.pages.render?.responseResult?.succeeded
        ) {
          console.log(`Page ${id} successfully deleted on attempt ${index + 1}`);
          return (
            response.pages.delete?.responseResult ||
            response.pages.render?.responseResult
          );
        }
      } catch (error) {
        console.warn(`Attempt ${index + 1} failed: ${error}`);
      }
    }

    // If all attempts failed
    return {
      succeeded: false,
      errorCode: 500,
      message: `Could not delete page ${id} by any available method`,
    };
  }

  // Get page publication status
  async getPageStatus(
    id: number
  ): Promise<WikiJsPage & { isPublished: boolean }> {
    const query = `
      {
        pages {
          single (id: ${id}) {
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
    const response: any = await this.client.request(query);
    return response.pages.single;
  }

  // Publish page
  async publishPage(id: number): Promise<ResponseResult> {
    const mutation = `
      mutation {
        pages {
          render (id: ${id}) {
            responseResult {
              succeeded
              errorCode
              slug
              message
            }
          }
        }
      }
    `;

    try {
      const response: any = await this.client.request(mutation);
      return response.pages.render.responseResult;
    } catch (error) {
      return {
        succeeded: false,
        errorCode: 500,
        message: `Error publishing page: ${error}`,
      };
    }
  }
}
