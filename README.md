# Prismode UI

React 19, MUI 9 and Emotion themes with live Material 2 (MUI default), Material 3 and Liquid Glass switching,
HCT seed colors and light/dark/system mode. Independent from
Apple, Google and md3-next. MIT; see [NOTICE.md](NOTICE.md) for provenance.

## Install

```sh
npm install @qbit.click/prismode-ui@0.1.1 react@^19 react-dom@^19 @mui/material@^9 @emotion/react@^11.14 @emotion/styled@^11.14
```

The public npm package is distributed under the @qbit.click organization scope.
For offline evaluation, you can also build a local tarball:

```sh
bun install --frozen-lockfile
bun run build
cd packages/prismode-ui
npm pack --ignore-scripts
# In the consumer, install the copied artifact alongside the peer dependencies above:
npm install ./qbit.click-prismode-ui-0.1.1.tgz
```

The repository root is the private `prismode-workspace` Bun workspace, not the
public library package. A direct GitHub dependency on this repository is not a
verified installation path. For distribution, publish the packed library to a
registry or distribute it as a GitHub Release asset. Consumer manifests should
use a published registry version or release artifact URL, never absolute local paths.

```tsx
import { Button } from "@mui/material";
import {
  PrismodeProvider,
  GlassSurface,
  usePrismode,
} from "@qbit.click/prismode-ui";

function Controls() {
  const { setDesignSystem, setMode, setSeed } = usePrismode();
  return (
    <GlassSurface sx={{ p: 3 }}>
      <Button variant="tonal" onClick={() => setDesignSystem("liquidGlass")}>
        Glass
      </Button>
      <Button onClick={() => setMode("dark")}>Dark</Button>
      <Button onClick={() => setSeed("#0088ff")}>Blue seed</Button>
    </GlassSurface>
  );
}

export function App() {
  return (
    <PrismodeProvider initialMode="system">
      <Controls />
    </PrismodeProvider>
  );
}
```

## API and behavior

- `PrismodeProvider`: `initialDesignSystem` (`material3` default, `material2` for the unmodified MUI theme, or `liquidGlass`),
  `initialMode` (`system` default, `light`, `dark`), `initialSeed` (`#6750A4` default),
  `storageKey` (`prismode-mode` default; `null` disables persistence), and optional
  `transformTheme: (theme: Theme) => Theme` for arbitrary application customization.
- `usePrismode()`: `designSystem`, `setDesignSystem`, `mode`, `setMode`,
  `resolvedMode`, `seed`, `setSeed`. Must be inside the provider. Only mode persists.
  Initial props initialize state. SSR and the first render resolve system to light;
  after mounting, system follows the OS preference and subsequent changes.
- `createPrismodeTheme({ designSystem, seed, mode })`: a standalone MUI theme.
  Material 3 uses the upstream light or dark theme with a narrow `MuiSwitch`
  compatibility override. Standalone system resolves to light; use the provider for live mode.
- `GlassSurface`: div-based MUI Box, forwarding its ref and accepting Box props,
  `sx`, and `enhanced` for a stronger surface treatment.
- `generateColorTokens(seed, 'light' | 'dark')`, `generateAllTokens(seed)`:
  MD3 functional roles. Seeds must be six-digit hex strings; invalid input throws.
- Exported types include `DesignSystem`, `ColorMode`, `ResolvedMode`,
  `PrismodeThemeOptions`, `MD3ColorTokens`, provider/context and
  surface props. MUI Button gains `tonal` and `elevated` variants.

Material 3 uses exactly the eight unmodified TypeScript source files from
md3-next@0.1.3, vendored in `src/vendor/md3-next` in the library. The SHA256SUMS.json
manifest and portable hash test protect their original bytes. `createMD3Theme`,
`MD3Provider`, `useMD3`, `md3Typography`, `md3ComponentOverrides`, `NavigationRail`,
`SegmentedButton`, and `SearchBar` are also available through
`@qbit.click/prismode-ui/md3-next`, with their upstream public types and behavior.
The Prismode Material 3 theme centers the Switch thumb inside its track in both
sizes and preserves distinct disabled paint. The override is confined to
`MuiSwitch`. Liquid Glass is separate original Prismode styling, and GlassSurface
works with either system.

Switching preserves mounted component state. The library has no direction option,
RTL exports, RTL cache, RTL dependencies, or document direction/color-scheme mutations.
RTL belongs to the consuming application. The Workbench demonstrates the official
MUI setup: an application-owned Emotion CacheProvider with `createCache`,
`stylisPlugins: [prefixer, rtlPlugin]` from `stylis` and `@mui/stylis-plugin-rtl`,
a `dir="rtl"` wrapper, and `transformTheme={(theme) => ({ ...theme, direction: "rtl" })}`.
LTR uses a separate cache with `[prefixer]`. Portals do not inherit wrapper direction:
pass `slotProps={{ paper: { dir: direction } }}` to Dialog and equivalent MenuProps
to Select. English strings use `<bdi dir="ltr">` to isolate punctuation.
Install these RTL dependencies in your application only. Use distinct storage keys
across applications. Add MUI CssBaseline if your app needs a global reset.

