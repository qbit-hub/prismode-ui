import {
  familyId,
  galleryInventory,
  type GalleryFamily,
} from "./gallery-inventory";
import { materialCoverage } from "./material-coverage";

export const guidePages = [
  {
    id: "getting-started",
    label: "Getting started",
    keywords: "install npm bun provider peer dependencies setup",
  },
  {
    id: "foundations",
    label: "Material foundations",
    keywords: "apple liquid glass regular clear content tokens toggle motion",
  },
  {
    id: "integration",
    label: "Theming and integration",
    keywords:
      "dark light system seed HCT RTL CSS SSR portal accessibility override fallback",
  },
  {
    id: "api",
    label: "API reference",
    keywords:
      "PrismodeProvider usePrismode createPrismodeTheme GlassSurface generateColorTokens generateAllTokens md3-next exports",
  },
  {
    id: "project",
    label: "Project and contribution",
    keywords:
      "support issues github license notices Pages workflow rollback contribution tests",
  },
] as const;
export type GuideId = (typeof guidePages)[number]["id"];
export type CategoryId = (typeof galleryInventory)[number]["id"];
export const categories = galleryInventory.map((entry) => ({
  ...entry,
  path: `/components/${entry.id}/`,
}));

const targetedEvidence: Partial<Record<GalleryFamily, string>> = {
  "App Bar":
    "docs.spec.ts / pages.spec.ts · scrolling, overflow and copied example",
  Menu: "glass-menus.spec.ts / docs.spec.ts · anchoring, keyboard and focus return",
  Popover: "gallery.spec.ts · RTL keyboard open and focus restoration",
  Dialog: "gallery.spec.ts / docs.spec.ts · Tab, Escape and focus return",
  Drawer: "gallery.spec.ts · RTL focus, Tab and Escape",
  Switch:
    "material3-switch.spec.ts / docs.spec.ts · sizes, states and geometry",
  Slider: "docs.spec.ts · focus and range keyboard adjustment",
  "Button Group": "docs.spec.ts · joined groups and selected action",
  Button:
    "workbench.spec.ts / optics.spec.ts · variants, real displacement and fallback",
  Autocomplete:
    "gallery.spec.ts / docs.spec.ts · keyboard and popup positioning",
  Tabs: "gallery.spec.ts / docs.spec.ts · keyboard and state retention",
  "Image List":
    "gallery.spec.ts / pages.spec.ts · images and copied example selection",
  InitColorSchemeScript:
    "gallery.spec.ts · light/dark prepaint in an isolated frame",
  Snackbar: "gallery.spec.ts · keyboard Undo",
  Tooltip: "gallery.spec.ts · focus and Escape",
};

export const families = categories.flatMap(({ id, families }) =>
  families.map((family) => {
    const [
      role,
      source,
      pattern,
      slots,
      decision,
      states,
      behavior,
      muiPath,
      muiRecipe,
    ] = materialCoverage[family];
    const slug = familyId(family).slice("core-".length);
    return {
      label: family,
      category: id,
      slug,
      path: `/components/${id}/${slug}/`,
      role,
      pattern,
      slots,
      decision,
      states,
      behavior,
      apple: `https://developer.apple.com/design/human-interface-guidelines/${source}`,
      mui: `https://mui.com${muiPath}`,
      muiRecipe,
      evidence:
        targetedEvidence[family] ??
        "docs-registry.test.ts / gallery.spec.ts · source parity and rendered example",
    };
  }),
);
export type FamilyEntry = (typeof families)[number];

export const navigation = [
  {
    path: "/",
    label: "Overview",
    keywords: "home realistic toolbar introduction",
  },
  ...guidePages.map((item) => ({ ...item, path: `/${item.id}/` })),
  {
    path: "/components/",
    label: "Components",
    keywords: "index gallery all families",
  },
  ...categories.map((item) => ({ ...item, keywords: item.families.join(" ") })),
  {
    path: "/optics-lab/",
    label: "Optics lab",
    keywords: "displacement SDF DALIM optics comparison blur",
  },
  {
    path: "/workbench/",
    label: "Workbench",
    keywords: "development playground testing seed direction variants",
  },
];

export function searchDocs(query: string) {
  const needles = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  if (!needles.length) return [];
  return [
    ...families.map((item) => ({
      ...item,
      keywords: `${item.role} ${item.states} ${item.slots}`,
    })),
    ...navigation,
  ]
    .filter((item) =>
      needles.every((word) =>
        `${item.label} ${item.keywords}`.toLowerCase().includes(word),
      ),
    )
    .sort(
      (a, b) =>
        Number(b.label.toLowerCase().startsWith(needles.join(" "))) -
        Number(a.label.toLowerCase().startsWith(needles.join(" "))),
    );
}

export type DemoMap = Partial<
  Record<
    GalleryFamily,
    React.ComponentType<import("./gallery-inventory").GalleryDemoProps>
  >
>;
