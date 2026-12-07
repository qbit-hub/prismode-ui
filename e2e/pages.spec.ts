import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { build } from "vite";
import { withDocsConsumer } from "../scripts/docs-example-consumer";
import {
  categories,
  families,
  navigation,
} from "../apps/docs/src/docs-registry";

test("Pages pre-renders the complete catalog and publishes canonical sitemap URLs", async ({
  request,
}) => {
  const sitemap = await (await request.get("./sitemap.xml")).text();
  const cname = await request.get("./CNAME");
  expect(cname.status()).toBe(200);
  expect(await cname.text()).toBe("prismode-ui.qbit.click\n");
  for (const { path } of [...navigation, ...families]) {
    expect(sitemap).toContain(`https://prismode-ui.qbit.click${path}`);
  }
  const responses = await Promise.all(
    [...categories, ...families].map(async ({ path, label }) => {
      const response = await request.get(`.${path}`);
      return {
        path,
        label,
        status: response.status(),
        html: await response.text(),
      };
    }),
  );
  for (const { path, label, status, html } of responses) {
    expect(status, path).toBe(200);
    expect(html, path).toContain(`<h1>${label}</h1>`);
    if (families.some((family) => family.path === path)) {
      expect(html, path).toContain('data-emotion="prismode ');
    }
  }
});

test("Pages serves assets and refreshable component URLs without rewrites", async ({
  page,
  request,
}) => {
  const failures: string[] = [];
  const assets = new Set<string>();
  page.on("pageerror", (error) => failures.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /hydration|did not match/i.test(message.text())
    )
      failures.push(message.text());
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (url.hostname !== "127.0.0.1") return;
    if (response.status() >= 400)
      failures.push(`${response.status()} ${url.pathname}`);
    if (/\.(js|css|png)$/.test(url.pathname)) assets.add(url.pathname);
  });
  await page.goto("./components/layout/image-list/");
  await expect(
    page.getByRole("heading", { name: "Image List", exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Select Inlet print" }),
  ).toBeVisible();
  for (const image of await page.getByRole("main").getByRole("img").all()) {
    await expect
      .poll(() =>
        image.evaluate((element) => (element as HTMLImageElement).naturalWidth),
      )
      .toBe(160);
  }
  expect([...assets].every((path) => path.startsWith("/assets/"))).toBe(true);
  for (const type of [".css", ".js", ".png"])
    expect([...assets].some((path) => path.endsWith(type))).toBe(true);
  expect((await request.get("/components/layout/image-list/")).status()).toBe(
    200,
  );
  expect((await request.get("/assets/missing.js")).status()).toBe(404);
  expect(failures).toEqual([]);
});

test("Pages restores persisted dark mode before showing the interactive page", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" ||
      /hydration|did not match/i.test(message.text())
    )
      errors.push(message.text());
  });
  await page.emulateMedia({ colorScheme: "light" });
  await page.addInitScript(() => localStorage.setItem("prismode-mode", "dark"));
  let releaseScripts!: () => void;
  const scriptsReady = new Promise<void>((resolve) => {
    releaseScripts = resolve;
  });
  await page.route("**/assets/js/*.js", async (route) => {
    await scriptsReady;
    await route.continue();
  });
  const root = page.locator("html");
  const main = page.getByRole("main", { includeHidden: true });
  try {
    await page.goto("./components/inputs/button/", { waitUntil: "commit" });
    await expect(root).toHaveAttribute("data-prismode-boot", "dark");
    await expect(page.locator("body")).toHaveCSS(
      "background-color",
      "rgb(16, 21, 30)",
    );
    await expect(main).toHaveCSS("visibility", "hidden");
  } finally {
    releaseScripts();
  }
  await expect(root).toHaveAttribute("data-theme", "dark");
  await expect(root).not.toHaveAttribute("data-prismode-boot");
  await page.getByRole("button", { name: "Shift backdrop" }).click();
  expect(errors).toEqual([]);
});

