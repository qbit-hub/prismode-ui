import { expect, it } from "vitest";
import { getContrastRatio } from "@mui/material/styles";
import { generateColorTokens } from "../packages/prismode-ui/src/color";
import type { CSSObject } from "@emotion/react";
import {
  liquidMaterials,
  supportsBackdrop,
  reducedTransparency,
  forcedColors,
} from "../packages/prismode-ui/src/material-tokens";
import { createPrismodeTheme } from "../packages/prismode-ui/src";
import {
  glassPaintStyles,
  sdfSurfaceStyles,
} from "../packages/prismode-ui/src/glass";
import { maxVisibleLenses } from "../packages/prismode-ui/src/reference-optics";

it.each(["#000000", "#262626", "#707070", "#777777", "#aAaAaA", "#FFFFFF"])(
  "keeps Liquid Glass accents neutral and readable for %s",
  (seed) => {
    const palettes = (["light", "dark"] as const).map((mode) => {
      const { palette } = createPrismodeTheme({
        designSystem: "liquidGlass",
        seed,
        mode,
      });
      const tokens = generateColorTokens(seed, mode);
      for (const { main, contrastText } of [
        palette.primary,
        palette.secondary,
      ]) {
        expect(main).toMatch(/^#([\da-f]{2})\1\1$/i);
        expect(contrastText).toMatch(/^#([\da-f]{2})\1\1$/i);
        expect(getContrastRatio(main, contrastText)).toBeGreaterThanOrEqual(
          4.5,
        );
        expect(
          getContrastRatio(main, palette.background.default),
        ).toBeGreaterThanOrEqual(4.5);
      }
      expect(palette.error).toMatchObject({
        main: tokens.error,
        contrastText: tokens.onError,
      });
      return palette;
    });
    for (const role of ["primary", "secondary"] as const) {
      expect(palettes[1][role].main > palettes[0][role].main).toBe(true);
    }
  },
);

it.each(["#5269a5", "#777778"])(
  "preserves chromatic Liquid Glass accents for %s",
  (seed) => {
    for (const mode of ["light", "dark"] as const) {
      const { palette } = createPrismodeTheme({
        designSystem: "liquidGlass",
        seed,
        mode,
      });
      const tokens = generateColorTokens(seed, mode);
      expect(palette.primary).toMatchObject({
        main: tokens.primary,
        contrastText: tokens.onPrimary,
      });
      expect(palette.secondary).toMatchObject({
        main: tokens.secondary,
        contrastText: tokens.onSecondary,
      });
    }
  },
);

const luminance = (rgb: number[]) =>
  rgb
    .map((value) => value / 255)
    .map((n) => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4))
    .reduce(
      (total, n, index) => total + n * [0.2126, 0.7152, 0.0722][index],
      0,
    );
const channels = (hex: string) =>
  hex
    .slice(1)
    .match(/.{2}/g)!
    .map((value) => Number.parseInt(value, 16));
const contrast = (a: number[], b: number[]) => {
  const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
};

function blend(foreground: number[], background: number[], opacity: number) {
  return background.map(
    (channel, index) => channel * (1 - opacity) + foreground[index] * opacity,
  );
}

function materialOver(material: string, background: number[]): number[] {
  if (material === "transparent") return background;
  if (material.startsWith("#")) return channels(material);
  const mix = /^color-mix\(in srgb, (.+) ([\d.]+)%, (.+)\)$/.exec(material);
  if (mix) {
    return blend(
      materialOver(mix[1], background),
      materialOver(mix[3], background),
      Number(mix[2]) / 100,
    );
  }
  const rgb =
    /^rgba?\((\d+)[ ,]+(\d+)[ ,]+(\d+)(?:\s*[,/]\s*([\d.]+)(%)?)?\)$/.exec(
      material,
    );
  if (!rgb) throw new Error(`Unsupported contrast sample paint: ${material}`);
  const [, r, g, b, alpha = "1", percent] = rgb;
  return blend(
    [Number(r), Number(g), Number(b)],
    background,
    Number(alpha) / (percent ? 100 : 1),
  );
}

it.each(["light", "dark"] as const)(
  "checks recovered surface and button contrast on the original backdrops in %s",
  (mode) => {
    const dark = mode === "dark";
    const theme = createPrismodeTheme({ designSystem: "liquidGlass", mode });
    const styles = theme.components!;
    const button = styles.MuiButton!;
    const resolve = (style: unknown) =>
      (typeof style === "function" ? style({ theme }) : style) as CSSObject;
    const field = (style: CSSObject, name: string) => String(style[name]);
    const supportedFill = (style: CSSObject) =>
      field(style[supportsBackdrop] as CSSObject, "backgroundColor");
    const primary = theme.palette.primary.main;
    const resolveButtonInk = (paint: string) =>
      paint.replaceAll("var(--variant-textColor, currentColor)", primary);

    const regular = [
      ["AppBar", styles.MuiAppBar!.styleOverrides!.root],
      ["Paper", styles.MuiPaper!.styleOverrides!.root],
      ["Card", styles.MuiCard!.styleOverrides!.root],
      ["Menu", styles.MuiMenu!.styleOverrides!.paper],
      ["Autocomplete", styles.MuiAutocomplete!.styleOverrides!.paper],
      ["Tooltip", styles.MuiTooltip!.styleOverrides!.tooltip],
    ] as const;
    const panels = [
      ["Dialog", styles.MuiDialog!.styleOverrides!],
      ["Drawer", styles.MuiDrawer!.styleOverrides!],
    ] as const;
    const scrim = field(
      resolve(
        resolve(styles.MuiBackdrop!.styleOverrides!.root)[
          "&:not(.MuiBackdrop-invisible)"
        ],
      ),
      "backgroundColor",
    );
    const surfaceBackdrops = ["#ffffff", "#101114", "#6f7988", "#e9c3a1"];
    const check = (
      name: string,
      backdrop: string,
      ink: string,
      paint: number[],
    ) => {
      const ratio = contrast(materialOver(ink, paint), paint);
      expect
        .soft(ratio, `${mode} ${name} on ${backdrop}: ${ratio.toFixed(3)}:1`)
        .toBeGreaterThanOrEqual(4.5);
    };
    for (const backdrop of surfaceBackdrops) {
      const sample = channels(backdrop);
      for (const [role, style] of regular) {
        const recipe = resolve(style);
        check(
          role,
          backdrop,
          field(recipe, "color"),
          materialOver(supportedFill(recipe), sample),
        );
      }
      for (const [role, slots] of panels) {
        const recipe = resolve(slots.paper);
        const ink = field(recipe, "color");
        const fill = supportedFill(recipe).replace(
          /^var\(--prismode-unshielded-panel, (.+)\)$/,
          "$1",
        );
        const unshielded = dark
          ? field(
              resolve(Object.values(resolve(slots.root))[0]),
              "--prismode-unshielded-panel",
            )
          : fill;
        check(
          `${role} with scrim`,
          backdrop,
          ink,
          materialOver(fill, materialOver(scrim, sample)),
        );
        check(
          `${role} without scrim`,
          backdrop,
          ink,
          materialOver(unshielded, sample),
        );
      }
      // GlassSurface is Clear over a controlled backdrop. Test bare paint on
      // mode-matched content and local backing on every swatch. Browser tests
      // also retain the measured unbacked results for every matrix entry.
      for (const enhanced of [false, true]) {
        const variant = enhanced ? "enhanced" : "standard";
        const surface = sdfSurfaceStyles(dark, enhanced);
        const ink = field(surface, "color");
        check(
          `${variant} GlassSurface with local backing`,
          backdrop,
          ink,
          channels(theme.palette.background.paper),
        );
        if (backdrop === (dark ? "#101114" : "#ffffff")) {
          const active = field(
            resolve(surface["&[data-prismode-sdf]"]),
            "--prismode-sdf-fill",
          );
          check(
            `${variant} GlassSurface, active SDF`,
            backdrop,
            ink,
            materialOver(active, sample),
          );
          check(
            `${variant} GlassSurface, fallback base tint`,
            backdrop,
            ink,
            materialOver(
              supportedFill(glassPaintStyles(dark, enhanced)),
              sample,
            ),
          );
        }
      }
    }

    const variants = [
      ["Outlined Button", button.styleOverrides!.outlined],
      [
        "Tonal Button",
        button.variants!.find(
          ({ props }) =>
            typeof props !== "function" &&
            props.variant === "tonal" &&
            props.color === "primary",
        )!.style,
      ],
      [
        "Elevated Button",
        button.variants!.find(
          ({ props }) =>
            typeof props !== "function" && props.variant === "elevated",
        )!.style,
      ],
    ] as const;
    const buttonPaint = variants.flatMap(([role, style]) => {
      const recipe = resolve(style);
      const ink = String(recipe["--prismode-dalim-foreground"] ?? primary);
      const hover = resolve(recipe["@media (hover: hover)"] ?? {});
      const hoverInk = Object.values(hover)
        .map(resolve)
        .find((rule) => rule["--prismode-dalim-foreground"])?.[
        "--prismode-dalim-foreground"
      ];
      return [
        [
          role,
          "rest",
          ink,
          resolveButtonInk(field(recipe, "--prismode-dalim-fill")),
        ],
        [
          role,
          "hover",
          String(hoverInk ?? ink),
          resolveButtonInk(field(recipe, "--prismode-dalim-hover")),
        ],
      ] as const;
    });

    // This checks the declared fill. The browser matrix also samples the
    // pixels under the label after the DALIM rim shadows are painted.
    for (const backdrop of ["#ffffff", "#000000", "#6f7988", "#e9c3a1"]) {
      for (const [role, state, ink, fill] of buttonPaint) {
        const sample = channels(backdrop);
        check(
          `${role} (${state}, fill)`,
          backdrop,
          ink,
          materialOver(fill, sample),
        );
      }
    }
  },
);

it.each(["light", "dark"] as const)(
  "keeps rendered focus and control boundary paint at 3:1 against the content surface in %s",
  (mode) => {
    const theme = createPrismodeTheme({ designSystem: "liquidGlass", mode });
    const styles = theme.components!;
    const slider = styles.MuiSlider!.styleOverrides!;
    const button = (styles.MuiButton!.styleOverrides!.root as CSSObject)[
      "&:where(:not(.MuiButtonGroup-grouped))"
    ] as CSSObject;
    const sliderFocus = (slider.thumb as CSSObject)[
      "&.Mui-focusVisible"
    ] as CSSObject;
    const buttonFocus = button["&.Mui-focusVisible"] as CSSObject;
    const backdrop = theme.palette.background.paper;
    const sample = channels(backdrop);
    for (const [role, paint] of [
      [
        "Slider rail (rest boundary)",
        (slider.rail as CSSObject).backgroundColor,
      ],
      [
        "Slider thumb (rest boundary)",
        String((slider.thumb as CSSObject).border).replace(/^1px solid /, ""),
      ],
      [
        "Slider thumb (keyboard focus)",
        String(sliderFocus.outline)
          .replace(/^2px solid /, "")
          .replace("var(--prismode-accent)", theme.palette.primary.main),
      ],
      [
        "Standalone Button (keyboard focus)",
        String(buttonFocus.outline)
          .replace(/^3px solid /, "")
          .replace(
            "var(--variant-textColor, currentColor)",
            theme.palette.primary.main,
          ),
      ],
    ] as const) {
      const ratio = contrast(
        materialOver(String(paint).replace(/\bwhite\b/g, "#ffffff"), sample),
        sample,
      );
      expect
        .soft(ratio, `${mode} ${role} on ${backdrop}: ${ratio.toFixed(3)}:1`)
        .toBeGreaterThanOrEqual(3);
    }
  },
);

it.each([false, true])(
  "retains the recovered optical profiles and accessibility fallbacks in dark=%s",
  (dark) => {
    const theme = createPrismodeTheme({
      designSystem: "liquidGlass",
      mode: dark ? "dark" : "light",
    });
    const styles = theme.components!;
    expect(theme.palette.background).toMatchObject({
      default: dark ? "#10151e" : "#edf2fa",
      paper: dark ? "#202630" : "#ffffff",
    });
    const recipes = [
      [
        styles.MuiPaper!.styleOverrides!.root,
        "surface",
        "blur(1.5px) saturate(1.4)",
        "22px",
      ],
      [
        styles.MuiCard!.styleOverrides!.root,
        "surface",
        dark ? "blur(2px) saturate(1.4)" : "blur(7px) saturate(1.7)",
        "26px",
      ],
      [
        styles.MuiAppBar!.styleOverrides!.root,
        "surface",
        "blur(1.5px) saturate(1.4)",
        "0 0 18px 18px",
      ],
      [
        styles.MuiOutlinedInput!.styleOverrides!.root,
        "control",
        "saturate(1.08)",
        "12px",
      ],
      [
        styles.MuiSwitch!.styleOverrides!.track,
        "control",
        "saturate(1.08)",
        "10px",
      ],
      [
        styles.MuiMenu!.styleOverrides!.paper,
        "surface",
        "blur(14px) saturate(1.5)",
        "16px",
      ],
      [
        styles.MuiAutocomplete!.styleOverrides!.paper,
        "surface",
        "blur(14px) saturate(1.5)",
        "16px",
      ],
      [
        styles.MuiDialog!.styleOverrides!.paper,
        "panel",
        "blur(20px) saturate(1.7)",
        "22px",
      ],
      [
        styles.MuiTooltip!.styleOverrides!.tooltip,
        "surface",
        "blur(10px) saturate(1.4)",
        "10px",
      ],
    ] as const;
    for (const [recipe, profile, blur, radius] of recipes) {
      const paint = recipe as CSSObject;
      expect(paint).toMatchObject({
        "--prismode-optic-profile": profile,
        borderRadius: radius,
        [supportsBackdrop]: { backdropFilter: expect.stringContaining(blur) },
        [reducedTransparency]: { backdropFilter: "none" },
        [forcedColors]: {
          color: "CanvasText",
          backgroundColor: "Canvas",
          backdropFilter: "none",
        },
      });
    }
    const tooltipArrow = styles.MuiTooltip!.styleOverrides!.arrow as CSSObject;
    expect(tooltipArrow).toMatchObject({
      color: dark ? "#202630" : "#f4f7fc",
      [supportsBackdrop]: {
        color: `color-mix(in srgb, ${dark ? "#1e263c" : "#eff4ff"} ${dark ? 68 : 62}%, transparent)`,
      },
      [reducedTransparency]: { color: dark ? "#202630" : "#f4f7fc" },
      [forcedColors]: { color: "Canvas" },
      "&::before": {
        borderRadius: "1px",
        boxShadow: expect.stringContaining("inset"),
      },
    });
    for (const enhanced of [false, true]) {
      const surface = sdfSurfaceStyles(dark, enhanced);
      expect(surface[supportsBackdrop]).toMatchObject({
        backdropFilter: expect.stringContaining(
          enhanced ? "blur(20px)" : "blur(12px)",
        ),
      });
      expect(surface["&[data-prismode-sdf]"]).toMatchObject({
        "--prismode-sdf-fill": enhanced
          ? dark
            ? "rgb(18 24 38 / 12%)"
            : "rgb(255 255 255 / 12%)"
          : "transparent",
      });
    }
    expect(maxVisibleLenses).toBe(12);
  },
);

it.each([false, true])(
  "keeps explicit Clear button labels readable over contrasting backdrops in dark=%s",
  (dark) => {
    const tokens = liquidMaterials(dark);
    const ink = channels(tokens.ink);
    for (const background of ["#ffffff", "#000000", "#6f7988", "#e9c3a1"]) {
      const backdrop = channels(background);
      const clear = contrast(ink, materialOver(tokens.buttonClear, backdrop));
      const clearHover = contrast(
        ink,
        materialOver(tokens.buttonClearHover, backdrop),
      );
      expect(clear).toBeGreaterThanOrEqual(4.5);
      expect(clearHover).toBeGreaterThanOrEqual(clear);
    }
    for (const fallback of [tokens.solid, tokens.quiet, tokens.content]) {
      expect(contrast(ink, channels(fallback))).toBeGreaterThanOrEqual(4.5);
    }
  },
);

it.each([false, true])(
  "separates the standalone Button backdrop, rim, and native label in dark=%s",
  (dark) => {
    const tokens = liquidMaterials(dark);
    const { MuiButton: button } = createPrismodeTheme({
      designSystem: "liquidGlass",
      mode: dark ? "dark" : "light",
    }).components!;
    const root = button!.styleOverrides!.root as CSSObject;
    const standalone = root[
      "&:where(:not(.MuiButtonGroup-grouped))"
    ] as CSSObject;
    const filter = "saturate(1.12) var(--lq-lens, ) blur(0.35px)";
    expect(standalone).toMatchObject({
      "--prismode-optic-profile": "control",
      borderRadius: "var(--prismode-button-radius, 999px)",
      isolation: "isolate",
      "&::before": {
        zIndex: -2,
        pointerEvents: "none",
        borderRadius: "inherit",
      },
      "&::after": {
        zIndex: -1,
        pointerEvents: "none",
        borderRadius: "inherit",
        backgroundColor: "var(--prismode-dalim-fill, transparent)",
      },
      [supportsBackdrop]: { "&::before": { backdropFilter: filter } },
      [reducedTransparency]: {
        backgroundColor: tokens.solid,
        "&::before": { backdropFilter: "none" },
      },
      [forcedColors]: {
        color: "ButtonText",
        backgroundColor: "ButtonFace",
        "&::before, &::after": { display: "none" },
      },
      "@media (prefers-reduced-motion: reduce)": {
        transition: "none",
        "&::after": { transition: "none" },
      },
      "&[data-prismode-glass='clear']:where(:not(.MuiButton-contained.MuiButton-colorError))":
        {
          "--prismode-dalim-fill": tokens.buttonClear,
          "--prismode-dalim-hover": tokens.buttonClearHover,
          "&:where(:not(.MuiButton-loadingPositionCenter))": {
            color: tokens.ink,
          },
        },
      "&:is(.Mui-disabled, .MuiButton-loading, [aria-disabled='true'])": {
        "&::before": { backdropFilter: "none" },
        "&::after": { backgroundColor: "transparent" },
      },
    });
    expect(
      (standalone[supportsBackdrop] as CSSObject).backdropFilter,
    ).toBeUndefined();
  },
);

it.each(["light", "dark"] as const)(
  "gives transient and semantic controls Prismode paint in %s",
  (mode) => {
    const theme = createPrismodeTheme({ designSystem: "liquidGlass", mode });
    const components = theme.components!;
    const fab = components.MuiFab!.styleOverrides!.root as CSSObject;
    const rating = components.MuiRating!.styleOverrides!.root as CSSObject;
    const slider = components.MuiSlider!.styleOverrides!;
    const track = slider.track as CSSObject;
    const thumb = slider.thumb as CSSObject;
    const tokens = liquidMaterials(mode === "dark");

    expect(fab).toMatchObject({
      borderRadius: 999,
      backgroundImage: expect.stringContaining("linear-gradient"),
      "&.MuiFab-root": { boxShadow: expect.stringContaining("inset") },
      [forcedColors]: {
        color: "ButtonText",
        backgroundColor: "ButtonFace",
        backgroundImage: "none",
        borderColor: "ButtonText",
        boxShadow: "none",
      },
    });
    expect(rating).toMatchObject({
      gap: "2px",
      color: "var(--prismode-accent)",
      "& .MuiRating-icon": {
        display: "inline-flex",
        transition: expect.stringContaining("140ms"),
      },
      "& .MuiRating-icon.MuiRating-iconFilled": {
        color: "var(--prismode-accent)",
      },
      "& .MuiRating-icon.MuiRating-iconEmpty": {
        color: expect.stringContaining("color-mix"),
      },
      "& .MuiRating-icon.MuiRating-iconHover": { transform: "scale(1.06)" },
      "& .MuiRating-icon.MuiRating-iconFocus": {
        outline: expect.stringContaining("solid"),
      },
      "&.Mui-disabled": { opacity: 0.6 },
      [forcedColors]: {
        "& .MuiRating-icon.MuiRating-iconFilled": { color: "Highlight" },
        "& .MuiRating-icon.MuiRating-iconEmpty": { color: "CanvasText" },
      },
    });
    expect(track).toMatchObject({
      backgroundColor: `color-mix(in srgb, var(--prismode-accent) 48%, ${tokens.boundary})`,
      border: 0,
      borderRadius: 999,
    });
    expect(thumb).toMatchObject({
      width: 22,
      height: 22,
      backgroundImage: expect.stringContaining("radial-gradient"),
      border: `1px solid ${tokens.boundary}`,
      "&.Mui-focusVisible": { outline: expect.stringContaining("solid") },
      [forcedColors]: {
        backgroundColor: "ButtonFace",
        backgroundImage: "none",
        borderColor: "ButtonText",
        boxShadow: "none",
      },
    });
  },
);

it.each(["light", "dark"] as const)(
  "keeps the semantic contained label and palette tint above 4.5:1 in %s",
  (mode) => {
    for (const seed of ["#5269a5", "#606060", "#00ff73", "#dd2222"]) {
      const { palette } = createPrismodeTheme({
        designSystem: "liquidGlass",
        mode,
        seed,
      });
      for (const color of [palette.primary, palette.secondary, palette.error]) {
        expect(
          contrast(channels(color.main), channels(color.contrastText)),
        ).toBeGreaterThanOrEqual(4.5);
      }
    }
  },
);
