import { expect, test, type Locator } from "@playwright/test";

const consumer =
  '<!doctype html><html lang="en"><meta charset="utf-8"><title>Prismode button consumer</title>' +
  `<style>
    main { display: grid; grid-template-columns: repeat(3, 220px); gap: 8px; margin-top: 16px; }
    .stage {
      display: grid; place-items: center; height: 78px;
      background: repeating-linear-gradient(28deg, #10141d 0 13px, #f3e6ca 13px 27px, #7962ca 27px 40px, #b9eef4 40px 56px);
    }
    .stage.flat { background: #f2f2f2; }
    @media (prefers-color-scheme: dark) { .stage.flat { background: #191919; } }
  </style>
  <div id="root"></div>
  <script type="module" src="/__fixtures/package-buttons.js"></script></html>`;

function paint(button: Locator, pseudo?: "::before" | "::after") {
  return button.evaluate((element, pseudo) => {
    const css = getComputedStyle(element, pseudo);
    return {
      backdrop:
        css.backdropFilter ||
        css.getPropertyValue("-webkit-backdrop-filter") ||
        "none",
      background: css.backgroundColor,
      image: css.backgroundImage,
      radius: css.borderRadius,
      shadow: css.boxShadow,
      display: css.display,
    };
  }, pseudo);
}

async function measurePixels(
  button: Locator,
  captures: Buffer[],
  sample: "displacement" | "transmission",
) {
  return button.evaluate(
    async (_, { captures, sample }) => {
      async function pixels(png: string) {
        const image = new Image();
        image.src = `data:image/png;base64,${png}`;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        return context.getImageData(0, 0, image.width, image.height);
      }
      const [first, second] = await Promise.all(captures.map(pixels));
      const { width, height, data } = first;
      const offset = (x: number, y: number) => (y * width + x) * 4;
      if (width !== second.width || height !== second.height)
        throw new Error("Button size changed between captures");
      // Sample the center for transmission so border and rim changes cannot pass.
      const insetX = sample === "transmission" ? Math.ceil(width * 0.15) : 5;
      const insetY = sample === "transmission" ? Math.ceil(height * 0.28) : 5;
      const threshold = sample === "transmission" ? 8 : 5;
      let changed = 0;
      for (let y = insetY; y < height - insetY; y++) {
        for (let x = insetX; x < width - insetX; x++) {
          const i = offset(x, y);
          if (
            Math.max(
              Math.abs(data[i] - second.data[i]),
              Math.abs(data[i + 1] - second.data[i + 1]),
              Math.abs(data[i + 2] - second.data[i + 2]),
            ) >= threshold
          ) {
            changed++;
          }
        }
      }
      return changed / ((width - 2 * insetX) * (height - 2 * insetY));
    },
    { captures: captures.map((png) => png.toString("base64")), sample },
  );
}

const capture = (button: Locator) => button.screenshot({ scale: "css" });

async function sampleTransform(button: Locator, duration: number) {
  return button.evaluate(async (element, duration) => {
    const samples: Array<{
      scaleX: number;
      scaleY: number;
      translateY: number;
    }> = [];
    await new Promise<void>((resolve) => {
      const started = performance.now();
      const sample = (now: number) => {
        const value = getComputedStyle(element).transform;
        const matrix =
          value === "none"
            ? new DOMMatrixReadOnly()
            : new DOMMatrixReadOnly(value);
        samples.push({
          scaleX: Math.hypot(matrix.a, matrix.b),
          scaleY: Math.hypot(matrix.c, matrix.d),
          translateY: matrix.m42,
        });
        if (now - started >= duration) resolve();
        else requestAnimationFrame(sample);
      };
      requestAnimationFrame(sample);
    });
    return samples;
  }, duration);
}

function shadowLayers(shadow: string) {
  return shadow.split(/,(?![^()]*\))/).map((layer) => layer.trim());
}

