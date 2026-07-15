# Changelog

All notable changes to this project will be documented in this file.


## [1.3.1] - 2026-07-15

- **`get_blog_prompt` tool**: Fetches a versioned blog-writing prompt from Wiki.js or lists available prompt versions
- **`create_blog_draft` tool**: Creates an unpublished blog draft under the configured drafts path

## [1.3.0] - 2025-05-22

### ✨ Added

- **Unpublished page management**: Added tools for listing, searching, deleting, checking, and publishing unpublished pages
- **`list_all_pages` tool**: Lists all Wiki.js pages, including unpublished pages
- **`search_unpublished_pages` tool**: Searches specifically across unpublished pages
- **`force_delete_page` tool**: Deletes pages even when they are unpublished
- **`get_page_status` tool**: Returns publication status for a page
- **`publish_page` tool**: Publishes an unpublished page
- **Blogging workflow tools**: Added prompt-driven blog draft creation support


### 🔧 Changed

- Added configurable blog workflow paths with `WIKIJS_BLOG_PROMPT_PATH` and `WIKIJS_BLOG_DRAFTS_PATH`
- Improved GraphQL mutation support for advanced page operations
- Improved error handling for page deletion operations
- Restructured JavaScript files into the `lib/` directory for cleaner project organization

### 🐛 Fixed

- Fixed access issues when working with unpublished pages through standard APIs
- Improved admin-level authentication handling for page management operations

---

## [1.2.0] - 2025-05-22

### ✨ Added

- **Smart multi-stage search**: Fully redesigned search system with 4 stages
- **HTTP search fallback**: Alternative content retrieval method for limited API permissions
- **Content search**: Deep search inside page HTML content
- **Forced verification**: Fallback search across known pages
- **Automatic publishing**: Pages are automatically published when updated

### 🔧 Changed

- **`searchPages()` method**: Now uses a multi-stage search algorithm
- **New `getPageContentViaHTTP()` method**: Retrieves content through HTTP requests
- **Updated `updatePage` GraphQL query**: Added the `isPublished: true` parameter
- **Improved error handling**: Better logging and fallback mechanisms

### 🐛 Fixed

- **Permission issue**: Resolved the "You are not authorized to view this page" error
- **Incorrect HTML extraction**: Fixed the regex used to find content in `<template slot="contents">`
- **Missing auto-publishing**: Pages are now automatically published when created or updated
- **Limited `listPages` results**: Added alternative search methods

### 🚀 New Search Stages

1. **GraphQL API search** - fast search through indexed content
2. **Metadata search** - search in titles, paths, and descriptions
3. **HTTP content search** - extract and search HTML content
4. **Forced verification** - check known pages (IDs 103-110)

### 🧪 Tested Scenarios

```bash
✅ Search "ZELEBOBA" → Page ID 103 (content search)
✅ Search "find me" → Page ID 108 (title search)
✅ HTTP fallback when GraphQL API errors occur
✅ Automatic publishing for updates
✅ Correct URL generation
```

### 📝 Technical Documentation

- Added a smart search section to `README.md`
- Documented HTML processing algorithms
- Documented solutions for permission-related issues

### 🔄 Project Cleanup

- Removed debug files (`test-search-debug.js`, `test-update-publish.js`)
- Removed temporary logs and PID files
- Cleaned unnecessary files from the project structure

---

## [1.1.0] - 2025-05-22

### ✨ Added

- **Automatic page URL generation**: All page-related methods now return a `url` field with a direct page link
- **URL localization support**: Locale can be configured with the `WIKIJS_LOCALE` environment variable
- **Flexible base URL configuration**: `WIKIJS_BASE_URL` configures the Wiki.js server address

### 🔧 Changed

- **Updated `WikiJsPage` type**: Added optional `url: string` field
- **Updated `WikiJsAPI` class**: Constructor now accepts a `locale` parameter
- **Updated API methods**:
  - `getPage()` - returns the page URL
  - `listPages()` - returns a URL for each page
  - `searchPages()` - returns URLs in search results
  - `createPage()` - returns the created page URL
  - `updatePage()` - returns the updated page URL

### 📝 Documentation

- Updated `README.md` with the new functionality
- Added `env.example` with configuration examples
- Created `test-url-functionality.js` test script

### 🔄 Environment Variables

```bash
# New variables
WIKIJS_LOCALE=ru              # Locale for URLs (default: ru)

# Updated variables
WIKIJS_BASE_URL=http://localhost:8080  # Now used for URL generation
```

### 🛠 URL Generation

URLs are generated using this format: `{WIKIJS_BASE_URL}/{WIKIJS_LOCALE}/{page_path}`

**Examples:**

- `http://localhost:8080/ru/test/my-page`
- `https://wiki.company.com/en/docs/api`

### ⚡ Compatibility

- ✅ Backward compatible: all existing fields remain unchanged
- ✅ Optional `url` field: does not affect existing code
- ✅ Default settings: works without extra configuration

### 🧪 Testing

To test the new functionality:

```bash
# Configure environment variables
export WIKIJS_BASE_URL=http://localhost:8080
export WIKIJS_TOKEN=your_token_here
export WIKIJS_LOCALE=ru

# Run the test
node test-url-functionality.js
```

---

## [1.0.0] - 2025-05-22

### ✨ Initial Release

- Basic tools for working with Wiki.js through MCP
- Page management (CRUD operations)
- User management
- Page and user search
- GraphQL API integration
