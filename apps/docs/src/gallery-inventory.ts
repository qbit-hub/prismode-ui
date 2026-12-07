// Families in the Material UI 9.5.0 catalog, including recipes built from Core.
export const galleryInventory = [
  {
    id: "inputs",
    label: "Inputs",
    families: [
      "Autocomplete",
      "Button",
      "Button Group",
      "Checkbox",
      "Floating Action Button",
      "Number Field",
      "Radio Group",
      "Rating",
      "Select",
      "Slider",
      "Switch",
      "Text Field",
      "Transfer List",
      "Toggle Button",
    ],
  },
  {
    id: "data-display",
    label: "Data display",
    families: [
      "Avatar",
      "Badge",
      "Chip",
      "Divider",
      "Icons",
      "Material Icons",
      "List",
      "Table",
      "Tooltip",
      "Typography",
    ],
  },
  {
    id: "feedback",
    label: "Feedback",
    families: [
      "Alert",
      "Backdrop",
      "Dialog",
      "Progress",
      "Skeleton",
      "Snackbar",
    ],
  },
  {
    id: "surfaces",
    label: "Surfaces",
    families: ["Accordion", "App Bar", "Card", "Paper"],
  },
  {
    id: "navigation",
    label: "Navigation",
    families: [
      "Bottom Navigation",
      "Breadcrumbs",
      "Drawer",
      "Link",
      "Menu",
      "Menubar",
      "Pagination",
      "Speed Dial",
      "Stepper",
      "Tabs",
    ],
  },
  {
    id: "layout",
    label: "Layout",
    families: ["Box", "Container", "Grid", "Stack", "Image List"],
  },
  {
    id: "utilities",
    label: "Utilities",
    families: [
      "Click-Away Listener",
      "CSS Baseline",
      "InitColorSchemeScript",
      "Modal",
      "No SSR",
      "Popover",
      "Popper",
      "Portal",
      "Textarea Autosize",
      "Transitions",
      "useMediaQuery",
    ],
  },
] as const;

export type GalleryFamily =
  (typeof galleryInventory)[number]["families"][number];
export type GalleryDemoProps = { direction: "ltr" | "rtl" };

export function familyId(family: GalleryFamily) {
  return "core-" + family.toLowerCase().replaceAll(" ", "-");
}