test("Pages renders canonical MUI links after the Apple HIG reference", async ({
  page,
}) => {
  for (const [path, href, label] of [
    ["data-display/icons", "/icons/", "MUI documentation"],
    ["data-display/material-icons", "/material-icons/", "MUI documentation"],
    ["navigation/link", "/react-link/", "MUI documentation"],
    ["utilities/transitions", "/transitions/", "MUI documentation"],
    ["inputs/number-field", "/react-number-field/", "MUI recipe"],
    ["inputs/transfer-list", "/react-transfer-list/", "MUI recipe"],
    ["navigation/menubar", "/react-menubar/", "MUI recipe"],
  ]) {
    await page.goto(`./components/${path}/`);
    await expect(
      page.getByRole("link", { name: label, exact: true }),
    ).toHaveAttribute("href", `https://mui.com/material-ui${href}`);
    await expect(
      page.locator("article a[href^='https://developer.apple.com'] + a"),
    ).toHaveText(label);
  }
});

async function copyExample(page: Page, path: string, fallback = false) {
  await page.goto(`./components/${path}/`);
  if (fallback) {
    await page.evaluate(() =>
      Object.defineProperty(navigator.clipboard, "writeText", {
        value: () => Promise.reject(new Error("Clipboard unavailable")),
      }),
    );
  }
  await page.getByText("Example source", { exact: true }).click();
  await page.getByRole("button", { name: "Copy code" }).click();
  await expect(
    page.getByText(fallback ? "Selected. Use your copy shortcut." : "Copied", {
      exact: true,
    }),
  ).toBeVisible();
  const code = await page.evaluate((selected) => {
    if (selected) return window.getSelection()?.toString();
    return navigator.clipboard.readText();
  }, fallback);
  const source = await page.getByLabel("Source code").textContent();
  if (code === undefined) throw new Error("Expected copied example code");
  // Windows Chromium can return CRLF from the native clipboard.
  expect(code.replace(/\r\n/g, "\n")).toBe(source?.replace(/\r\n/g, "\n"));
  return code;
}

async function expectEmbeddedImages(images: Locator) {
  await expect(images).toHaveCount(4);
  for (const image of await images.all()) {
    await expect(image).toBeVisible();
    await expect(image).toHaveAttribute("src", /^data:image\/png;base64,/);
    await expect
      .poll(() =>
        image.evaluate((element: HTMLImageElement) => [
          element.naturalWidth,
          element.naturalHeight,
        ]),
      )
      .toEqual([160, 120]);
  }
}

