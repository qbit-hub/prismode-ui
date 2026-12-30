import { expect, test } from "@playwright/test";

test("Liquid Glass Slider, Rating and FAB use their Prismode paint recipes", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });

  await page.goto("./components/inputs/slider/");
  const slider = page.locator(".MuiSlider-root").first();
  const track = slider.locator(".MuiSlider-track");
  const thumb = slider.locator(".MuiSlider-thumb").first();
  await expect(track).toBeVisible();
  await expect(thumb).toHaveCSS("width", "22px");
  const trackColor = await track.evaluate(
    (element) => getComputedStyle(element).backgroundColor,
  );
  const railColor = await slider
    .locator(".MuiSlider-rail")
    .evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(trackColor).not.toBe(railColor);
  expect(
    await thumb.evaluate(
      (element) => getComputedStyle(element).backgroundImage,
    ),
  ).toContain("radial-gradient");

  await page.goto("./components/inputs/rating/");
  const rating = page.locator(".MuiRating-root");
  const filledStar = rating.locator(".MuiRating-iconFilled").first();
  await expect(filledStar).toBeVisible();
  const ratingColors = await rating.evaluate((root) => ({
    filled: getComputedStyle(
      root.querySelector(".MuiRating-iconFilled") as HTMLElement,
    ).color,
    empty: getComputedStyle(
      root.querySelector(".MuiRating-iconEmpty") as HTMLElement,
    ).color,
  }));
  expect(ratingColors.filled).not.toBe("rgb(250, 175, 0)");
  expect(ratingColors.filled).not.toBe(ratingColors.empty);

  await page.goto("./components/inputs/floating-action-button/");
  const fab = page.locator(".MuiFab-root").first();
  await expect(fab).toBeVisible();
  const fabPaint = await fab.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundImage: style.backgroundImage,
      boxShadow: style.boxShadow,
    };
  });
  expect(fabPaint.backgroundImage).toContain("linear-gradient");
  expect(fabPaint.boxShadow).toContain("inset");
});

test("Liquid Glass Image List keeps selection on a local outline", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("./components/layout/image-list/");

  const inlet = page.getByRole("button", { name: "Select Inlet print" });
  await inlet.click();
  await expect(inlet).toHaveAttribute("aria-pressed", "true");
  await expect(inlet).toHaveCSS("outline-width", "2px");
  await expect(inlet).not.toHaveClass(/MuiButton-root/);

  const image = inlet.getByRole("img", { name: "Inlet" });
  await expect(image).toHaveCSS("object-fit", "cover");
  await expect(image).toHaveCSS("border-radius", "20px");
});
