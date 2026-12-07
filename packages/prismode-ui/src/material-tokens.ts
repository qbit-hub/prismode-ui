export const supportsBackdrop =
  "@supports ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))";
export const reducedTransparency =
  "@media (prefers-reduced-transparency: reduce)";
export const forcedColors = "@media (forced-colors: active)";
export const reducedMotion = "@media (prefers-reduced-motion: reduce)";

export function liquidMaterials(dark: boolean) {
  return {
    canvas: dark ? "#10151e" : "#edf2fa",
    content: dark ? "#202630" : "#ffffff",
    quiet: dark ? "#292d32" : "#eff0f1",
    ink: dark ? "#f5f6f8" : "#191c21",
    secondary: dark ? "#b5bbc4" : "#525a65",
    boundary: dark ? "#9299a4" : "#6d7480",
    solid: dark ? "#202630" : "#f4f7fc",
    buttonClear: dark ? "rgb(21 25 32 / 65%)" : "rgb(250 252 255 / 56%)",
    buttonClearHover: dark ? "rgb(20 23 30 / 68%)" : "rgb(251 253 255 / 59%)",
    scrim: dark ? "rgb(0 0 0 / 45%)" : "rgb(21 29 42 / 26%)",
    radius: { compact: 10, field: 12 },
  };
}
