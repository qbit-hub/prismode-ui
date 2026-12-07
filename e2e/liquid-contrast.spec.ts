import { writeFile } from "node:fs/promises";
import { expect, test, type Page, type TestInfo } from "@playwright/test";

const fixture = `<!doctype html><meta charset="utf-8"><style>
  body { margin: 0; background: #e9ebee; color: #161d29; }
  .matrix { margin: 14px 22px; }
  .row { display: grid; grid-template-columns: 195px repeat(4, minmax(0, 1fr)); gap: 10px; margin-block-end: 10px; }
  h2 { align-self: center; font: 600 14px system-ui; }
  .swatch { min-height: 86px; padding: 13px; display: grid; align-items: center; }
  .swatch > button { justify-self: center; }
  .content { box-sizing: border-box; padding: 14px; text-align: center; }
  .pattern { background: repeating-linear-gradient(125deg, #fff 0 22px, #6f7988 23px 41px, #101114 42px 59px, #e9c3a1 60px 78px); }
  .overlay.MuiPaper-root { width: 235px; max-width: none; }
  .overlay.drawer .content { margin-block-start: 100px; }
</style><div id="root"></div><script type="module" src="/prismode-ui/__fixtures/liquid-contrast.js"></script>`;

const surfaceBackdrops = ["#ffffff", "#101114", "#6f7988", "#e9c3a1"];
const buttonBackdrops = ["#ffffff", "#000000", "#6f7988", "#e9c3a1"];
const title = (role: string) => role.replaceAll(" ", "-").toLowerCase();

async function setup(page: Page, mode: "light" | "dark", fallback = false) {
  await page.setViewportSize({ width: 1200, height: 950 });
  await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
  await page.route("**/__liquid-contrast?*", (route) =>
    route.fulfill({ contentType: "text/html", body: fixture }),
  );
  if (fallback)
    await page.addInitScript(() => {
      const supports = CSS.supports.bind(CSS);
      CSS.supports = (property: string, value?: string) => {
        if (property.endsWith("backdrop-filter") && value?.startsWith("url("))
          return false;
        return value === undefined
          ? supports(property)
          : supports(property, value);
      };
    });
}

