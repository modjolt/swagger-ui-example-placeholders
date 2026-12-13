# swagger-api/swagger-ui: Show Swagger UI parameter examples as placeholders instead of filling them in

_In the author's words:_ Render parameter examples as placeholders (swagger-ui issue #5776 'Render query param examples as placeholders': 'Setting the example values as placeholders on the input would make more sense, since they are not defaults anymore'): after Try it out, a parameter's example (example, schema example, x-example, content example) is shown as the placeholder of its empty text field instead of being filled in, so it is not sent unless typed; defaults are still filled in; enum, boolean, array, object and named-examples parameters behave as before; parameterExamplesAsPlaceholders: false restores the old behaviour. Works for OpenAPI 3 and Swagger 2.0.

## What it does

**Benefit:** in Swagger UI's **Try it out**, a parameter's example is shown as a grey **hint inside its empty field**, instead of being filled in as if it were a value. Optional parameters you leave alone are no longer sent with made-up example values, and you no longer have to clear a dozen fields before you press Execute.

- Applies to every non-body parameter with a text field (string, number, integer: query, path, header, cookie, formData) whose example comes from `example`, the schema's `example`, a `content` example (OpenAPI 3) or `x-example` (Swagger 2.0).
- A `default` is still filled in, and now wins over the example (stock fills in the example even when a default exists). The example stays the placeholder, so it shows again if you clear the field.
- A typed value is sent as before. A required parameter with an example (for example a path parameter) must now be typed: Execute shows Swagger UI's own "Required field is not provided" message and sends nothing until it is.
- Dropdowns (enum, boolean), arrays, objects, file uploads, request bodies and OpenAPI 3 named `examples` (which have their own picker) behave exactly as before.
- New option `parameterExamplesAsPlaceholders` (default `true` with this mod). Set it to `false` in your `SwaggerUIBundle({ ... })` configuration to get the old behaviour back; it is documented in `docs/usage/configuration.md`.

