/**
 * Zod schemas for typing MCP tool parameters and results
 */

import { z } from "zod";

// Base types

/**
 * Base schema for Wiki.js page
 */
export const WikiPageSchema = z.object({
  id: z.number().int().positive(),
  path: z.string(),
  title: z.string(),
  description: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

/**
 * Wiki.js page type
 */
export type WikiPage = z.infer<typeof WikiPageSchema>;

/**
 * Base schema for Wiki.js user
 */
export const WikiUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.string().email(),
  name: z.string(),
  providerKey: z.string().optional(),
  isActive: z.boolean().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

/**
 * Wiki.js user type
 */
export type WikiUser = z.infer<typeof WikiUserSchema>;

/**
 * Base schema for Wiki.js user group
 */
export const WikiGroupSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  isSystem: z.boolean().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

/**
 * Wiki.js user group type
 */
export type WikiGroup = z.infer<typeof WikiGroupSchema>;

// Tool parameter schemas

/**
 * Page request parameter schema
 */
export const GetPageParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID"),
});

/**
 * Page content request parameter schema
 */
export const GetPageContentParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID"),
});

/**
 * Page list retrieval parameter schema
 */
export const ListPagesParamsSchema = z.object({
  limit: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Maximum number of results"),
  orderBy: z
    .enum(["TITLE", "CREATED", "UPDATED"])
    .optional()
    .describe("Sort order"),
});

/**
 * Page search parameter schema
 */
export const SearchPagesParamsSchema = z.object({
  query: z.string().min(1).describe("Search query"),
  limit: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Maximum number of results"),
});

/**
 * Page creation parameter schema
 */
export const CreatePageParamsSchema = z.object({
  title: z.string().min(1).describe("Page title"),
  content: z.string().describe("Page content in Markdown format"),
  path: z.string().min(1).describe('Page path (e.g., "folder/page")'),
  description: z.string().optional().describe("Page description"),
});

/**
 * Page update parameter schema
 */
export const UpdatePageParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID"),
  content: z.string().min(1).describe("New page content"),
});

/**
 * Page deletion parameter schema
 */
export const DeletePageParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID"),
});

/**
 * User search parameter schema
 */
export const SearchUsersParamsSchema = z.object({
  query: z.string().min(1).describe("Search query"),
});

/**
 * User creation parameter schema
 */
export const CreateUserParamsSchema = z.object({
  email: z.string().email().describe("User email"),
  name: z.string().min(1).describe("User name"),
  password: z.string().min(8).optional().describe("User password"),
  provider: z.string().optional().describe("Authentication provider"),
  groups: z
    .array(z.number().int().positive())
    .optional()
    .describe("User group IDs"),
});

/**
 * User update parameter schema
 */
export const UpdateUserParamsSchema = z.object({
  id: z.number().int().positive().describe("User ID"),
  email: z.string().email().optional().describe("User email"),
  name: z.string().min(1).optional().describe("User name"),
  isActive: z.boolean().optional().describe("Whether the user is active"),
  groups: z
    .array(z.number().int().positive())
    .optional()
    .describe("User group IDs"),
});

/**
 * User list retrieval parameter schema (no parameters)
 */
export const ListUsersParamsSchema = z.object({});

/**
 * User group list retrieval parameter schema (no parameters)
 */
export const ListGroupsParamsSchema = z.object({});

/**
 * All-pages retrieval parameter schema (includes unpublished)
 */
export const ListAllPagesParamsSchema = z.object({
  limit: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Maximum number of pages to return (default 50)"),
  orderBy: z
    .enum(["TITLE", "CREATED", "UPDATED"])
    .optional()
    .describe("Sort order"),
  includeUnpublished: z
    .boolean()
    .optional()
    .describe("Include unpublished pages (default true)"),
});

/**
 * Unpublished-page search parameter schema
 */
export const SearchUnpublishedPagesParamsSchema = z.object({
  query: z.string().min(1).describe("Search query"),
  limit: z
    .number()
    .int()
    .positive()
    .optional()
    .describe("Maximum number of results (default 10)"),
});

/**
 * Force page deletion parameter schema
 */
export const ForceDeletePageParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID to delete"),
});

/**
 * Page status request parameter schema
 */
export const GetPageStatusParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID"),
});

/**
 * Page publish parameter schema
 */
export const PublishPageParamsSchema = z.object({
  id: z.number().int().positive().describe("Page ID to publish"),
});

/**
 * Blog prompt retrieval parameter schema
 */
export const GetBlogPromptParamsSchema = z.object({
  version: z
    .string()
    .min(1)
    .optional()
    .describe("Prompt template version to fetch; omit to list available versions"),
});

/**
 * Blog draft creation parameter schema
 */
export const CreateBlogDraftParamsSchema = z.object({
  title: z.string().min(1).describe("Blog post title"),
  content: z.string().min(1).describe("Post content in Markdown"),
  slug: z
    .string()
    .min(1)
    .optional()
    .describe("URL slug (optional; derived from title if omitted)"),
  description: z.string().optional().describe("Short description/summary"),
  tags: z
    .array(z.string())
    .optional()
    .describe('Tags (default ["blog", "draft"])'),
});

// Tool result schemas

/**
 * Page result schema
 */
