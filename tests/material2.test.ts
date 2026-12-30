import { createTheme } from "@mui/material/styles";
import { expect, it } from "vitest";
import { createPrismodeTheme } from "../packages/prismode-ui/src/theme";

it.each(["light", "dark", "system"] as const)(
  "preserves the unmodified MUI baseline in %s mode",
  (mode) => {
    const expected = createTheme({
      palette: { mode: mode === "dark" ? "dark" : "light" },
    });
    for (const seed of ["#6750A4", "#0088ff"]) {
      const actual = createPrismodeTheme({
        designSystem: "material2",
        mode,
        seed,
      });
      expect(JSON.parse(JSON.stringify(actual))).toEqual(
        JSON.parse(JSON.stringify(expected)),
      );
      expect(actual.typography.pxToRem(16)).toBe(
        expected.typography.pxToRem(16),
      );
    }
  },
);
