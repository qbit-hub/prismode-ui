# Contributing

Use Bun 1.4.4, Node 20 or newer, and the committed lockfile. Run
`bun install --frozen-lockfile`, then `bun run build:core` to refresh declarations
before typecheck. Run `bun run dev` to open the Docusaurus development site.
Make focused changes with behavior tests for
regressions. Preserve third-party notices when adapting code.

Before a pull request run `bun run typecheck`, `bun run build`, `bun run test`,
`bun run format:check`, `bun run smoke`, and `bun run test:e2e`. CI runs smoke and
E2E on Linux and Windows with Playwright Chromium. For local E2E with an existing
Chrome installation on Windows, set `$env:PLAYWRIGHT_CHANNEL = 'chrome'` in
PowerShell. Playwright serves the Docusaurus production build on loopback. Use `bun run format`
to apply formatting. Generated dist, caches, test reports and
.ai-bridge references are ignored and must not be included in releases.

Describe the behavior changed and checks performed. Include accessibility and
RTL checks when changing surfaces or components. Contributions are under MIT.
Release publication is a separate maintainer action; checks never publish.

Never format or edit the eight original files in packages/prismode-ui/src/vendor/md3-next.
The hash manifest protects their exact bytes. npm pack includes those sources,
MIT license, notices, both ESM exports and declarations. Smoke checks the actual
archive and exercises both package import specifiers in Node ESM and TypeScript
consumers. The archive excludes .ai-bridge.

## Documentation and GitHub Pages

The docs and Workbench share `apps/docs`. Update the seven-category inventory in
`src/gallery-inventory.ts`, the material and guidance record in
`src/material-coverage.ts`, and the actual `src/gallery-*.tsx` examples together.
The Docusaurus plugin generates the component routes and code panels from those
same examples using the TypeScript compiler. Guide content lives in `apps/docs/docs`.
See [the design review](docs/design-review.md) for the review fixtures and
remaining manual checks.

Build with `bun run build`, then run `bun run test:pages` for the static smoke.
`bun run preview:pages` serves only the generated files at
`http://127.0.0.1:4180/`. Component pages have their own generated
`index.html` files for hard refreshes. Stop the preview before running the smoke, which owns the
same port. To install and run the portability smoke locally, use
`bunx playwright install firefox webkit`, then set `PLAYWRIGHT_ENGINE` to
`firefox` or `webkit` and run `bun run test:e2e e2e/docs.spec.ts -g "portable docs"`.

After local acceptance and review, land the changes through the repository's
normal branch protection and CI process. A maintainer with appropriate access
sets **Settings → Pages → Source** to **GitHub Actions**, confirms the custom domain
`prismode-ui.qbit.click`, HTTPS enforcement, default branch, and `github-pages` environment protections, then
explicitly runs the **Publish documentation to GitHub Pages** workflow on the
default branch. The separate deployment job reports the real URL. Check the
home, a component deep link on hard refresh, assets, and search there. The
workflow uploads only `apps/docs/build` and has no npm release step.

To roll back, review a revert to a known-good docs state on the default branch,
wait for checks, and dispatch again. Record the run URL and deployed commit.
Keep publication and changes to repository settings separate from local review.
