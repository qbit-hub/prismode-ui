import "./md3-compat";
import {
  argbFromHex,
  argbFromLstar,
  hexFromArgb,
  lstarFromArgb,
} from "@material/material-color-utilities";
import { createTheme, type Theme } from "@mui/material/styles";
import { createMD3Theme } from "./vendor/md3-next/theme";
import { generateColorTokens } from "./color";
import type { PrismodeThemeOptions } from "./types";
import { liquidGlass } from "./systems";
import { liquidMaterials } from "./material-tokens";
function neutralTone(hex: string) {
  return hexFromArgb(argbFromLstar(lstarFromArgb(argbFromHex(hex))));
}

export function createPrismodeTheme(options: PrismodeThemeOptions = {}) {
  return createPrismodeThemeWithOptics(options);
}

export function createPrismodeThemeWithOptics(
  {
    designSystem = "material3",
    seed = "#6750A4",
    mode = "system",
  }: PrismodeThemeOptions,
  owner?: string,
) {
  if (!/^#[0-9a-f]{6}$/i.test(seed))
    throw new TypeError(
      "Prismode seed must be a six-digit hex color (#RRGGBB)",
    );
  const resolvedMode = mode === "dark" ? "dark" : "light";
  if (designSystem === "material2")
    return createTheme({ palette: { mode: resolvedMode } });
  if (designSystem === "material3")
    return alignMaterial3Switch(createMD3Theme({ seed, mode })[resolvedMode]);
  const dark = resolvedMode === "dark";
  const glass = liquidMaterials(dark);
  const tokens = generateColorTokens(seed, resolvedMode);
  const t = /^#([0-9a-f]{2})\1\1$/i.test(seed)
    ? {
        ...tokens,
        primary: neutralTone(tokens.primary),
        onPrimary: neutralTone(tokens.onPrimary),
        secondary: neutralTone(tokens.secondary),
        onSecondary: neutralTone(tokens.onSecondary),
      }
    : tokens;
  return createTheme({
    motion: { reducedMotion: "system" },
    palette: {
      mode: resolvedMode,
      contrastThreshold: 4.5,
      primary: { main: t.primary, contrastText: t.onPrimary },
      secondary: { main: t.secondary, contrastText: t.onSecondary },
      error: { main: t.error, contrastText: t.onError },
      background: {
        default: glass.canvas,
        paper: glass.content,
      },
      text: { primary: t.onSurface, secondary: t.onSurfaceVariant },
      divider: t.outlineVariant,
    },
    ...liquidGlass(dark, owner, t.primary),
  });
}

function alignMaterial3Switch(theme: Theme): Theme {
  const original = theme.components?.MuiSwitch;
  return {
    ...theme,
    components: {
      ...theme.components,
      MuiSwitch: {
        ...original,
        styleOverrides: {
          ...original?.styleOverrides,
          // Include the outline in the 32px track even without CssBaseline.
          track: [original?.styleOverrides?.track, { boxSizing: "border-box" }],
          switchBase: [
            original?.styleOverrides?.switchBase,
            {
              // The base changes height with the thumb. Center it independently
              // of MUI's checked transform, which moves along the inline axis.
              top: "50%",
              translate: "0 -50%",
              "&.Mui-disabled .MuiSwitch-thumb": { opacity: 0.6 },
              "&.Mui-checked.Mui-disabled + .MuiSwitch-track": {
                opacity: 0.38,
              },
            },
          ],
        },
      },
    },
  };
}
