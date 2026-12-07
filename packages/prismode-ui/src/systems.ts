import type { ThemeOptions } from "@mui/material/styles";
import type { CSSObject } from "@emotion/react";
import { opticalOwner, opticalProfile } from "./reference-optics";
import {
  liquidMaterials,
  supportsBackdrop as supported,
  reducedTransparency as reduced,
  forcedColors as forced,
  reducedMotion as still,
} from "./material-tokens";

const accent = "var(--prismode-accent)";
const mix = (color: string, amount: number, other = "transparent") =>
  `color-mix(in srgb, ${color} ${amount}%, ${other})`;

// DALIM LiquidButton's original layered shadows, translated from Tailwind.
const dalimRim = {
  light:
    "0 0 6px rgba(0,0,0,.03), 0 2px 6px rgba(0,0,0,.08), inset 3px 3px .5px -3px rgba(0,0,0,.9), inset -3px -3px .5px -3px rgba(0,0,0,.85), inset 1px 1px 1px -.5px rgba(0,0,0,.6), inset -1px -1px 1px -.5px rgba(0,0,0,.6), inset 0 0 6px 6px rgba(0,0,0,.12), inset 0 0 2px 2px rgba(0,0,0,.06), 0 0 12px rgba(255,255,255,.15)",
  dark: "0 0 8px rgba(0,0,0,.03), 0 2px 6px rgba(0,0,0,.08), inset 3px 3px .5px -3.5px rgba(255,255,255,.09), inset -3px -3px .5px -3.5px rgba(255,255,255,.85), inset 1px 1px 1px -.5px rgba(255,255,255,.6), inset -1px -1px 1px -.5px rgba(255,255,255,.6), inset 0 0 6px 6px rgba(255,255,255,.12), inset 0 0 2px 2px rgba(255,255,255,.06), 0 0 12px rgba(0,0,0,.15)",
};

const dalimInk = "var(--variant-textColor, currentColor)";
const dalimFill = "--prismode-dalim-fill";
const dalimHover = "--prismode-dalim-hover";
const dalimForeground = "--prismode-dalim-foreground";
const unshieldedPanel = "--prismode-unshielded-panel";
const inactiveButton =
  ".Mui-disabled, .MuiButton-loading, [aria-disabled='true']";
const standaloneButton = "&:where(:not(.MuiButtonGroup-grouped))";
const clearCenteredLoading =
  "[data-prismode-glass='clear'].MuiButton-loadingPositionCenter";