export const GetPageResultSchema = WikiPageSchema;

/**
 * Page content result schema
 */
export const GetPageContentResultSchema = z.string();

/**
 * Page list result schema
 */
export const ListPagesResultSchema = z.array(WikiPageSchema);

/**
 * Page search result schema
 */
export const SearchPagesResultSchema = z.array(WikiPageSchema);

/**
 * Page creation result schema
 */
export const CreatePageResultSchema = WikiPageSchema;

/**
 * Page update result schema
 */
export const UpdatePageResultSchema = WikiPageSchema;

/**
 * Page deletion result schema
 */
export const DeletePageResultSchema = z.object({
  success: z.boolean(),
  message: z.string().optional(),
});

/**
 * User list result schema
 */
export const ListUsersResultSchema = z.array(WikiUserSchema);

/**
 * User search result schema
 */
export const SearchUsersResultSchema = z.array(WikiUserSchema);

/**
 * User group list result schema
 */
export const ListGroupsResultSchema = z.array(WikiGroupSchema);

/**
 * User creation result schema
 */
export const CreateUserResultSchema = WikiUserSchema;

/**
 * User update result schema
 */
export const UpdateUserResultSchema = WikiUserSchema;

/**
 * Blog prompt retrieval result schema
 */
export const GetBlogPromptResultSchema = z.object({
  version: z.string().nullable(),
  path: z.string().nullable(),
  prompt: z.string().nullable(),
  availableVersions: z.array(z.string()),
  instruction: z.string(),
});

/**
 * Blog draft creation result schema
 */
export const CreateBlogDraftResultSchema = WikiPageSchema;

// Combined tool parameter schemas
export const ToolParamsSchemas = {
  get_page: GetPageParamsSchema,
  get_page_content: GetPageContentParamsSchema,
  list_pages: ListPagesParamsSchema,
  search_pages: SearchPagesParamsSchema,
  create_page: CreatePageParamsSchema,
  update_page: UpdatePageParamsSchema,
  delete_page: DeletePageParamsSchema,
  search_users: SearchUsersParamsSchema,
  create_user: CreateUserParamsSchema,
  update_user: UpdateUserParamsSchema,
  list_users: ListUsersParamsSchema,
  list_groups: ListGroupsParamsSchema,
  list_all_pages: ListAllPagesParamsSchema,
  search_unpublished_pages: SearchUnpublishedPagesParamsSchema,
  force_delete_page: ForceDeletePageParamsSchema,
  get_page_status: GetPageStatusParamsSchema,
  publish_page: PublishPageParamsSchema,
  get_blog_prompt: GetBlogPromptParamsSchema,
  create_blog_draft: CreateBlogDraftParamsSchema,
};

// Combined tool result schemas
export const ToolResultSchemas = {
  get_page: GetPageResultSchema,
  get_page_content: GetPageContentResultSchema,
  list_pages: ListPagesResultSchema,
  search_pages: SearchPagesResultSchema,
  create_page: CreatePageResultSchema,
  update_page: UpdatePageResultSchema,
  delete_page: DeletePageResultSchema,
  list_users: ListUsersResultSchema,
  search_users: SearchUsersResultSchema,
  list_groups: ListGroupsResultSchema,
  create_user: CreateUserResultSchema,
  update_user: UpdateUserResultSchema,
  get_blog_prompt: GetBlogPromptResultSchema,
  create_blog_draft: CreateBlogDraftResultSchema,
};

/**
 * Function to validate tool parameters
 * @param toolName Tool name
 * @param params Parameters to validate
 * @returns Validated parameters or error
 */
export function validateToolParams(toolName: string, params: any) {
  const schema = ToolParamsSchemas[toolName as keyof typeof ToolParamsSchemas];
  if (!schema) {
    throw new Error(`Error: parameters schema for tool '${toolName}' not found`);
  }

  return schema.parse(params);
}

/**
 * Function to validate tool results
 * @param toolName Tool name
 * @param result Result for validation
 * @returns Validated result or error
 */
export function validateToolResult(toolName: string, result: any) {
  const schema = ToolResultSchemas[toolName as keyof typeof ToolResultSchemas];
  if (!schema) {
    throw new Error(`Result schema for tool ${toolName} not found`);
  }

  return schema.parse(result);
}

/**
 * Function for safe tool parameter validation
 * @param toolName Tool name
 * @param params Parameters to validate
 * @returns Validation result (success/error)
 */
export function safeValidateToolParams(toolName: string, params: any) {
  const schema = ToolParamsSchemas[toolName as keyof typeof ToolParamsSchemas];
  if (!schema) {
    return {
      success: false,
      error: `Error: parameters schema for tool '${toolName}' not found`,
    };
  }

  const result = schema.safeParse(params);
  return result;
}

/**
 * Function for safe tool result validation
 * @param toolName Tool name
 * @param result Result for validation
 * @returns Validation result (success/error)
 */
export function safeValidateToolResult(toolName: string, result: any) {
  const schema = ToolResultSchemas[toolName as keyof typeof ToolResultSchemas];
  if (!schema) {
    return {
      success: false,
      error: `Result schema for tool ${toolName} not found`,
    };
  }

  const validationResult = schema.safeParse(result);
  return validationResult;
}