for (const mode of ["light", "dark"] as const) {
  for (const [viewportName, viewport] of [
    ["desktop", { width: 1200, height: 760 }],
    ["tablet", { width: 768, height: 1024 }],
    ["mobile", { width: 375, height: 812 }],
  ] as const) {
    test(`standalone buttons share capsule geometry and elastic interaction in ${mode} on ${viewportName}`, async ({
      page,
    }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({
        reducedMotion: "no-preference",
        colorScheme: mode,
      });
      await page.route("**/__package-buttons?*", (route) =>
        route.fulfill({ contentType: "text/html", body: consumer }),
      );
      await page.goto(`./__package-buttons?mode=${mode}`);
      await page.getByLabel("Design").selectOption("liquidGlass");
      const save = page.getByRole("button", {
        name: "Save draft",
        exact: true,
      });
      const radii = await save.evaluate((element) => [
        getComputedStyle(element).borderTopLeftRadius,
        getComputedStyle(element, "::before").borderTopLeftRadius,
        getComputedStyle(element, "::after").borderTopLeftRadius,
      ]);
      expect(radii).toEqual(["999px", "999px", "999px"]);

      await page.mouse.move(0, 0);
      await expect(save).toHaveCSS("transform", "none");
      await save.hover();
      const hoverEasing = await save.evaluate(
        (element) => getComputedStyle(element).transitionTimingFunction,
      );
      // The easing curve itself guarantees overshoot; RAF sampling may miss
      // its sub-frame peak and observe only the settled target.
      expect(hoverEasing).toMatch(
        /cubic-bezier\(\s*0?\.2,\s*1\.35,\s*0?\.35,\s*1\s*\)/,
      );
      const hover = await sampleTransform(save, 480);
      const hoverPeak = Math.max(...hover.map((sample) => sample.scaleX));
      expect(hoverPeak).toBeGreaterThanOrEqual(1.035);
      expect(hoverPeak).toBeLessThan(1.04);
      expect(hover.at(-1)!.scaleX).toBeCloseTo(1.035, 3);
      expect(hover.at(-1)!.translateY).toBeCloseTo(-1, 2);

      await page.mouse.down();
      const pressed = await sampleTransform(save, 130);
      expect(pressed.at(-1)!.scaleX).toBeCloseTo(0.975, 3);
      expect(pressed.at(-1)!.scaleY).toBeCloseTo(0.94, 3);

      await page.mouse.up();
      const released = await sampleTransform(save, 480);
      const releasePeak = Math.max(...released.map((sample) => sample.scaleX));
      expect(releasePeak).toBeGreaterThanOrEqual(1.035);
      expect(releasePeak).toBeLessThan(1.04);
      expect(released.at(-1)!.scaleX).toBeCloseTo(1.035, 3);

      await page.mouse.move(0, 0);
      const rest = await sampleTransform(save, 360);
      expect(rest.at(-1)!.scaleX).toBeCloseTo(1, 3);
      expect(rest.at(-1)!.scaleY).toBeCloseTo(1, 3);

      await page.emulateMedia({ reducedMotion: "reduce", colorScheme: mode });
      await save.hover();
      await expect(save).toHaveCSS("transform", "none");
      await expect(save).toHaveCSS("transition-duration", "0s");
    });
  }
}