Answers [swagger-api/swagger-ui#5776 "Render query param examples as placeholders"](https://github.com/swagger-api/swagger-ui/issues/5776).

![After Try it out: the examples are hints in empty fields; limit keeps its default 10](images/try-it-out.png)

![Only what you type is sent: the request carries author and the default limit, not the other examples](images/typed-value-sent.png)

![A required path parameter with an example must be typed before Execute sends anything](images/required-path-param.png)

- **Verified on:** Swagger UI **v5.36.0** (commit `d157bfe09171`, released 2026-11-23, the latest release), macOS (darwin-arm64), **Node 22.22.1**. The repository's `.nvmrc` asks for Node 26.13; install (`npm ci`), build and tests all work on Node 22. This changes your own copy of Swagger UI (the copy you build or run with `npm run dev`), not a hosted Swagger UI or the `swagger-ui-dist` package you may already use.

**Checks** (headless Chrome against the built `swagger-ui-bundle.js`, a fixed made-up "Example Bookshop" API given as OpenAPI 3.0 and as Swagger 2.0, and a local server that answers the API calls and records what it receives):

- `placeholders-shown` (proof, fails without the mod): for both spec versions, after a real click on "Try it out" in GET /books, the fields `author`, `published_after`, `min_pages` (example `0`), the `X-Request-Tag` header and (OpenAPI 3) a `content`-based parameter are empty and visible with exactly their example as placeholder; `limit` holds its default `10`, not its example `25`. Execute sends exactly `/api/books?limit=10` with no `X-Request-Tag` header, and the Request URL shows the same. After typing an author, Execute sends `/api/books?author=Grace%20Example&limit=10`. In GET /books/{bookId}, the required `bookId` is empty with placeholder `bk-1042`; Execute shows the "Required field is not provided" message and the server receives nothing; after typing `bk-7` the server receives `/api/books/bk-7`.
- `stock-unchanged` (guard): 30 snapshots equal stock v5.36.0 (`checks/stock-dom.json`, recorded from stock with `placeholders.mjs record`, recorded twice and identical): GET /authors (no example, a default, an enum with an example, an array with an example, a boolean with an example, OpenAPI 3 named `examples`), and GET /books and /books/{bookId} with `parameterExamplesAsPlaceholders: false`: the parameters DOM read-only and after Try it out, the field values, the Request URL and curl after Execute, and what the server received; OpenAPI 3.0 and Swagger 2.0.
- The app's own tests (`modjolt test`): `jest` on the parameter-row, operation and operations component tests, the config type-cast tests, the JSON Schema form tests and the OpenAPI 3 plugin tests: untouched v5.36.0 passes (11 suites, 77 tests, 1 skipped) and so does the mod (11 suites, 82 tests: the mod adds 5 tests to `test/unit/components/parameter-row.jsx`). `eslint` is clean on the touched files.

**Limits**

- Dropdowns cannot show a placeholder, so enum and boolean parameters with an example still preselect it, as before; arrays and objects are also unchanged (their examples are still filled in).
- OpenAPI 3 named `examples` keep their picker, which fills in the first example on Try it out, as before.
- Checked with OpenAPI 3.0 and Swagger 2.0 specs and the default schema renderer; OpenAPI 3.1 and `unifiedJSONSchemaEnabled` use the same parameter row but were not checked.
- The option has no Docker environment variable (set it in the JavaScript configuration).
- The build command used by the checks runs macOS `sed -i ""`; on Linux the check build needs `sed -i`.

## Get this feature

_No link to this mod has been added yet, so there is no request to paste. Its author adds one when they publish it (`modjolt export example-placeholders --url <its GitHub address, pinned to a commit>`)._

## What changes

- `docs/usage/configuration.md`
- `src/core/components/parameter-row.jsx`
- `src/core/config/defaults.js`
- `src/core/config/type-cast/mappings.js`
- `test/unit/components/parameter-row.jsx`

## Compatibility and verification

| Field | Value |
|---|---|
| Upstream source | https://github.com/swagger-api/swagger-ui.git |
| Base / mod version | v5.36.0 (`d157bfe09171`) / mod `a3fed7e341d2` |
| Last tested | VERIFIED on v5.36.0 · darwin-arm64 · Node 22.22.1 (`.nvmrc` says 26.13; 22 works) · 2026-12-12 |
| Behavioral checks | `placeholders-shown` (fail without the mod, pass with it); guards: `stock-unchanged` (must not change) |
| Application regression coverage | `modjolt test` run by the author on 2026-12-12: `jest` on the parameter-row, operation, operations, config type-cast, JSON Schema form and OpenAPI 3 plugin tests passes on untouched v5.36.0 (11 suites, 77 tests) and with the mod (11 suites, 82 tests), no failures added |
| Runtime | `modjolt use --link` gives you a command that runs the last verified copy |
| Permissions and trust | Someone else's code. Nothing of it runs before your own approval. Its checks, dependency install and build then run in the macOS sandbox: your home folder, other projects and drives closed, writes only inside the app copy, no network (the dependency download alone reaches package registries, with no install scripts). The app then runs with your own rights |
| Dependencies | none |

Author-reported evidence; your agent runs every check again on your copy before the mod is used. A passing check proves the behaviour it tests, not that the code is safe or bug-free. This is not a security certification.

## Make it yours

```text
Extend this mod with my idea: <your idea>. Keep example-placeholders as a pinned parent, verify my new behavior independently and prepare my extension for sharing without publishing it yet.
```

## Update or remove

Ask your agent to update swagger-api/swagger-ui or remove this mod. An update carries the mod to the new release and checks it again; if it cannot be made green, your copy stays as it was. `modjolt undo` goes back one step. This covers the app's code only; data the app stored while the mod ran stays.

## Credits and license

- Swagger UI is made by SmartBear Software and the Swagger UI contributors (Apache-2.0). The request is #5776 by lucasmfredmark (2020), with 59 thumbs-up and comments from 27 people.
- Ideas from the thread that shaped this mod: goncalorodrigues (a default should win over an example), patricklucas and vojta-bisek (the same reasoning applies to path parameters; dropdowns cannot show a hint), danielcrenna (examples as real-world hints instead of the parameter name), and Drakula2k's plugin workaround (`wrapComponents` on `JsonSchemaForm`), which shows the hint but still sends the example.
- Related upstream work: [swagger-api/swagger-ui#11141](https://github.com/swagger-api/swagger-ui/pull/11141) by DuckrOverload (open, for #10657) adds an `x-placeholder` extension that shows a hint without filling in a value; it leaves `example` behaviour unchanged, so it does not cover this request, but both can coexist.
- Upstream: [swagger-api/swagger-ui](https://github.com/swagger-api/swagger-ui.git), Apache-2.0; its licence: [UPSTREAM-LICENSE](UPSTREAM-LICENSE); its NOTICE: [UPSTREAM-NOTICE](UPSTREAM-NOTICE) ("Copyright 2020-2021 SmartBear Software Inc."). The code change is a modification of swagger-api/swagger-ui and is shared under its licence; the modified files are listed under "What changes".
- This mod: ModJolt
- Independent mod, not endorsed by the swagger-api/swagger-ui project or SmartBear. Made with ModJolt (this line may be removed; licence notices stay).
