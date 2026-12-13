// A fixed, made-up test API ("Example Bookshop"), as OpenAPI 3.0.3 and as Swagger 2.0.
// The server is set at run time (the check's own local server answers /api/...).
//
// GET /books            parameters with examples (these are what the request is about)
// GET /books/{bookId}   a required path parameter with an example
// GET /authors          nearby parameters that must behave exactly as stock: none with a plain
//                       `example` on a text input (no example, a default, an enum with an example,
//                       an array with an example, OpenAPI 3 named `examples`)

const booksParams3 = [
  { name: "author", in: "query", description: "Filter by author name", schema: { type: "string" }, example: "Ada Example" },
  { name: "published_after", in: "query", description: "Only books published after this date", schema: { type: "string", format: "date", example: "2024-01-31" } },
  { name: "min_pages", in: "query", description: "Minimum number of pages", schema: { type: "integer", example: 0 } },
  { name: "limit", in: "query", description: "Page size", schema: { type: "integer", default: 10, example: 25 } },
  { name: "X-Request-Tag", in: "header", description: "Free text tag for tracing", schema: { type: "string" }, example: "demo-run" },
  { name: "filter", in: "query", description: "JSON filter", content: { "application/json": { schema: { type: "string" }, example: "{\"genre\":\"poetry\"}" } } },
];
const bookParams3 = [
  { name: "bookId", in: "path", required: true, description: "Book id", schema: { type: "string" }, example: "bk-1042" },
];
const authorsParams3 = [
  { name: "q", in: "query", description: "Search text", schema: { type: "string" } },
  { name: "page_size", in: "query", description: "Page size", schema: { type: "integer", default: 20 } },
  { name: "sort", in: "query", description: "Sort order", schema: { type: "string", enum: ["name", "born"] }, example: "born" },
  { name: "tags", in: "query", description: "Tags", schema: { type: "array", items: { type: "string" } }, example: ["classic", "poetry"] },
  { name: "lang", in: "query", description: "Language", schema: { type: "string" }, examples: { english: { value: "en", summary: "English" }, french: { value: "fr", summary: "French" } } },
  { name: "active", in: "query", description: "Active only", schema: { type: "boolean" }, example: true },
];

const ok = { "200": { description: "OK", content: { "application/json": { schema: { type: "object" } } } } };

export const oas3 = (origin) => ({
  openapi: "3.0.3",
  info: { title: "Example Bookshop API", version: "1.0.0", description: "Made-up test API for this check." },
  servers: [{ url: `${origin}/api` }],
  paths: {
    "/books": { get: { tags: ["books"], summary: "List books", operationId: "listBooks", parameters: booksParams3, responses: ok } },
    "/books/{bookId}": { get: { tags: ["books"], summary: "Get a book", operationId: "getBook", parameters: bookParams3, responses: ok } },
    "/authors": { get: { tags: ["authors"], summary: "List authors", operationId: "listAuthors", parameters: authorsParams3, responses: ok } },
  },
});

const ok2 = { "200": { description: "OK", schema: { type: "object" } } };
export const swagger2 = (origin) => ({
  swagger: "2.0",
  info: { title: "Example Bookshop API", version: "1.0.0", description: "Made-up test API for this check." },
  host: origin.replace(/^https?:\/\//, ""),
  basePath: "/api",
  schemes: ["http"],
  produces: ["application/json"],
  paths: {
    "/books": { get: { tags: ["books"], summary: "List books", operationId: "listBooks", parameters: [
      { name: "author", in: "query", description: "Filter by author name", type: "string", "x-example": "Ada Example" },
      { name: "published_after", in: "query", description: "Only books published after this date", type: "string", format: "date", "x-example": "2024-01-31" },
      { name: "min_pages", in: "query", description: "Minimum number of pages", type: "integer", "x-example": 0 },
      { name: "limit", in: "query", description: "Page size", type: "integer", default: 10, "x-example": 25 },
      { name: "X-Request-Tag", in: "header", description: "Free text tag for tracing", type: "string", "x-example": "demo-run" },
    ], responses: ok2 } },
    "/books/{bookId}": { get: { tags: ["books"], summary: "Get a book", operationId: "getBook", parameters: [
      { name: "bookId", in: "path", required: true, description: "Book id", type: "string", "x-example": "bk-1042" },
    ], responses: ok2 } },
    "/authors": { get: { tags: ["authors"], summary: "List authors", operationId: "listAuthors", parameters: [
      { name: "q", in: "query", description: "Search text", type: "string" },
      { name: "page_size", in: "query", description: "Page size", type: "integer", default: 20 },
      { name: "sort", in: "query", description: "Sort order", type: "string", enum: ["name", "born"], "x-example": "born" },
      { name: "tags", in: "query", description: "Tags", type: "array", items: { type: "string" }, "x-example": ["classic", "poetry"] },
      { name: "active", in: "query", description: "Active only", type: "boolean", "x-example": true },
    ], responses: ok2 } },
  },
});

// What the proof expects after "Try it out", per spec version: [value, placeholder] of each text input.
export const expectBooks = {
  oas3: {
    author: ["", "Ada Example"],
    published_after: ["", "2024-01-31"],
    min_pages: ["", "0"],
    limit: ["10", null], // a default is still filled in (and wins over the example)
    "X-Request-Tag": ["", "demo-run"],
    filter: ["", "{\"genre\":\"poetry\"}"],
  },
  swagger2: {
    author: ["", "Ada Example"],
    published_after: ["", "2024-01-31"],
    min_pages: ["", "0"],
    limit: ["10", null],
    "X-Request-Tag": ["", "demo-run"],
  },
};
