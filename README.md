# Swagger UI: parameter examples as placeholders

> **Official ModJolt catalog mod.**

In [Swagger UI](https://github.com/swagger-api/swagger-ui) **v5.36.0**, a parameter's example shows as the grey placeholder of its empty field in "Try it out" instead of being filled in and sent as if it were a value. A `default` is still filled in.

![Swagger UI Try it out for GET /books: author, date, min_pages, filter and X-Request-Tag fields are empty with their examples shown as grey placeholders, while limit holds its default 10](images/try-it-out.png)

## Try this mod

**Where it works** (ModJolt 0.4.0-rc.2, adding this mod as someone else's code):

| System | This mod | How we know |
|---|---|---|
| macOS (Apple silicon) | Not supported in 0.4.0-rc.2 | Its checks drive a browser, and on macOS ModJolt starts no browser for someone else's code. After your approval the import stops with the reason; `modjolt abort` leaves the mod out. |
| Linux | Known issue | In a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. |

Build notes: Node.js 22. Builds the app before its checks. Its build uses BSD `sed -i ""` (not exercised on Linux).

For Linux: paste this into Claude Code on a Linux machine. Expect it to stop: in a Debian 13 VM, `npm ci` (npm 10.9) says Swagger UI v5.36.0's own lock file is out of sync, so it stops before the mod. Browser checks of someone else's mods are verified on Linux only in the maintainers' virtual machines. On a Mac it stops after your approval (see above).

```text
Give me swagger-api/swagger-ui with this exact mod: https://github.com/modjolt/swagger-ui-example-placeholders/tree/f3c5249707808463086997588f5268ea676fef14/example-placeholders and nothing else. If ModJolt is not installed, get it only from its official release https://github.com/modjolt/modjolt/releases/tag/v0.4.0-rc.2 and, before installing, verify the release and asset attestations with gh and check that the archive's SHA-256 is 09773da947a08d640c4d4aff7e0b2ada770cc4765cc15750557ea306b13207db. Use a fresh copy of the Swagger UI version the mod names. Show me what the mods change and stop for my own approval before any third-party code runs. Then open the working app. Stop if any verification fails.
```

This link is pinned to one exact version (commit `f3c5249707808463086997588f5268ea676fef14`); this page can change, the pinned files can't.

**Before you paste it:**
- Check that the ModJolt link in it really is `github.com/modjolt/modjolt`. An attestation shows the file came from that release; it doesn't make the code safe.
- It needs Claude Code on macOS (Apple silicon) or Linux ([see PLATFORMS](https://github.com/modjolt/modjolt/blob/main/docs/PLATFORMS.md)), Node.js 22, git, the GitHub CLI (`gh`) signed in to any GitHub account (to verify the release), on Linux also bubblewrap and Chromium from the distribution (not a snap), and a few GB free ([full list](https://github.com/modjolt/modjolt/blob/main/docs/QUICKSTART.md)).
- Use a test setup: the customised app runs with your own rights, and undo restores code, not data.

**What it does and doesn't do:** After "Try it out", a text parameter's example (`example`, schema `example`, a `content` example or Swagger 2.0 `x-example`) is the placeholder of its empty field and is not sent unless you type it. A `default` is filled in and now wins over the example. A required path parameter with an example must be typed; Execute shows the usual "Required field is not provided" until it is. Dropdowns (enum, boolean), arrays, objects, request bodies and named `examples` behave as before, and `parameterExamplesAsPlaceholders: false` restores the old behaviour. Checked in headless Chrome against the built bundle with OpenAPI 3.0 and Swagger 2.0 specs, including what a local server actually receives on Execute; a guard compares 30 snapshots with stock. Swagger UI's related unit tests pass (82, with 5 new). OpenAPI 3.1 was not checked. It answers [swagger-ui#5776](https://github.com/swagger-api/swagger-ui/issues/5776).

**[What it changes, its checks and evidence →](example-placeholders/README.md)** · **Did it work for you? [Tell us](https://github.com/modjolt/modjolt/issues/new?template=it-worked.yml&title=Worked%3A%20modjolt/swagger-ui-example-placeholders%20on%20%3Csystem%3E)** (two minutes, optional) · Problems with this mod: open an issue here (no tokens, private URLs or credentials). ModJolt itself: [its repository](https://github.com/modjolt/modjolt).

Made with [ModJolt](https://github.com/modjolt/modjolt): *Don't rebuild it. Make it yours.* Independent mod, not endorsed by SmartBear or the Swagger UI project; the code change follows Swagger UI's Apache-2.0 licence ([UPSTREAM-LICENSE](example-placeholders/UPSTREAM-LICENSE)); this repository's own files (checks, docs) are MIT ([LICENSE](LICENSE)).

---

**This is a ModJolt mod:** one feature for your own copy of Swagger UI, with the checks that show it works and the exact version it was built on. [ModJolt](https://github.com/modjolt/modjolt) brings game-style modding to the open-source apps you use every day, powered by AI: create features, install and combine other people's mods, share your own, and keep them working as the app evolves.

**[More mods in the catalog →](https://github.com/modjolt/modjolt#the-catalog)** · **[Make your own →](https://github.com/modjolt/modjolt#what-would-you-change)** · *Make the feature. Keep the change.*
