import { expect, test, type Page } from "@playwright/test";
import { familyId, galleryInventory } from "../apps/docs/src/gallery-inventory";

async function choose(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  const listbox = page.getByRole("listbox", { name: label, exact: true });
  await listbox.getByRole("option", { name: value, exact: true }).click();
  await expect(listbox).toBeHidden();
}

test("the Core inventory has a rendered demo and a working index entry for every family", async ({
  page,
}, info) => {
  test.setTimeout(45_000);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./workbench/");
  await page.getByRole("link", { name: "Browse Core components" }).click();
  await expect(page).toHaveURL(/#component-index$/);
  const index = page.getByRole("navigation", { name: "Component index" });
  const gallery = page.getByRole("region", {
    name: "Material UI Core gallery",
  });
  await expect(gallery.getByRole("article")).toHaveCount(60);
  for (const { label, families } of galleryInventory) {
    const category = gallery.getByRole("region", { name: label, exact: true });
    await expect(category.getByRole("article")).toHaveCount(families.length);
    for (const family of families) {
      const target = familyId(family);
      await expect(
        index.getByRole("link", { name: family, exact: true }),
      ).toHaveAttribute("href", `#${target}`);
      const demo = category.getByRole("article", { name: family, exact: true });
      await expect(demo).toBeVisible();
      await expect(demo).toHaveAttribute("id", target);
      expect(
        await demo.evaluate((element) => element.childElementCount),
      ).toBeGreaterThan(1);
    }
  }
  await index.getByRole("link", { name: "Switch", exact: true }).click();
  await expect(page).toHaveURL(/#core-switch$/);
  await expect(
    gallery.getByRole("article", { name: "Switch", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.screenshot({ path: info.outputPath("gallery-mobile.png") });
});

test("gallery inputs, keyboard overlays, and navigation stay interactive across themes", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("./workbench/");
  const gallery = page.getByRole("region", {
    name: "Material UI Core gallery",
  });
  const demo = (name: string) =>
    gallery.getByRole("article", { name, exact: true });
  const note = demo("Text Field").getByRole("textbox", {
    name: "Gallery note",
  });
  const accent = demo("Autocomplete").getByRole("combobox", {
    name: "Accent color",
  });
  await note.fill("Keep my gallery work");
  await accent.fill("Ind");
  await accent.press("ArrowDown");
  await accent.press("Enter");
  await expect(accent).toHaveValue("Indigo");

  const summary = demo("Tabs").getByRole("tab", { name: "Summary" });
  await summary.press("ArrowRight");
  const history = demo("Tabs").getByRole("tab", { name: "History" });
  await expect(history).toBeFocused();
  await expect(history).toHaveAttribute("aria-selected", "true");

  const dialogTrigger = demo("Dialog").getByRole("button", {
    name: "Review draft",
  });
  await dialogTrigger.press("Enter");
  const dialog = page.getByRole("dialog", { name: "Review draft" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    dialog.getByRole("button", { name: "Close review" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(dialogTrigger).toBeFocused();

  const keepNode = await note.elementHandle();
  await choose(page, "Design system", "Liquid Glass");
  await choose(page, "Color mode", "Dark");
  await page.getByLabel("Seed color").fill("#0088ff");
  await choose(page, "Direction", "RTL");
  await expect(note).toHaveValue("Keep my gallery work");
  expect(
    await note.evaluate((element, previous) => element === previous, keepNode),
  ).toBe(true);
  await expect(accent).toHaveValue("Indigo");
  await expect(history).toHaveAttribute("aria-selected", "true");

  const drawerTrigger = demo("Drawer").getByRole("button", {
    name: "Open sample drawer",
  });
  await drawerTrigger.press("Enter");
  const drawer = page.getByRole("dialog", { name: "Sample navigation" });
  await expect(drawer).toHaveCSS("direction", "rtl");
  await page.keyboard.press("Tab");
  await expect(
    drawer.getByRole("link", { name: "Go to Accordion" }),
  ).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(
    drawer.getByRole("button", { name: "Close sample drawer" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(drawer).toBeHidden();
  await expect(drawerTrigger).toBeFocused();

  const file = demo("Menubar").getByRole("menuitem", { name: "File" });
  await file.press("ArrowLeft");
  const view = demo("Menubar").getByRole("menuitem", { name: "View" });
  await expect(view).toBeFocused();
  await view.press("ArrowDown");
  const action = page
    .getByRole("menu")
    .getByRole("menuitem", { name: "Show outline" });
  await expect(action).toBeFocused();
  await action.press("Enter");
  await expect(demo("Menubar").getByText("Show outline")).toBeVisible();
  await expect(view).toBeFocused();

  const popoverTrigger = demo("Popover").getByRole("button", {
    name: "Open anchored note",
  });
  await popoverTrigger.press("Enter");
  const popover = page.getByRole("dialog", { name: "Anchored note" });
  await expect(popover).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    popover.getByRole("button", { name: "Close anchored note" }),
  ).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(popover).toBeHidden();
  await expect(popoverTrigger).toBeFocused();

  const help = demo("Tooltip").getByRole("button", { name: "Preview help" });
  await help.press("Tab");
  await page.keyboard.press("Shift+Tab");
  await expect(help).toBeFocused();
  await expect(page.getByRole("tooltip")).toHaveText(
    "Preview changes before publishing.",
  );
  await page.keyboard.press("Escape");
  await expect(page.getByRole("tooltip")).toBeHidden();

  await demo("Snackbar")
    .getByRole("button", { name: "Archive sample" })
    .press("Enter");
  await page.keyboard.press("Tab");
  const undo = demo("Snackbar").getByRole("button", { name: "Undo archive" });
  await expect(undo).toBeFocused();
  await undo.press("Enter");
  await expect(undo).toBeHidden();
  expect(errors).toEqual([]);
});

test("gallery utilities and local fixtures run on request", async ({
  page,
}) => {
  await page.goto("./workbench/");
  const demo = (name: string) =>
    page.getByRole("article", { name, exact: true });
  await demo("InitColorSchemeScript")
    .getByRole("button", { name: "Try dark" })
    .click();
  const frame = page.frameLocator(
    'iframe[title="Initial color scheme preview"]',
  );
  await expect(frame.locator("html")).toHaveAttribute(
    "data-preview-scheme",
    "dark",
  );
  await demo("InitColorSchemeScript")
    .getByRole("button", { name: "Try light" })
    .click();
  await expect(frame.locator("html")).toHaveAttribute(
    "data-preview-scheme",
    "light",
  );
  await expect(page.locator("html")).not.toHaveAttribute("data-preview-scheme");
  await demo("Image List")
    .getByRole("button", { name: "Select Inlet print" })
    .click();
  await expect(
    demo("Image List").getByText("Selected print: Inlet"),
  ).toBeVisible();
  await expect
    .poll(() =>
      demo("Image List")
        .getByRole("img", { name: "Inlet" })
        .evaluate((image) => (image as HTMLImageElement).naturalWidth),
    )
    .toBe(160);
});