for (const mode of ["light", "dark"] as const) {
  test(`Clear buttons retain native loading paint and placement in ${mode}`, async ({
    page,
  }, info) => {
    await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
    await page.route("**/__package-buttons?*", (route) =>
      route.fulfill({ contentType: "text/html", body: consumer }),
    );
    await page.goto(`./__package-buttons?mode=${mode}`);
    await page.getByLabel("Design").selectOption("liquidGlass");
    await page.getByLabel("Change seed").fill("#707070");
    await expect(page.getByLabel("Seed", { exact: true })).toHaveText(
      "#707070",
    );

    const states = [
      ["center", "Saving"],
      ["start", "Saving at start"],
      ["end", "Saving at end"],
    ] as const;
    for (const [position, name] of states) {
      const target = page.getByRole("button", { name, exact: true });
      await expect(
        target.getByRole("progressbar", { name, exact: true }),
      ).toBeVisible();
      await target.locator("..").screenshot({
        path: info.outputPath(`${position}-loading.png`),
        animations: "disabled",
      });
    }

    const transparent = "rgba(0, 0, 0, 0)";
    for (const [position, name] of states) {
      const target = page.getByRole("button", { name, exact: true });
      const progress = target.getByRole("progressbar", { name, exact: true });
      await expect(target).toBeDisabled();
      await expect(target).toHaveText(name);
      await expect(target).toHaveAccessibleName(name);
      expect((await paint(target, "::before")).backdrop).toBe("none");
      await expect(progress).not.toHaveCSS("color", transparent);
      await expect(progress.locator("circle")).not.toHaveCSS(
        "stroke",
        transparent,
      );

      const { button, label } = await target.evaluate((element, name) => {
        // Measure the direct text node whose paint inherits the button color.
        const text = Array.from(element.childNodes).find(
          (node) =>
            node.nodeType === Node.TEXT_NODE &&
            node.textContent?.trim() === name,
        );
        if (!text) throw new Error(`Missing button label ${name}`);
        const range = document.createRange();
        range.selectNodeContents(text);
        return {
          button: element.getBoundingClientRect().toJSON(),
          label: range.getBoundingClientRect().toJSON(),
        };
      }, name);
      const spinner = (await progress.boundingBox())!;
      expect(
        Math.abs(
          spinner.y + spinner.height / 2 - (button.y + button.height / 2),
        ),
      ).toBeLessThanOrEqual(1);
      if (position === "center") {
        await expect(target).toHaveCSS("color", transparent);
        expect(
          Math.abs(
            spinner.x + spinner.width / 2 - (button.x + button.width / 2),
          ),
        ).toBeLessThanOrEqual(1);
      } else {
        await expect(target).not.toHaveCSS("color", transparent);
        if (position === "start") {
          expect(spinner.x).toBeGreaterThan(button.x);
          expect(spinner.x + spinner.width).toBeLessThanOrEqual(label.left);
        } else {
          expect(spinner.x).toBeGreaterThanOrEqual(label.right);
          expect(spinner.x + spinner.width).toBeLessThan(button.right);
        }
      }
    }
    const tonal = page.getByRole("button", {
      name: "Saving tonal",
      exact: true,
    });
    await expect(tonal).toHaveCSS("color", transparent);
    await expect(
      tonal.getByRole("progressbar", { name: "Saving tonal" }),
    ).toBeVisible();
    await page.emulateMedia({ forcedColors: "active" });
    if (
      await page.evaluate(() => matchMedia("(forced-colors: active)").matches)
    ) {
      const center = page.getByRole("button", { name: "Saving", exact: true });
      for (const target of [center, tonal]) {
        const progress = target.getByRole("progressbar");
        await expect(target).toHaveCSS("color", transparent);
        await expect(progress).toBeVisible();
        await expect(progress.locator("circle")).not.toHaveCSS(
          "stroke",
          transparent,
        );
      }
    }
  });

  test(
    "package buttons use neutral accents after a live seed change in " + mode,
    async ({ page }) => {
      await page.emulateMedia({ colorScheme: mode, reducedMotion: "reduce" });
      await page.route("**/__package-buttons?*", (route) =>
        route.fulfill({ contentType: "text/html", body: consumer }),
      );
      await page.goto("./__package-buttons?mode=" + mode);
      const design = page.getByLabel("Design");
      await design.selectOption("liquidGlass");

      const button = (name: string) =>
        page.getByRole("button", { name, exact: true });
      const fill = button("Save draft");
      const reset = button("Reset");
      const remove = button("Delete draft");
      const destructivePaint = (await paint(remove, "::after")).background;
      await expect(fill).toBeEnabled();
      await expect(reset).toBeEnabled();
      await expect(fill.locator("..")).toHaveCSS("background-image", "none");
      await page.getByLabel("Change seed").fill("#707070");
      const seed = page.getByLabel("Seed", { exact: true });
      await expect(seed).toHaveText("#707070");

      const gray = /^rgb\((\d+), \1, \1\)$/;
      await expect(fill).toHaveCSS("color", gray);
      await expect(reset).toHaveCSS(
        "color",
        await fill.evaluate((element) => getComputedStyle(element).color),
      );
      expect((await paint(remove, "::after")).background).toBe(
        destructivePaint,
      );

      await design.selectOption("material3");
      await design.selectOption("liquidGlass");
      await expect(seed).toHaveText("#707070");
      await expect(fill).toHaveCSS("color", gray);
    },
  );

  test(`package buttons use the shared liquid lens and capsule geometry in ${mode}`, async ({
    page,
    browserName,
  }, info) => {
    await page.emulateMedia({ reducedMotion: "reduce", colorScheme: mode });
    await page.route("**/__package-buttons?*", (route) =>
      route.fulfill({ contentType: "text/html", body: consumer }),
    );
    await page.goto(`./__package-buttons?mode=${mode}`);
    const button = (name: string) =>
      page.getByRole("button", { name, exact: true });
    const variants = [
      "Save draft",
      "Reset",
      "Outline",
      "Save copy",
      "Keep draft",
      "Delete draft",
    ].map(button);
    const clear = [
      "Shift backdrop",
      "Clear tonal",
      "Clear elevated",
      "Clear outlined",
      "Clear text",
    ].map(button);
    const inactive = ["Disabled", "Saving", "Large"].map(button);
    const design = page.getByLabel("Design");
    const original = await clear[0].elementHandle();
    const stage = clear[0].locator("..");
    const backdrop = await stage.evaluate((element) => {
      const style = getComputedStyle(element);
      return [style.backgroundImage, style.backgroundPosition] as const;
    });
    expect(backdrop[0]).toContain("repeating-linear-gradient");
    for (const target of [...variants, ...clear]) {
      expect((await paint(target)).backdrop).toBe("none");
      expect((await paint(target, "::before")).backdrop).toBe("none");
    }

    await design.selectOption("liquidGlass");
    await expect(page.getByLabel("Seed", { exact: true })).toHaveText(
      "#5269a5",
    );
    expect(
      await clear[0].evaluate(
        (element, original) => element === original,
        original,
      ),
    ).toBe(true);
    expect(await paint(stage)).toMatchObject({ image: backdrop[0] });
    await expect(stage).toHaveCSS("background-position", backdrop[1]);
    for (const name of [
      "Save draft",
      "Delete draft",
      "Discard",
      "Flat outline",
      "Flat tonal",
      "Flat elevated",
    ]) {
      await expect(button(name).locator("..")).toHaveCSS(
        "background-image",
        "none",
      );
    }
    const blur = await page.evaluate(() =>
      CSS.supports(
        "(backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))",
      ),
    );
    const refraction = browserName === "chromium" && blur;
    const layer = async (target: Locator) =>
      (await paint(target, "::before")).backdrop;
    for (const target of [...variants, ...clear]) {
      await target.scrollIntoViewIfNeeded();
      await expect
        .poll(() => layer(target))
        .toEqual(
          refraction
            ? expect.stringMatching(/url\(.*lq-lens-/)
            : blur
              ? "saturate(1.12) blur(0.35px)"
              : "none",
        );
      expect(await paint(target)).toMatchObject({
        radius: "999px",
        backdrop: "none",
        image: "none",
        shadow: "none",
      });
      await expect(target).toHaveCSS("filter", "none");
      expect(await paint(target, "::after")).toMatchObject({
        radius: "999px",
        image: "none",
        shadow: expect.stringContaining("inset"),
      });
    }
    const [contained, text, outlined, tonal, elevated, error] =
      await Promise.all(variants.map((target) => paint(target, "::after")));
    expect(contained.background).toBe("rgba(0, 0, 0, 0)");
    expect(text.background).toBe(contained.background);
    expect(outlined.background).toBe(
      mode === "dark" ? "rgb(32, 38, 48)" : "rgb(255, 255, 255)",
    );
    expect(
      new Set(
        [contained, outlined, tonal, elevated, error].map(
          (rim) => rim.background,
        ),
      ).size,
    ).toBe(5);
    const raised = button("Keep draft");
    const flat = button("Flat elevation");
    const rim = shadowLayers(text.shadow);
    const cast = shadowLayers(elevated.shadow).at(-1);
    expect(cast).toMatch(/0px 5px 12px 0px$/);
    expect(cast).not.toContain("inset");
    await expect(raised).toHaveCSS("box-shadow", "none");
    expect(shadowLayers(elevated.shadow)).toEqual([...rim, cast]);
    const expectFlatRim = async () => {
      await expect(flat).toHaveCSS("box-shadow", "none");
      expect(shadowLayers((await paint(flat, "::after")).shadow)).toEqual(rim);
    };
    await expectFlatRim();
    if (await page.evaluate(() => matchMedia("(hover: hover)").matches)) {
      await flat.hover();
      await expectFlatRim();
      await page.mouse.move(0, 0);
    }
    await flat.focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    await expect(flat).toBeFocused();
    await expect(flat).toHaveCSS("outline-style", "solid");
    await expectFlatRim();
    await expect(button("Discard")).toHaveCSS("border-top-width", "1px");

    for (const target of inactive) {
      await expect(target).toBeDisabled();
      expect(await layer(target)).toBe("none");
    }
    const small = button("Small");
    const large = button("Large");
    await expect(small).toHaveAttribute("aria-pressed", "true");
    expect(await layer(small)).toBe("none");
    const [left, right] = await Promise.all([
      small.boundingBox(),
      large.boundingBox(),
    ]);
    expect(Math.abs(left!.x + left!.width - right!.x)).toBeLessThanOrEqual(1);
    await expect(small).toHaveCSS("border-top-right-radius", "0px");
    await expect(large).toHaveCSS("border-top-left-radius", "0px");

    const clearPaint =
      mode === "dark" ? "rgba(21, 25, 32, 0.65)" : "rgba(250, 252, 255, 0.56)";
    for (const target of clear) {
      expect((await paint(target, "::after")).background).toBe(clearPaint);
    }

    const specimen = clear[0];
    if (blur) {
      const originalTexture = await capture(specimen);
      await stage.evaluate((element) => {
        element.style.backgroundPosition = "19px 0";
      });
      try {
        const shiftedTexture = await capture(specimen);
        expect(
          await measurePixels(
            specimen,
            [originalTexture, shiftedTexture],
            "transmission",
          ),
        ).toBeGreaterThan(0.25);
      } finally {
        await stage.evaluate((element) => {
          element.style.removeProperty("background-position");
        });
      }
    }
    if (refraction) {
      const id = (await layer(specimen)).match(/#([\w-]+)/)![1];
      const filter = page.locator(`filter[id="${id}"]`);
      const displacement = filter.locator("feDisplacementMap");
      const originalScale = await displacement.getAttribute("scale");
      await expect(displacement).toHaveAttribute("scale", /^[0-9.]+$/);
      await expect(filter.locator("feImage")).toHaveAttribute(
        "href",
        /^data:image\/png/,
      );
      // Compare the same standard MUI Button over the same pixels, changing
      // only displacement. Clear is removed to exercise the default recipe.
      await specimen.evaluate((element) =>
        element.removeAttribute("data-prismode-glass"),
      );
      try {
        const active = await capture(specimen);
        await displacement.evaluate((element) =>
          element.setAttribute("scale", "0"),
        );
        try {
          const zero = await capture(specimen);
          const changed = await measurePixels(
            specimen,
            [active, zero],
            "displacement",
          );
          await info.attach("Liquefy button displacement pixel fraction", {
            body: JSON.stringify({
              changed,
              thresholdPerChannel: 5,
              minimumChangedFraction: 0.01,
            }),
            contentType: "application/json",
          });
          // Require a measurable displacement while tolerating Chromium rasterization variance.
          expect(changed).toBeGreaterThan(0.01);
        } finally {
          await displacement.evaluate(
            (node, scale) => node.setAttribute("scale", scale!),
            originalScale,
          );
        }
      } finally {
        await specimen.evaluate((element) =>
          element.setAttribute("data-prismode-glass", "clear"),
        );
      }
    }
    if (await page.evaluate(() => matchMedia("(hover: hover)").matches)) {
      const reset = button("Reset");
      await reset.hover();
      expect((await paint(reset, "::after")).background).not.toBe(
        text.background,
      );
      await specimen.hover();
      expect((await paint(specimen, "::after")).background).toBe(
        mode === "dark"
          ? "rgba(20, 23, 30, 0.68)"
          : "rgba(251, 253, 255, 0.59)",
      );
      await expect(specimen).toHaveCSS("transform", "none");
    }
    await small.focus();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Shift+Tab");
    await expect(small).toBeFocused();
    await expect(small).toHaveCSS("outline-style", "solid");
    await page.emulateMedia({ forcedColors: "active" });
    if (
      await page.evaluate(() => matchMedia("(forced-colors: active)").matches)
    ) {
      for (const target of [...variants, ...clear]) {
        expect((await paint(target)).backdrop).toBe("none");
        expect((await paint(target, "::before")).display).toBe("none");
        expect((await paint(target, "::after")).display).toBe("none");
      }
    }
  });
}