function dalimButton(dark: boolean, owner: string, solid: string): CSSObject {
  // Both pseudo-elements are behind MUI's foreground, including unwrapped
  // text, loading indicators and the native ButtonBase ripple.
  const layer: CSSObject = {
    content: '""',
    pointerEvents: "none",
    position: "absolute",
    inset: 0,
  };
  const backdrop = "var(--prismode-dalim-lens, blur(4px))";
  const tokens = liquidMaterials(dark);
  // MUI makes the label transparent only during centered loading.
  const visibleLabel = "&:where(:not(.MuiButton-loadingPositionCenter))";
  return {
    [opticalOwner]: owner,
    [opticalProfile]: "dalim-button",
    "--prismode-dalim-lens": "initial",
    "--prismode-dalim-rim": dalimRim[dark ? "dark" : "light"],
    position: "relative",
    isolation: "isolate",
    backgroundColor: solid,
    borderRadius: "6px",
    color: `var(${dalimForeground}, ${dalimInk})`,
    fontWeight: 500,
    minHeight: 36,
    "&.MuiButton-sizeSmall": { minHeight: 32 },
    "&.MuiButton-sizeLarge": { minHeight: 40 },
    transition: "scale 300ms, color 300ms",
    boxShadow: "none",
    "&:active, &:hover, &.Mui-focusVisible": { boxShadow: "none" },
    "&.Mui-focusVisible": {
      outline: `3px solid ${mix(dalimInk, dark ? 50 : 76, "white")}`,
      outlineOffset: 2,
    },
    "&::before": { ...layer, zIndex: -2, borderRadius: "inherit" },
    "&::after": {
      ...layer,
      zIndex: -1,
      borderRadius: "999px",
      backgroundColor: `var(${dalimFill}, transparent)`,
      boxShadow: "var(--prismode-dalim-rim)",
      transition: "background-color 300ms, box-shadow 300ms",
    },
    "&[data-prismode-glass='clear']:where(:not(.MuiButton-contained.MuiButton-colorError))":
      {
        [dalimFill]: tokens.buttonClear,
        [dalimHover]: tokens.buttonClearHover,
        [visibleLabel]: { color: tokens.ink },
      },
    [supported]: {
      backgroundColor: "transparent",
      "&::before": { WebkitBackdropFilter: backdrop, backdropFilter: backdrop },
    },
    "@media (hover: hover)": {
      [`&:hover:not(${inactiveButton})::after`]: {
        backgroundColor: `var(${dalimHover}, ${mix(dalimInk, 12)})`,
      },
    },
    [`&:is(${inactiveButton})`]: {
      opacity: 0.5,
      "&::before": { WebkitBackdropFilter: "none", backdropFilter: "none" },
      "&::after": { backgroundColor: "transparent" },
    },
    [still]: { transition: "none", "&::after": { transition: "none" } },
    [reduced]: {
      backgroundColor: solid,
      "&::before": { WebkitBackdropFilter: "none", backdropFilter: "none" },
    },
    [forced]: {
      color: "ButtonText",
      backgroundColor: "ButtonFace",
      border: "1px solid ButtonText",
      "&::before, &::after": { display: "none" },
      "&.Mui-focusVisible": { outlineColor: "Highlight" },
      [`&:is(${inactiveButton})`]: {
        color: "GrayText",
        borderColor: "GrayText",
        opacity: 1,
      },
      [`&${clearCenteredLoading}`]: {
        // Keep the hidden label paint when the browser forces text colors.
        forcedColorAdjust: "none",
        color: "transparent",
        "& .MuiButton-loadingIndicator": { color: "GrayText" },
      },
    },
  };
}