MUI 9 removed some slots used by the original MD3Next source, including Alert
`standardError`, `standardWarning`, `standardInfo`, `standardSuccess`, and ButtonGroup
`groupedOutlined`. The separate `md3-compat.ts` shim only supplies types; these old
slots are ignored at runtime. Pixel parity with MD3Next under its original MUI
version is not guaranteed. Vendor sources are never rewritten to conceal this limitation.

## Liquid Glass materials and references

The [Apple HIG material hierarchy](https://developer.apple.com/design/human-interface-guidelines/materials#Liquid-Glass) informs the design. The [source documentation](apps/docs) includes the family inventory and examples. The [design review](docs/design-review.md) records the reference decisions and browser checks in the reviewed source.

| Role                  | Package treatment                                                                                                                            |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Surfaces and controls | Paper, Card, AppBar, fields, and selection controls follow the glass recipe for their individual MUI slots.                                  |
| Overlays              | Menu, Autocomplete, Popover, Dialog, Drawer, Snackbar, and Tooltip use their own tinted surfaces. MUI manages placement, focus, and portals. |
| Clear                 | Set `data-prismode-glass="clear"` on a standalone Button to add a neutral veil, or place a `GlassSurface` over a controlled backdrop.        |

Standalone Buttons retain separate backdrop, rim, and foreground layers
inspired by the [DALIM LiquidButton reference](https://github.com/dalim-in/dalim/blob/edca0e566a2570cad00d8026200d854356403225/apps/ui/registry/default/ui/button.tsx).
Each visible button can receive a Liquefy control lens and uses capsule
geometry with hover and press motion that respects reduced-motion settings. Ordinary
`contained` and `text` buttons rest on a transparent rim fill, destructive
`contained` retains its error fill, `outlined` uses the theme paper and a
boundary, `tonal` adds a tint, and `elevated` adds a cast shadow. Button groups
keep native MUI joins. The Lab compares the Liquefy button with the previous
DALIM filter at 56 px.

The [Liquefy lens engine](https://github.com/liquefy-ui/liquefy-ui/tree/079981f2710a51af7805966bea3d7d25d8f6da0f)
drives per-slot surface, control, and panel profiles. The browser enables up to
12 visible Liquefy lenses per provider, prioritizes bars and overlays, and
releases offscreen filters.

`GlassSurface` uses an independently implemented rounded-rectangle SDF with
signed displacement encoding and a raster cap of 512 px per side. The original
Appendix A provenance and redistribution terms could not be verified.
`enhanced` adds a subtle veil over the signed corner displacement. The Optics Lab
compares clipped and signed encoding at the same calibrated strength alongside
a blur-only specimen on a matched pattern.

Run `bun run build:core` and `bun run dev` from the repository root. Open
`http://127.0.0.1:3000/` for the docs, **Optics lab** for the
comparison, or **Workbench** for the regression demos. The component catalog
uses direct URLs such as `/components/inputs/button/`.

## Compatibility and accessibility

Targets modern evergreen Chrome/Edge, Firefox and Safari with CSS variables.
Liquid Glass uses SVG backdrop displacement in supported Chromium browsers, and
static glass styling when refraction isn't available. Without backdrop filters,
surfaces remain solid. This is an original web integration, not an Apple-native
material. No CDN or external fonts are required.

Solid fallback rules honor reduced transparency and forced colors; reduced motion
removes surface animations/transitions. Controls retain MUI keyboard behavior and
focus outlines. Check contrast over your actual background and test keyboard,
screen reader, zoom and user preferences before shipping. HCT roles do not ensure
contrast for arbitrary content or custom `sx`. This is a themed subset of MUI,
not complete Material 3 specification conformance or a native Apple engine.

Imports and server rendering require no DOM globals. The documentation site
pre-renders MUI and Emotion styles and restores the saved color mode when it
hydrates. Browser capabilities determine when the optical layers can activate.

## Development

```sh
bun install --frozen-lockfile
bun run build
bun run dev
bun run typecheck
bun run test
bun run format:check
bun run smoke
bun run test:e2e
```

Build the package before opening the documentation or Workbench. Its workspace
dependency resolves the package exports in `dist`. CI installs Chromium. Local E2E requires an existing Playwright
Chromium installation (or `PLAYWRIGHT_CHANNEL=chrome` with installed Chrome).
The smoke check packs and imports the actual archive offline, reusing installed
third-party dependencies. It does not prove a fresh registry dependency install.

Use **Browse components** to open the documentation. It covers 49 families
and recipes and 11 utilities from the [Material UI 9.5.0 component catalog](https://mui.com/material-ui/all-components/).
The [gallery inventory](apps/docs/src/gallery-inventory.ts) defines the index
and demo sections. Number Field, Menubar, and Transfer List use Core components
and native controls. The gallery shares the existing design, seed, mode, and
direction controls. The Docusaurus site is the only application workspace; it outputs
`apps/docs/build` for `https://prismode-ui.qbit.click/` with root base path `/`. Use `bun run test:pages`
to verify the static output and canonical URLs.

See [CONTRIBUTING.md](CONTRIBUTING.md). React/MUI remain upstream dependencies;
Prismode adds themes and surfaces rather than forking a framework.
