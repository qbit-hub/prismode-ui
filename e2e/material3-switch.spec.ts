import { expect, test, type Locator, type Page } from "@playwright/test";

async function choose(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  const listbox = page.getByRole("listbox", { name: label, exact: true });
  await listbox.getByRole("option", { name: value, exact: true }).click();
  await expect(listbox).toBeHidden();
}

function switchGeometry(control: Locator) {
  return control.evaluate((input) => {
    const root = input.closest(".MuiSwitch-root")!;
    const thumb = root.querySelector(".MuiSwitch-thumb")!;
    const track = root.querySelector(".MuiSwitch-track")!;
    const base = root.querySelector(".MuiSwitch-switchBase")!;
    const thumbRect = thumb.getBoundingClientRect();
    const trackRect = track.getBoundingClientRect();
    const dir = getComputedStyle(root).direction;
    const axis = dir === "rtl" ? -1 : 1;
    const trackStyle = getComputedStyle(track);
    const thumbStyle = getComputedStyle(thumb);
    return {
      dir,
      verticalDelta:
        thumbRect.y + thumbRect.height / 2 - trackRect.y - trackRect.height / 2,
      inlineDelta:
        axis *
        (thumbRect.x + thumbRect.width / 2 - trackRect.x - trackRect.width / 2),
      leftInset: thumbRect.left - trackRect.left,
      rightInset: trackRect.right - thumbRect.right,
      topInset: thumbRect.top - trackRect.top,
      bottomInset: trackRect.bottom - thumbRect.bottom,
      trackHeight: trackRect.height,
      thumbHeight: thumbRect.height,
      trackBorderRadius: trackStyle.borderTopLeftRadius,
      baseTop: getComputedStyle(base).top,
      basePadding: getComputedStyle(base).padding,
      paint: [
        trackStyle.opacity,
        trackStyle.backgroundColor,
        thumbStyle.opacity,
        thumbStyle.backgroundColor,
      ],
    };
  });
}

for (const mode of ["Light", "Dark"] as const) {
  for (const direction of ["LTR", "RTL"] as const) {
    test(`Material 3 Switch geometry and disabled behavior in ${mode}, ${direction}`, async ({
      page,
    }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto("./workbench/");
      await choose(page, "Color mode", mode);
      await choose(page, "Direction", direction);

      // The library must own the track box size without the Playground reset.
      await page.evaluate(() => {
        for (const sheet of document.styleSheets) {
          for (const rule of sheet.cssRules) {
            if (rule instanceof CSSStyleRule && rule.selectorText === "*")
              rule.style.removeProperty("box-sizing");
          }
        }
      });

      const example = page.getByRole("switch", { name: "Notifications" });
      await example.uncheck();
      await expect(example).toBeEnabled();
      expect(
        Math.abs((await switchGeometry(example)).verticalDelta),
      ).toBeLessThanOrEqual(1);

      const demo = page.getByRole("article", { name: "Switch", exact: true });
      const labels = [
        "Enabled off",
        "Enabled on",
        "Disabled off",
        "Disabled on",
      ] as const;
      const controls = labels.map((name) =>
        demo.getByRole("switch", { name, exact: true }),
      );
      for (const size of ["Medium", "Small"] as const) {
        await demo.getByRole("button", { name: size, exact: true }).click();
        await expect(
          controls[0].locator(
            "xpath=ancestor::span[contains(@class, 'MuiSwitch-root')]",
          ),
        ).toHaveClass(new RegExp(`MuiSwitch-size${size}`));
        const geometry = [];
        for (const [index, control] of controls.entries()) {
          const checked = index % 2 === 1;
          const disabled = index >= 2;
          await expect(control).toBeChecked({ checked });
          if (disabled) await expect(control).toBeDisabled();
          else await expect(control).toBeEnabled();
          const measure = await switchGeometry(control);
          expect(measure.dir).toBe(direction.toLowerCase());
          expect(Math.abs(measure.verticalDelta)).toBeLessThanOrEqual(1);
          expect(
            checked ? measure.inlineDelta : -measure.inlineDelta,
          ).toBeGreaterThan(0);
          expect(
            Math.min(
              measure.leftInset,
              measure.rightInset,
              measure.topInset,
              measure.bottomInset,
            ),
          ).toBeGreaterThanOrEqual(-1);
          if (disabled) {
            await control.evaluate((input) =>
              (input as HTMLInputElement).click(),
            );
            await expect(control).toBeChecked({ checked });
          }
          geometry.push(measure);
        }
        expect(geometry[2].paint).not.toEqual(geometry[0].paint);
        expect(geometry[3].paint).not.toEqual(geometry[1].paint);
        expect(geometry[1].inlineDelta).toBeGreaterThan(
          geometry[0].inlineDelta,
        );
      }

      await demo.getByRole("button", { name: "Small", exact: true }).focus();
      await page.keyboard.press("Tab");
      await expect(controls[0]).toBeFocused();
      const focusedBase = controls[0].locator("xpath=..");
      await expect(focusedBase).toHaveClass(/Mui-focusVisible/);
      await page.keyboard.press("Space");
      await expect(controls[0]).toBeChecked();
      await expect(controls[0]).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(controls[1]).toBeFocused();
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("textbox", { name: "Gallery note" }),
      ).toBeFocused();
    });
  }
}

test("the recovered Liquid Glass track retains native Switch geometry and toggle", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("./workbench/");
  await choose(page, "Design system", "Liquid Glass");
  const control = page.getByRole("switch", { name: "Notifications" });
  await control.uncheck();
  const unchecked = await switchGeometry(control);
  expect(unchecked).toMatchObject({
    verticalDelta: 0,
    trackHeight: 14,
    thumbHeight: 20,
    baseTop: "0px",
    basePadding: "9px",
    trackBorderRadius: "10px",
  });
  await control.check();
  const checked = await switchGeometry(control);
  expect(checked.inlineDelta - unchecked.inlineDelta).toBeCloseTo(20, 0);
  expect(checked.trackHeight).toBe(unchecked.trackHeight);
});