function material(dark: boolean, owner: string, color: string) {
  const solid = dark ? "#202630" : "#f4f7fc";
  const ink = dark ? "#f4f7fc" : "#172033";
  const line = dark ? "rgb(255 255 255 / 23%)" : "rgb(18 35 60 / 26%)";
  const sheen = dark ? "rgb(255 255 255 / 35%)" : "rgb(255 255 255 / 93%)";
  const shade = dark ? "rgb(0 0 0 / 35%)" : "rgb(31 44 73 / 22%)";
  const inset = `inset 0 .75px 0 ${sheen}, inset 0 -1px 0 ${shade}`;
  const regular = dark ? "rgb(255 255 255 / 12%)" : "rgb(255 255 255 / 55%)";
  const liquidSolid = dark ? "#1e263c" : "#eff4ff";
  const contentFill = dark ? mix(liquidSolid, 67, regular) : regular;
  const unshieldedFill = mix(liquidSolid, 67);
  const focus = `2px solid ${mix(accent, 72, "white")}`;
  const pane = (
    profile: string,
    fill: string,
    filter: string,
    options: CSSObject,
  ): CSSObject => ({
    [opticalOwner]: owner,
    [opticalProfile]: profile,
    "--lq-lens": "initial",
    "--prismode-accent": color,
    backgroundColor: solid,
    backgroundImage: "none",
    color: ink,
    border: `1px solid ${line}`,
    ...options,
    [supported]: {
      backgroundColor: fill,
      WebkitBackdropFilter: filter,
      backdropFilter: filter,
    },
    [reduced]: {
      backgroundColor: solid,
      backgroundImage: "none",
      WebkitBackdropFilter: "none",
      backdropFilter: "none",
    },
    [forced]: {
      color: "CanvasText",
      backgroundColor: "Canvas",
      borderColor: "CanvasText",
      backgroundImage: "none",
      boxShadow: "none",
      WebkitBackdropFilter: "none",
      backdropFilter: "none",
    },
    [still]: { transition: "none", animation: "none" },
  });
  // Each MUI slot follows its corresponding Liquefy CSS selector, preserving
  // native MUI geometry and using the same upstream lens engine.
  const fx = (base: string) => `${base} var(--lq-lens, )`;
  const surface = (radius: string, raised = false, fill = regular) =>
    pane(
      "surface",
      fill,
      fx(
        raised
          ? dark
            ? "blur(2px) saturate(1.4) brightness(1.05)"
            : "blur(7px) saturate(1.7)"
          : "blur(1.5px) saturate(1.4) brightness(1.05)",
      ),
      {
        borderRadius: radius,
        boxShadow: `0 16px 40px ${shade}, 0 2px 8px ${shade}, ${inset}`,
      },
    );
  const control = (radius: string, fill = "transparent") =>
    pane("control", fill, fx("saturate(1.08)"), {
      borderRadius: radius,
      boxShadow: inset,
      "&.Mui-focusVisible": { outline: focus, outlineOffset: 3 },
    });
  const checked = {
    backgroundColor: mix(accent, 26),
    borderColor: mix(accent, 58, "rgb(255 255 255 / 20%)"),
    boxShadow: `0 4px 12px ${mix(accent, 16)}, inset 0 .75px 0 rgb(255 255 255 / 28%)`,
  };
  const fieldStyle = pane(
    "control",
    `var(--prismode-field-fill, transparent)`,
    fx("saturate(1.08)"),
    {
      border: "1px solid transparent",
      borderRadius: "12px",
      boxShadow: `${inset}, 0 8px 20px ${mix(shade, 52)}`,
      "& .MuiOutlinedInput-notchedOutline": { borderColor: line },
      "&.Mui-focused": {
        "--prismode-field-fill": mix(accent, dark ? 2 : 1.5),
        boxShadow: `0 7px 18px ${mix(accent, 7)}, inset 0 .75px 0 rgb(255 255 255 / 10%)`,
      },
      "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
        borderColor: mix(accent, 32, line),
      },
    },
  );
  const menu = pane(
    "surface",
    mix(liquidSolid, 72),
    fx("blur(14px) saturate(1.5) brightness(1.04)"),
    {
      borderRadius: "16px",
      boxShadow: `0 18px 44px ${shade}, ${inset}`,
    },
  );
  const panel = (radius: string) =>
    pane(
      "panel",
      `var(${unshieldedPanel}, ${mix(liquidSolid, dark ? 58 : 54)})`,
      fx("blur(20px) saturate(1.7) brightness(1.06)"),
      {
        [unshieldedPanel]: "initial",
        borderRadius: radius,
        boxShadow: `0 16px 40px ${shade}, ${inset}`,
      },
    );
  const tooltip = pane(
    "surface",
    mix(liquidSolid, 62),
    fx("blur(10px) saturate(1.4)"),
    {
      borderRadius: "10px",
      boxShadow: `0 10px 26px ${shade}, inset 0 .75px 0 ${sheen}`,
      fontSize: "0.76rem",
      fontWeight: 600,
    },
  );
  return {
    ...liquidMaterials(dark),
    solid,
    ink,
    line,
    sheen,
    shade,
    inset,
    focus,
    pane,
    surface,
    contentSurface: (radius: string, raised = false) =>
      surface(radius, raised, contentFill),
    unshieldedFill,
    control,
    checked,
    fieldStyle,
    menu,
    panel,
    tooltip,
    fx,
  };
}