async function measure(
  page: Page,
  selector: string,
  state: string,
  fallbackRole?: string,
) {
  const entries = await page.locator(selector).evaluateAll(
    (labels, role) =>
      labels.map((label) => {
        const swatch = label.closest<HTMLElement>("[data-case]");
        const surface = label.closest(
          ".MuiPaper-root, .MuiButton-root, [data-prismode-glass]",
        )!;
        const { left, top, right, bottom } = label.getBoundingClientRect();
        const { backgroundColor, backdropFilter } = getComputedStyle(surface);
        const foreground = getComputedStyle(label).color;
        return {
          role: swatch?.dataset.case ?? role!,
          backdrop:
            swatch?.dataset.backdrop ??
            new URL(location.href).searchParams.get("backdrop")!,
          bounds: { left, top, right, bottom },
          foreground,
          backgroundColor,
          backdropFilter,
          rimFill: surface.matches("button")
            ? getComputedStyle(surface, "::after").backgroundColor
            : undefined,
        };
      }),
    fallbackRole,
  );
  const hidden = await page.addStyleTag({
    content: `${selector} { visibility: hidden !important; }`,
  });
  const paint = await page.screenshot({ animations: "disabled", scale: "css" });
  await hidden.evaluate((element) => element.parentNode?.removeChild(element));
  return page.evaluate(
    async ({ entries, state, png }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${png}`;
      await image.decode();
      const canvas = document.createElement("canvas");
      canvas.width = image.width;
      canvas.height = image.height;
      const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(image, 0, 0);
      const colors = document.createElement("canvas").getContext("2d")!;
      const luminance = (rgb: number[]) =>
        rgb.reduce((total, byte, i) => {
          const channel = byte / 255;
          const linear =
            channel <= 0.04045
              ? channel / 12.92
              : ((channel + 0.055) / 1.055) ** 2.4;
          return total + linear * [0.2126, 0.7152, 0.0722][i];
        }, 0);
      return entries.map(({ bounds, ...entry }) => {
        colors.fillStyle = entry.foreground;
        colors.fillRect(0, 0, 1, 1);
        const foregroundRgb = [
          ...colors.getImageData(0, 0, 1, 1).data.slice(0, 3),
        ];
        const ink = luminance(foregroundRgb);
        const x = Math.ceil(bounds.left);
        const y = Math.ceil(bounds.top);
        const swatch = ctx.getImageData(
          x,
          y,
          Math.floor(bounds.right) - x,
          Math.floor(bounds.bottom) - y,
        ).data;
        let ratio = Infinity;
        let paintedBackground: number[] = [];
        for (let i = 0; i < swatch.length; i += 4) {
          const rgb = [...swatch.slice(i, i + 3)];
          const background = luminance(rgb);
          const comparison =
            (Math.max(ink, background) + 0.05) /
            (Math.min(ink, background) + 0.05);
          if (comparison < ratio) {
            ratio = comparison;
            paintedBackground = rgb;
          }
        }
        return { ...entry, state, foregroundRgb, paintedBackground, ratio };
      });
    },
    { entries, state, png: paint.toString("base64") },
  );
}

function writeMeasurements(info: TestInfo, rows: unknown) {
  return writeFile(
    info.outputPath("measurements.json"),
    JSON.stringify(rows, null, 2),
  );
}

async function measureTonal(page: Page, info: TestInfo) {
  const ink = '[data-case="Tonal Button"] [data-contrast-ink]';
  const rows = await measure(page, ink, "rest");
  for (const [index, backdrop] of buttonBackdrops.entries()) {
    const selector = `[data-case="Tonal Button"][data-backdrop="${backdrop}"]`;
    const target = page.locator(selector);
    await target.getByRole("button").hover();
    await target.screenshot({
      path: info.outputPath(`tonal-hover-${index}.png`),
      animations: "disabled",
    });
    rows.push(
      ...(await measure(page, `${selector} [data-contrast-ink]`, "hover")),
    );
  }
  return rows;
}

test("light primary Tonal Button meets contrast with the neutral seed", async ({
  page,
}, info) => {
  await setup(page, "light");
  await page.goto("./__liquid-contrast?mode=light&seed=gray");
  await expect(page.getByRole("button", { name: "Tonal action" })).toHaveCount(
    buttonBackdrops.length,
  );
  await page.screenshot({
    path: info.outputPath("matrix.png"),
    animations: "disabled",
  });
  const rows = await measureTonal(page, info);
  await writeMeasurements(info, rows);
  for (const row of rows) {
    expect(new Set(row.foregroundRgb).size).toBe(1);
    expect
      .soft(row.ratio, `#707070 Tonal Button ${row.state} on ${row.backdrop}`)
      .toBeGreaterThanOrEqual(4.5);
  }
});

test("package keyboard focus contrast on light paper and canvas for both seeds", async ({
  page,
}, info) => {
  await setup(page, "light");
  const rows = [];
  for (const seed of ["purple", "gray"]) {
    await page.goto(`./__liquid-contrast?mode=light&seed=${seed}`);
    for (const backdrop of ["paper", "default"]) {
      const target = page.locator(
        `[data-case="Focus"][data-backdrop="${backdrop}"]`,
      );
      const button = target.getByRole("button");
      await button.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(button).toBeFocused();
      await expect(button).toHaveCSS("outline-style", "solid");
      const image = await target.screenshot({
        path: info.outputPath(`focus-${seed}-${backdrop}.png`),
        animations: "disabled",
        scale: "css",
      });
      const row = await target.evaluate(async (stage, png) => {
        const button = stage.querySelector("button")!;
        const rect = button.getBoundingClientRect();
        const area = stage.getBoundingClientRect();
        const { outlineWidth, outlineOffset } = getComputedStyle(button);
        const x = Math.floor(rect.x + rect.width / 2 - area.x);
        const top = Math.round(rect.y - area.y);
        const offset = parseFloat(outlineOffset);
        const width = parseFloat(outlineWidth);
        const bitmap = new Image();
        bitmap.src = `data:image/png;base64,${png}`;
        await bitmap.decode();
        const ctx = document.createElement("canvas").getContext("2d")!;
        ctx.drawImage(bitmap, 0, 0);
        const rgb = (y: number) => [
          ...ctx.getImageData(x, y, 1, 1).data.slice(0, 3),
        ];
        const ring = rgb(Math.floor(top - offset - width / 2));
        const adjacent = [rgb(top - offset - width - 2), rgb(top - 1)];
        const luminance = (pixel: number[]) =>
          pixel.reduce((sum, byte, index) => {
            const channel = byte / 255;
            return (
              sum +
              (channel <= 0.04045
                ? channel / 12.92
                : ((channel + 0.055) / 1.055) ** 2.4) *
                [0.2126, 0.7152, 0.0722][index]
            );
          }, 0);
        const ratio = Math.min(
          ...adjacent.map((pixel) => {
            const [lower, higher] = [luminance(pixel), luminance(ring)].sort(
              (a, b) => a - b,
            );
            return (higher + 0.05) / (lower + 0.05);
          }),
        );
        return { ring, adjacent, ratio };
      }, image.toString("base64"));
      rows.push({
        role: "Standalone Button",
        state: "keyboard focus",
        seed,
        backdrop,
        ...row,
      });
    }
  }
  await writeMeasurements(info, rows);
  for (const row of rows)
    expect
      .soft(row.ratio, `${row.seed} keyboard focus on ${row.backdrop}`)
      .toBeGreaterThanOrEqual(3);
});