test("copied Pages examples run and interact in a clean consumer", async ({
  context,
  page,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const appBarSource = await copyExample(page, "surfaces/app-bar");
  const imageList = await copyExample(page, "layout/image-list");
  const button = await copyExample(page, "inputs/button", true);

  await withDocsConsumer(async (root) => {
    expect(existsSync(join(root, "gallery-images"))).toBe(false);
    writeFileSync(join(root, "AppBar.tsx"), appBarSource);
    writeFileSync(join(root, "ImageList.tsx"), imageList);
    writeFileSync(join(root, "Button.tsx"), button);
    writeFileSync(
      join(root, "index.html"),
      '<!doctype html><div id="root"></div><script type="module" src="/main.tsx"></script>',
    );
    writeFileSync(
      join(root, "main.tsx"),
      `import { createRoot } from "react-dom/client";
import { PrismodeProvider } from "@qbit.click/prismode-ui";
import AppBar from "./AppBar";
import ImageList from "./ImageList";
import Button from "./Button";

createRoot(document.getElementById("root")!).render(
  <PrismodeProvider initialDesignSystem="liquidGlass" initialMode="system">
    <AppBar direction="ltr" />
    <ImageList />
    <Button />
  </PrismodeProvider>,
);`,
    );

    // Serve only the clean app's build output on a separate origin. An asset
    // reference back to the gallery or Pages must fail in this consumer.
    const result = await build({
      configFile: false,
      root,
      publicDir: false,
      esbuild: { jsx: "automatic" },
      build: { write: false },
    });
    const bundle = Array.isArray(result) ? result[0] : result;
    if (!("output" in bundle)) throw new Error("Expected a consumer bundle");
    const files = new Map(
      bundle.output.map((item) => [`/${item.fileName}`, item]),
    );
    const origin = "http://consumer.test";
    const failures: string[] = [];
    page.on("pageerror", (error) => failures.push(error.message));
    await page.route("**/*", async (route) => {
      const url = new URL(route.request().url());
      const file = url.origin === origin && files.get(url.pathname);
      if (!file) {
        failures.push(url.href);
        return route.abort();
      }
      if (file.type === "chunk")
        return route.fulfill({
          contentType: "text/javascript",
          body: file.code,
        });
      return route.fulfill({
        contentType: "text/html",
        body: String(file.source),
      });
    });
    await page.goto(`${origin}/index.html`);

    const trailRoutes = page.getByRole("region", {
      name: "Scrollable trail routes",
    });
    await expectEmbeddedImages(trailRoutes.locator("img"));
    await page.getByRole("button", { name: "Easy routes" }).click();
    await expect(trailRoutes.getByRole("listitem")).toHaveCount(2);
    await page.getByRole("button", { name: "Easy routes" }).click();
    await page.getByRole("button", { name: "Trail options" }).click();
    await page.getByRole("menuitem", { name: "Shortest first" }).click();
    await expect(trailRoutes.getByRole("listitem").nth(1)).toContainText(
      "Juniper Inlet",
    );

    const prints = page.getByRole("list", { name: "Landscape prints" });
    await prints.scrollIntoViewIfNeeded();
    await expectEmbeddedImages(prints.getByRole("img"));
    const inlet = page.getByRole("button", { name: "Select Inlet print" });
    await inlet.press("Enter");
    await expect(inlet).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Selected print: Inlet")).toBeVisible();

    await page.getByRole("button", { name: "Save copy" }).click();
    await expect(
      page.getByRole("button", { name: "Saved", exact: true }),
    ).toBeVisible();
    expect(failures).toEqual([]);
  });
});

test("Pages preserves legacy links, mobile keyboard navigation, search and history", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("./#component-index");
  await expect(
    page.getByRole("heading", { level: 1, name: "Components" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Skip to content" }).press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  await page.getByRole("button", { name: "Menu", exact: true }).press("Enter");
  const navigation = page.getByRole("navigation", { name: "Documentation" });
  await navigation
    .getByRole("link", { name: "Inputs", exact: true })
    .press("Enter");
  await expect(
    page.getByRole("heading", { level: 1, name: "Inputs" }),
  ).toBeVisible();
  await expect(navigation).toBeHidden();
  const search = page.getByRole("searchbox", { name: "Search documentation" });
  await search.fill("unfindable family");
  await expect(page.getByRole("status")).toContainText("No results");
  await search.fill("Switch");
  await search.press("ArrowDown");
  const link = page
    .getByRole("list", { name: "Search results" })
    .getByRole("link", { name: "Switch", exact: true });
  await expect(link).toBeFocused();
  await link.press("Enter");
  await expect(page).toHaveURL(/\/components\/inputs\/switch\/$/);
  await expect(page.getByRole("switch", { name: "Enabled off" })).toBeVisible();
  await page.goBack();
  await expect(
    page.getByRole("heading", { level: 1, name: "Inputs" }),
  ).toBeVisible();
  await page.goForward();
  await expect(
    page.getByRole("heading", { level: 1, name: "Switch" }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  await page.goto("./?optics=dark");
  await expect(
    page.getByRole("heading", { name: "Liquid Glass comparison" }),
  ).toBeVisible();
  await expect(page.getByTestId("blur-stage")).toBeVisible();
  await page.getByRole("link", { name: "Documentation", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(
    page.getByRole("heading", { name: "Prismode UI" }),
  ).toBeVisible();
});