export function liquidGlass(
  dark: boolean,
  owner = "none",
  color = dark ? "#d0bcff" : "#6750a4",
): Pick<ThemeOptions, "shape" | "typography" | "components"> {
  const m = material(dark, owner, color);
  const vars = { "--prismode-accent": color };
  const focus = {
    "&.Mui-focusVisible": { outline: m.focus, outlineOffset: 3 },
  };
  const noScrim = ":not(:has(> .MuiBackdrop-root:not(.MuiBackdrop-invisible)))";
  const panelContrast = { [unshieldedPanel]: m.unshieldedFill };
  return {
    shape: { borderRadius: 20 },
    typography: {
      fontFamily:
        'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      h1: { fontSize: "3.5rem", fontWeight: 650, letterSpacing: "-0.04em" },
      h4: { fontWeight: 650 },
      button: { textTransform: "none", fontWeight: 600 },
    },
    components: {
      // Paper/Card/AppBar: LiquidSurface/GlassCard/GlassDock.
      MuiPaper: { styleOverrides: { root: m.contentSurface("22px") } },
      MuiCard: { styleOverrides: { root: m.contentSurface("26px", true) } },
      MuiAppBar: {
        styleOverrides: {
          root: {
            ...m.contentSurface("18px"),
            borderRadius: "0 0 18px 18px",
            "&.MuiAppBar-positionSticky::after, &.MuiAppBar-positionFixed::after, &.MuiAppBar-positionAbsolute::after":
              {
                content: '""',
                position: "absolute",
                insetInline: 12,
                insetBlockStart: "100%",
                height: 12,
                opacity: 0.65,
                pointerEvents: "none",
                background: `linear-gradient(${m.shade}, transparent)`,
                [forced]: { display: "none" },
              },
          },
        },
      },
      MuiButton: {
        styleOverrides: {
          root: {
            ...vars,
            ...focus,
            [forced]: { "&.Mui-focusVisible": { outlineColor: "Highlight" } },
            [standaloneButton]: dalimButton(dark, owner, m.solid),
          },
          contained: {
            "@media (hover: hover) and (prefers-reduced-motion: no-preference)":
              {
                [`${standaloneButton}:hover:not(${inactiveButton}, .MuiButton-colorError)`]:
                  {
                    scale: "1.05",
                  },
              },
          },
          outlined: ({ theme }) => ({
            [dalimFill]: theme.palette.background.paper,
            [dalimHover]: mix(dalimInk, 12, theme.palette.background.paper),
            borderColor: theme.palette.divider,
          }),
          text: {
            [dalimHover]: mix(dalimInk, 16),
            "&:any-link": {
              [dalimHover]: "transparent",
              textUnderlineOffset: "4px",
              "&:hover": { textDecoration: "underline" },
            },
          },
        },
        variants: [
          {
            props: { variant: "contained", color: "error" },
            style: ({ theme }) => ({
              [dalimForeground]: theme.palette.error.contrastText,
              [dalimFill]: theme.palette.error.main,
              [dalimHover]: mix(theme.palette.error.main, 90, m.solid),
              [forced]: { color: "ButtonText" },
            }),
          },
          {
            props: { variant: "tonal" },
            style: {
              [dalimFill]: mix(dalimInk, 20, m.solid),
              [dalimHover]: mix(dalimInk, 30, m.solid),
            },
          },
          {
            props: { variant: "tonal", color: "primary" },
            style: ({ theme }) => ({
              [dalimForeground]: theme.palette.secondary.main,
              [dalimFill]: mix(theme.palette.secondary.main, 20, m.solid),
              [dalimHover]: mix(theme.palette.secondary.main, 30, m.solid),
              ...(dark
                ? {}
                : {
                    [`${standaloneButton}:where(:not(${inactiveButton}, [data-prismode-glass='clear']))`]:
                      {
                        // Keep the seed hue while compensating for the inset rim.
                        [dalimForeground]: mix(
                          theme.palette.secondary.main,
                          88,
                          "#000000",
                        ),
                      },
                  }),
              "@media (hover: hover)": {
                [`${standaloneButton}:hover:not(${inactiveButton}, [data-prismode-glass='clear'])`]:
                  {
                    [dalimForeground]: mix(
                      theme.palette.secondary.main,
                      dark ? 49 : 73,
                      dark ? "#ffffff" : "#000000",
                    ),
                  },
              },
              [forced]: { color: "ButtonText" },
              [`&.Mui-disabled:where(:not(${clearCenteredLoading}))`]: {
                color: theme.palette.action.disabled,
                [forced]: { color: "GrayText" },
              },
            }),
          },
          {
            props: { variant: "elevated" },
            style: {
              [dalimFill]: mix(dalimInk, 6, m.solid),
              [dalimHover]: mix(dalimInk, 16, m.solid),
              "&:not(.MuiButton-disableElevation)::after": {
                boxShadow: `var(--prismode-dalim-rim), 0 5px 12px ${m.shade}`,
              },
            },
          },
        ],
      },
      // LiquidIconButton.
      MuiIconButton: {
        styleOverrides: {
          root: {
            ...m.control("14px"),
            boxShadow: `0 8px 20px ${mix(m.shade, 40)}, ${m.inset}`,
            "&:hover": {
              backgroundColor: mix(accent, 8),
              borderColor: mix(accent, 28, m.line),
            },
          },
        },
      },
      // LiquidTextField and LiquidSelect trigger/popup/menu-item styles.
      MuiOutlinedInput: { styleOverrides: { root: m.fieldStyle } },
      MuiMenu: { styleOverrides: { paper: m.menu } },
      MuiMenuItem: {
        styleOverrides: {
          root: {
            ...vars,
            borderRadius: "9px",
            minHeight: 37,
            fontSize: "0.86rem",
            fontWeight: 550,
            "&.Mui-focusVisible, &:hover": { backgroundColor: mix(accent, 14) },
            "&.Mui-selected": {
              backgroundColor: mix(accent, 12),
              color: mix(accent, 60, m.ink),
              fontWeight: 650,
            },
          },
        },
      },
      // LiquidDialog and LiquidDrawer. Positioning and focus remain MUI's.
      MuiDrawer: {
        styleOverrides: {
          root: dark
            ? {
                [`&.MuiDrawer-docked > .MuiDrawer-paper, &.MuiDrawer-modal${noScrim} > .MuiDrawer-paper`]:
                  panelContrast,
              }
            : undefined,
          paper: m.panel("20px"),
        },
      },
      MuiDialog: {
        styleOverrides: {
          root: dark
            ? {
                [`&${noScrim} > .MuiDialog-container > .MuiDialog-paper`]:
                  panelContrast,
              }
            : undefined,
          paper: m.panel("22px"),
          paperFullScreen: { borderRadius: 0 },
        },
      },
      // LiquidSwitch track and thumb; don't change hit targets or transforms.
      MuiSwitch: {
        styleOverrides: {
          track: {
            ...m.control("10px"),
            opacity: 1,
            boxShadow: `${m.inset}, 0 5px 12px rgb(4 9 24 / 8%)`,
          },
          thumb: {
            borderRadius: "7px",
            border: "1px solid rgb(255 255 255 / 42%)",
            backgroundColor: mix(color, 16, "rgb(255 255 255 / 78%)"),
            boxShadow: "0 2px 6px rgb(3 8 22 / 18%)",
            [forced]: { borderColor: "CanvasText" },
          },
          switchBase: {
            "&.Mui-checked + .MuiSwitch-track": {
              backgroundColor: mix(accent, 3),
              borderColor: mix(accent, 30, m.line),
              boxShadow: `0 6px 16px ${mix(accent, 8)}, inset 0 .75px 0 rgb(255 255 255 / 14%)`,
              opacity: 1,
              [reduced]: { backgroundColor: m.solid },
              [forced]: {
                backgroundColor: "Canvas",
                borderColor: "Highlight",
                boxShadow: "none",
              },
            },
            "&.Mui-checked .MuiSwitch-thumb": {
              boxShadow: `0 2px 8px ${mix(accent, 14, "rgb(3 8 22 / 20%)")}`,
            },
            [still]: { transition: "none" },
            ...focus,
          },
        },
      },
      MuiCheckbox: {
        styleOverrides: {
          root: {
            ...m.control("7px"),
            padding: 1,
            "&.Mui-checked, &.MuiCheckbox-indeterminate": {
              ...m.checked,
              color: m.ink,
              [reduced]: { backgroundColor: m.solid },
              [forced]: {
                backgroundColor: "Canvas",
                borderColor: "Highlight",
                color: "Highlight",
                boxShadow: "none",
              },
            },
          },
        },
      },
      MuiRadio: {
        styleOverrides: {
          root: {
            ...m.control("50%"),
            padding: 1,
            "&.Mui-checked": {
              borderColor: m.checked.borderColor,
              boxShadow: m.checked.boxShadow,
              color: mix(accent, 78, "white"),
              [forced]: {
                borderColor: "Highlight",
                color: "Highlight",
                boxShadow: "none",
              },
            },
          },
        },
      },
      // LiquidTabs' gradient underline, driven by MUI's own indicator geometry.
      MuiTabs: {
        styleOverrides: {
          root: { ...vars, borderBottom: `1px solid ${mix(m.line, 70)}` },
          indicator: {
            height: "2.5px",
            borderRadius: "3px 3px 0 0",
            backgroundImage: `linear-gradient(90deg, ${mix(accent, 88, "white")}, ${mix(accent, 52, "white")})`,
            boxShadow: `0 0 10px ${mix(accent, 44)}`,
            [forced]: {
              backgroundColor: "Highlight",
              backgroundImage: "none",
              boxShadow: "none",
              forcedColorAdjust: "none",
            },
            [still]: { transition: "none" },
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            ...focus,
            ...vars,
            borderRadius: "9px 9px 0 0",
            minHeight: 36,
            textTransform: "none",
            fontSize: "0.88rem",
            fontWeight: 650,
            "&:hover, &.Mui-selected": { color: m.ink },
            "&.Mui-focusVisible": { outline: m.focus, outlineOffset: -2 },
            [still]: { transition: "none" },
          },
        },
      },
      // LiquidChip, LiquidBadge, LiquidAlert and LiquidTooltip.
      MuiChip: {
        styleOverrides: {
          root: {
            ...m.control("999px", mix(accent, 1.4)),
            borderColor: mix(accent, 22, m.line),
            fontSize: "0.82rem",
            fontWeight: 600,
          },
        },
      },
      MuiBadge: {
        styleOverrides: {
          badge: ({ theme, ownerState }) => {
            const color = ownerState.color ?? "default";
            const tint =
              color === "default" ? "#ff5d73" : theme.palette[color].main;
            return {
              border: `1.5px solid ${mix(m.solid, 80)}`,
              backgroundColor: mix(tint, 88, "white"),
              boxShadow: `0 3px 8px ${mix(tint, 30)}`,
              color: theme.palette.getContrastText(tint),
              fontWeight: 750,
              [forced]: {
                backgroundColor: "Canvas",
                color: "CanvasText",
                borderColor: "CanvasText",
                boxShadow: "none",
              },
            };
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            ...m.pane(
              "control",
              mix("var(--prismode-alert-tint, transparent)", 6),
              m.fx(
                dark ? "blur(6px) saturate(1.4)" : "blur(9px) saturate(1.7)",
              ),
              {
                borderRadius: "15px",
                boxShadow: `0 10px 26px ${mix(m.shade, 56)}, inset 0 .75px 0 ${m.sheen}`,
                borderColor: `var(--prismode-alert-line, ${m.line})`,
              },
            ),
            "& .MuiAlert-icon": {
              color: `var(--prismode-alert-icon, ${m.ink})`,
              opacity: 0.76,
            },
            ...Object.fromEntries(
              Object.entries({
                success: "#4fd8a4",
                warning: "#f4b64f",
                error: "#ff5d73",
              }).map(([severity, tint]) => [
                `&.MuiAlert-color${severity[0].toUpperCase()}${severity.slice(1)}`,
                {
                  "--prismode-alert-tint": tint,
                  "--prismode-alert-line": mix(tint, 32, m.line),
                  "--prismode-alert-icon": mix(tint, 82, m.ink),
                },
              ]),
            ),
          },
        },
      },
      MuiTooltip: { styleOverrides: { tooltip: m.tooltip } },
      // Recipes added for gallery families outside the recovered preset.
      MuiAccordion: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            boxShadow: "none",
            border: `1px solid ${m.line}`,
          },
        },
      },
      MuiBottomNavigation: { styleOverrides: { root: m.surface("20px") } },
      MuiBottomNavigationAction: {
        styleOverrides: {
          root: {
            ...focus,
            borderRadius: m.radius.compact,
            color: m.secondary,
            "&.Mui-selected": {
              color: m.ink,
              backgroundColor: mix(accent, 15),
            },
          },
        },
      },
      MuiButtonGroup: {
        styleOverrides: {
          root: { borderRadius: 999, boxShadow: "none" },
          grouped: {
            "&.Mui-focusVisible": { zIndex: 1 },
            "&:active": { transform: "none" },
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: { backgroundColor: m.quiet, borderRadius: m.radius.field },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            ...focus,
            textTransform: "none",
            borderRadius: m.radius.field,
            color: m.ink,
            "&.Mui-selected": {
              color: m.ink,
              backgroundColor: mix(color, 19, m.content),
            },
          },
        },
      },
      MuiFab: {
        styleOverrides: {
          root: {
            ...focus,
            borderRadius: 999,
            boxShadow: `0 4px 12px ${m.shade}`,
          },
        },
      },
      MuiFilledInput: {
        styleOverrides: {
          root: {
            borderStartStartRadius: m.radius.field,
            borderStartEndRadius: m.radius.field,
          },
        },
      },
      MuiAutocomplete: {
        styleOverrides: {
          paper: m.menu,
          option: {
            borderRadius: m.radius.compact,
            marginInline: 4,
            '&[aria-selected="true"]': { fontWeight: 650 },
          },
        },
      },
      MuiPopover: { styleOverrides: { paper: m.menu } },
      MuiBackdrop: {
        styleOverrides: {
          root: {
            "&:not(.MuiBackdrop-invisible)": { backgroundColor: m.scrim },
          },
        },
      },
      MuiSnackbarContent: { styleOverrides: { root: m.menu } },
      MuiSlider: {
        styleOverrides: {
          rail: { backgroundColor: m.boundary, opacity: 1 },
          track: { border: 0 },
          thumb: {
            backgroundColor: m.content,
            border: `1px solid ${m.boundary}`,
            boxShadow: `0 1px 3px ${m.shade}`,
            "&.Mui-active": { boxShadow: `0 2px 8px ${m.shade}, ${m.inset}` },
            "&.Mui-focusVisible": { outline: m.focus, outlineOffset: 2 },
            [still]: { transition: "none" },
          },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            ...focus,
            borderRadius: m.radius.compact,
            "&.Mui-selected": { backgroundColor: mix(color, 16, m.content) },
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: { fontWeight: 650, backgroundColor: m.quiet },
          root: { borderBottomColor: m.line },
        },
      },
      MuiPaginationItem: {
        styleOverrides: {
          root: {
            ...focus,
            "&.Mui-selected": { backgroundColor: mix(color, 20, m.content) },
          },
        },
      },
      MuiLinearProgress: {
        styleOverrides: {
          root: { borderRadius: 99, backgroundColor: m.quiet },
          bar1: { [still]: { transition: "none", animation: "none" } },
          bar2: { [still]: { transition: "none", animation: "none" } },
        },
      },
      MuiCircularProgress: {
        styleOverrides: {
          root: { [still]: { animation: "none" } },
          circle: { [still]: { animation: "none" } },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: {
            backgroundColor: m.quiet,
            [still]: { animation: "none", "&::after": { animation: "none" } },
          },
        },
      },
    },
  };
}
