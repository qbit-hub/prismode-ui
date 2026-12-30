import { describe, expect, it } from "vitest";
import type { CSSObject } from "@emotion/react";
import {
  glassPaintStyles,
  glassStyles,
} from "../packages/prismode-ui/src/glass";
import { liquidGlass } from "../packages/prismode-ui/src/systems";

const layoutKeys = [
  "position",
  "isolation",
  "width",
  "minWidth",
  "maxWidth",
  "height",
  "top",
  "right",
  "bottom",
  "left",
  "inset",
  "transform",
  "display",
  "overflow",
  "zIndex",
] as const;

describe("Liquid Glass MUI overlay contract", () => {
  it.each([true, false])(
    "never overrides popover geometry in dark=%s",
    (dark) => {
      const paint = glassPaintStyles(dark, true);
      const menuPaper = liquidGlass(dark).components?.MuiMenu?.styleOverrides
        ?.paper as CSSObject;
      for (const key of layoutKeys) {
        expect(paint, key).not.toHaveProperty(key);
        expect(menuPaper, key).not.toHaveProperty(key);
      }
      expect(menuPaper).toHaveProperty("borderRadius", "16px");
      expect(menuPaper["--prismode-optic-profile"]).toBe("surface");
      expect(
        menuPaper[
          "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))"
        ],
      ).toMatchObject({
        backdropFilter: expect.stringContaining("var(--lq-lens, )"),
      });
      expect(paint.backgroundColor).toBe(dark ? "#202630" : "#f4f7fc");
      for (const key of [
        "backgroundImage",
        "backdropFilter",
        "WebkitBackdropFilter",
      ])
        expect(paint).not.toHaveProperty(key);
      expect(
        paint[
          "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))"
        ],
      ).toMatchObject({
        backdropFilter: "blur(20px) saturate(1.5)",
      });
    },
  );

  it.each([true, false])(
    "shares paint-only geometry and mode-aware translucency across overlays in dark=%s",
    (dark) => {
      const components = liquidGlass(dark).components;
      const menu = components?.MuiMenu?.styleOverrides?.paper as CSSObject;
      const popover = components?.MuiPopover?.styleOverrides
        ?.paper as CSSObject;
      const autocomplete = components?.MuiAutocomplete?.styleOverrides
        ?.paper as CSSObject;
      expect(popover).toBe(menu);
      expect(autocomplete).toBe(menu);
      const fill = `color-mix(in srgb, ${dark ? "#1e263c" : "#eff4ff"} ${dark ? 68 : 58}%, transparent)`;
      for (const [name, paper] of [
        ["Menu", menu],
        ["Popover", popover],
        ["Autocomplete", autocomplete],
      ] as const) {
        for (const key of layoutKeys)
          expect(paper, `${name} ${key}`).not.toHaveProperty(key);
        expect(paper).toMatchObject({
          borderRadius: "16px",
          "--prismode-optic-profile": "surface",
          "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))":
            {
              backgroundColor: fill,
              backdropFilter: expect.stringContaining("var(--lq-lens, )"),
            },
        });
      }
      expect(menu.backgroundColor).toBe(dark ? "#202630" : "#f4f7fc");
      expect(
        menu["@media (prefers-reduced-transparency: reduce)"],
      ).toMatchObject({
        backgroundColor: dark ? "#202630" : "#f4f7fc",
        backgroundImage: "none",
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
      });
      expect(menu["@media (forced-colors: active)"]).toMatchObject({
        color: "CanvasText",
        backgroundColor: "Canvas",
        borderColor: "CanvasText",
        backgroundImage: "none",
        backdropFilter: "none",
        WebkitBackdropFilter: "none",
        boxShadow: "none",
      });
      expect(menu["@media (prefers-reduced-motion: reduce)"]).toMatchObject({
        transition: "none",
        animation: "none",
      });
    },
  );

  it.each([true, false])(
    "keeps Drawer and Tooltip paint separate from MUI geometry in dark=%s",
    (dark) => {
      const components = liquidGlass(dark).components;
      const drawer = components?.MuiDrawer?.styleOverrides?.paper as CSSObject;
      const tooltip = components?.MuiTooltip?.styleOverrides
        ?.tooltip as CSSObject;
      const arrow = components?.MuiTooltip?.styleOverrides?.arrow as CSSObject;
      const backdrop = components?.MuiBackdrop?.styleOverrides
        ?.root as CSSObject;
      const scrim = backdrop["&:not(.MuiBackdrop-invisible)"] as CSSObject;
      for (const [name, style] of [
        ["Drawer", drawer],
        ["Tooltip", tooltip],
        ["Tooltip arrow", arrow],
      ] as const)
        for (const key of layoutKeys)
          expect(style, `${name} ${key}`).not.toHaveProperty(key);
      expect(drawer).toMatchObject({
        borderRadius: "20px",
        "--prismode-optic-profile": "panel",
        "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))":
          {
            backdropFilter: expect.stringContaining("blur(20px)"),
          },
      });
      expect(tooltip).toMatchObject({
        borderRadius: "10px",
        "--prismode-optic-profile": "surface",
        "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))":
          {
            backdropFilter: expect.stringContaining("blur(10px)"),
          },
      });
      expect(arrow.color).toBe(dark ? "#202630" : "#f4f7fc");
      expect(
        arrow[
          "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))"
        ],
      ).toMatchObject({
        color: `color-mix(in srgb, ${dark ? "#1e263c" : "#eff4ff"} ${dark ? 68 : 62}%, transparent)`,
      });
      expect(
        arrow["@media (prefers-reduced-transparency: reduce)"],
      ).toMatchObject({
        color: dark ? "#202630" : "#f4f7fc",
      });
      expect(arrow["@media (forced-colors: active)"]).toMatchObject({
        color: "Canvas",
      });
      expect(scrim.backgroundColor).toBe(
        dark ? "rgb(0 0 0 / 45%)" : "rgb(21 29 42 / 26%)",
      );
      // The scrim deliberately stays unfiltered: blur is confined to the
      // bounded Drawer surface instead of the full viewport.
      expect(scrim).not.toHaveProperty("backdropFilter");
      expect(scrim).not.toHaveProperty("WebkitBackdropFilter");
    },
  );

  it.each([true, false])(
    "keeps Dialog, Modal, AppBar and Backdrop presentation separate from MUI layer geometry in dark=%s",
    (dark) => {
      const components = liquidGlass(dark).components;
      const appBar = components?.MuiAppBar?.styleOverrides?.root as CSSObject;
      const dialog = components?.MuiDialog?.styleOverrides;
      const dialogRoot = dialog?.root as CSSObject | undefined;
      const dialogPaper = dialog?.paper as CSSObject;
      const fullScreenPaper = dialog?.paperFullScreen as CSSObject;
      const backdrop = components?.MuiBackdrop?.styleOverrides
        ?.root as CSSObject;
      const scrim = backdrop["&:not(.MuiBackdrop-invisible)"] as CSSObject;

      for (const [name, style] of [
        ["AppBar", appBar],
        ["Dialog root", dialogRoot],
        ["Dialog paper", dialogPaper],
        ["Dialog full-screen paper", fullScreenPaper],
        ["Backdrop", backdrop],
      ] as const) {
        if (!style) continue;
        for (const key of layoutKeys)
          expect(style, `${name} ${key}`).not.toHaveProperty(key);
      }

      expect(appBar).toMatchObject({
        borderRadius: "0 0 18px 18px",
        "--prismode-optic-profile": "surface",
        "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))":
          {
            backdropFilter: expect.stringContaining("blur(1.5px)"),
          },
      });
      const appBarDecoration = appBar[
        "&.MuiAppBar-positionSticky::after, &.MuiAppBar-positionFixed::after, &.MuiAppBar-positionAbsolute::after"
      ] as CSSObject;
      expect(appBarDecoration).toMatchObject({
        content: '""',
        position: "absolute",
        insetInline: 12,
        insetBlockStart: "100%",
        height: 12,
        pointerEvents: "none",
      });

      expect(dialogPaper).toMatchObject({
        borderRadius: "22px",
        "--prismode-optic-profile": "panel",
        "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))":
          {
            backdropFilter: expect.stringContaining("blur(20px)"),
          },
      });
      expect(fullScreenPaper).toEqual({ borderRadius: 0 });
      expect(scrim.backgroundColor).toBe(
        dark ? "rgb(0 0 0 / 45%)" : "rgb(21 29 42 / 26%)",
      );
      expect(scrim).not.toHaveProperty("backdropFilter");
      expect(scrim).not.toHaveProperty("WebkitBackdropFilter");

      // Modal owns focus, portal and Backdrop behavior; its consumer chooses
      // the actual presentation surface (for example, GlassSurface).
      expect(components?.MuiModal).toBeUndefined();
    },
  );

  it("uses an explicit pixel radius for the compositional surface", () => {
    const panel = glassStyles(true, true);
    expect(panel).toMatchObject({
      position: "relative",
      isolation: "isolate",
      borderRadius: "22px",
    });
    expect(panel["&::before"]).toMatchObject({
      pointerEvents: "none",
      position: "absolute",
    });
  });

  it("preserves real fallback surfaces, high contrast and reduced motion", () => {
    const panel = glassStyles(true, true);
    expect(panel.backgroundColor).toBe("#202630");
    expect(
      panel["@media (prefers-reduced-transparency: reduce)"],
    ).toMatchObject({
      backgroundColor: "#202630",
      backgroundImage: "none",
      backdropFilter: "none",
    });
    expect(panel["@media (forced-colors: active)"]).toMatchObject({
      backgroundColor: "Canvas",
      color: "CanvasText",
      boxShadow: "none",
    });
    expect(panel["@media (prefers-reduced-motion: reduce)"]).toMatchObject({
      animation: "none",
    });
  });

  it("registers custom button variants on MUI component, not root style overrides", () => {
    const button = liquidGlass(true).components?.MuiButton;
    expect(button?.variants).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ props: { variant: "tonal" } }),
        expect.objectContaining({ props: { variant: "elevated" } }),
      ]),
    );
    expect(button?.styleOverrides?.root).not.toHaveProperty("variants");
  });
});
