# Swagger UI: parameter examples as placeholders

<!-- modjolt:generated start -->
<img src="images/modjolt-mark.png" alt="ModJolt" width="160">

**Official [ModJolt](https://github.com/modjolt/modjolt) mod.** ModJolt: you describe the feature you want in an app, Claude Code builds it, and ModJolt keeps it working when the app updates. Not endorsed by SmartBear or the Swagger UI project.

![Swagger UI Try it out for GET /books: author, date, min_pages, filter and X-Request-Tag fields are empty with their examples shown as grey placeholders, while limit holds its default 10](images/try-it-out.png)

In [Swagger UI](https://github.com/swagger-api/swagger-ui) **v5.36.0**, a parameter's example shows as the grey placeholder of its empty field in "Try it out" instead of being filled in and sent as if it were a value. A `default` is still filled in.

**Asked for in** [swagger-ui #5776](https://github.com/swagger-api/swagger-ui/issues/5776) ([our answer](https://github.com/swagger-api/swagger-ui/issues/5776#issuecomment-7661045779)).

## Install

**Runs on macOS.** Its checks need a browser, so they do not run on a Mac: ModJolt adds the mod and marks it NOT CHECKED ON THIS MAC. On Linux there is a known issue: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod.

**1.** Once, in Claude Code:

```text
/plugin install modjolt --marketplace modjolt/modjolt
```

**2.** Paste:

```text
Give me swagger-api/swagger-ui with this exact mod: https://github.com/modjolt/swagger-ui-example-placeholders/tree/f3c5249707808463086997588f5268ea676fef14/example-placeholders and nothing else. Use ModJolt from its Claude Code plugin; if ModJolt is not installed, stop and ask me to run /plugin install modjolt --marketplace modjolt/modjolt first. Use a fresh copy of the swagger-ui version the mod names. Show me what the mod changes and stop for my own approval before any third-party code runs. Then open the working app.
```

Nothing from the mod runs until you approve it in your own terminal. The link is pinned to commit `f3c5249707808463086997588f5268ea676fef14`.

## What it does and does not do

After "Try it out", a text parameter's example (`example`, schema `example`, a `content` example or Swagger 2.0 `x-example`) is the placeholder of its empty field and is not sent unless you type it. A `default` is filled in and now wins over the example. A required path parameter with an example must be typed; Execute shows the usual "Required field is not provided" until it is. Dropdowns (enum, boolean), arrays, objects, request bodies and named `examples` behave as before, and `parameterExamplesAsPlaceholders: false` restores the old behaviour. Checked in headless Chrome against the built bundle with OpenAPI 3.0 and Swagger 2.0 specs, including what a local server actually receives on Execute; a guard compares 30 snapshots with stock. Swagger UI's related unit tests pass (82, with 5 new). OpenAPI 3.1 was not checked. It answers [swagger-ui#5776](https://github.com/swagger-api/swagger-ui/issues/5776).

**Create.** Ask Claude to extend this mod and keep these checks. That stays on your machine until you share it.

**Share.** A mod you publish is a community mod under your name. It is not an official ModJolt mod.

## Checks and the tested code

| | Application runtime | Check record |
|---|---|---|
| macOS | Native. Installed, built and the feature tried on a Mac, 2026-12-15, with ModJolt 0.4.0-rc.6. | Its checks need a browser and do not run on a Mac when you add the mod. They passed on the maintainers' Mac when the mod was saved, 2026-12-12. Code: Swagger UI v5.36.0, mod tree `f3c5249707808463086997588f5268ea676fef14`. Evidence: `example-placeholders/images/try-it-out.png` in that tree. Checks: `placeholders-shown` and `stock-unchanged`. |
| Linux | Known issue: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. | Not recorded. |

Checked with Node.js 22. Builds the app before its checks. Its build uses BSD `sed -i ""` (not exercised on Linux).

## Licence

Independent mod, not endorsed by SmartBear or the Swagger UI project; the code change follows Swagger UI's Apache-2.0 licence ([UPSTREAM-LICENSE](example-placeholders/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

Made with [ModJolt](https://github.com/modjolt/modjolt). Make the feature. Keep the change. Share the feature, not the fork.
<!-- modjolt:generated end -->