for (const mode of ["light", "dark"] as const) {
  for (const fallback of [false, true]) {
    test(`package contrast matrix in ${mode} with ${fallback ? "CSS fallback" : "native optics"}`, async ({
      page,
      browserName,
    }, info) => {
      await setup(page, mode, fallback);
      await page.goto(`./__liquid-contrast?mode=${mode}`);
      const optics = page.locator(
        '[data-pattern="GlassSurface"] [data-prismode-glass]',
      );
      await expect(optics).toBeVisible();
      if (fallback || browserName !== "chromium") {
        await expect(optics).not.toHaveAttribute("data-prismode-sdf", "true");
      } else {
        await expect(optics).toHaveAttribute("data-prismode-sdf", "true");
        await expect(
          page.locator('[data-case="AppBar"]').first().locator("header"),
        ).toHaveCSS("backdrop-filter", /url\(/);
      }
      const effects =
        fallback || browserName !== "chromium"
          ? "CSS fallback"
          : "native optics";
      await page.screenshot({
        path: info.outputPath("matrix.png"),
        animations: "disabled",
      });
      const rows = await measure(
        page,
        '[data-case]:not([data-case="Tonal Button"]) [data-contrast-ink]',
        effects,
      );
      rows.push(...(await measureTonal(page, info)));
      await page.goto(`./__liquid-contrast?mode=${mode}&backed=true`);
      await expect(optics).toBeVisible();
      if (effects === "native optics")
        await expect(optics).toHaveAttribute("data-prismode-sdf", "true");
      await page.screenshot({
        path: info.outputPath("matrix-local-backing.png"),
        animations: "disabled",
      });
      const backed = await measure(
        page,
        '[data-case$="GlassSurface"] [data-contrast-ink]',
        `${effects} with local backing`,
      );
      rows.push(...backed);
      await writeMeasurements(info, rows);
      for (const row of rows) {
        // The GlassSurface contract calls for a controlled backdrop. Retain
        // bare measurements and verify every sample with consumer backing.
        if (
          row.role.endsWith("GlassSurface") &&
          !row.state.endsWith("with local backing") &&
          row.backdrop !== (mode === "dark" ? "#101114" : "#ffffff")
        )
          continue;
        expect
          .soft(
            row.ratio,
            `${mode} ${row.role} ${row.state} on ${row.backdrop}`,
          )
          .toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test(`package contrast on open overlays in ${mode}`, async ({
    page,
  }, info) => {
    await setup(page, mode);
    const rows: Awaited<ReturnType<typeof measure>> = [];
    for (const role of [
      "Dialog",
      "Dialog without scrim",
      "Temporary Drawer",
      "Docked Drawer",
    ]) {
      for (const backdrop of surfaceBackdrops) {
        const query = new URLSearchParams({ mode, backdrop, overlay: role });
        await page.goto(`./__liquid-contrast?${query}`);
        await expect(page.locator(".overlay")).toBeVisible();
        await expect(page.locator(".overlay")).toHaveCSS("opacity", "1");
        await page.screenshot({
          path: info.outputPath(`${title(role)}-${backdrop.slice(1)}.png`),
          animations: "disabled",
        });
        rows.push(
          ...(await measure(
            page,
            ".overlay [data-contrast-ink]",
            "open",
            role,
          )),
        );
      }
    }
    await writeMeasurements(info, rows);
    for (const row of rows) {
      expect
        .soft(row.ratio, `${mode} ${row.role} ${row.state} on ${row.backdrop}`)
        .toBeGreaterThanOrEqual(4.5);
    }
  });
}
