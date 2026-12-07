import { forwardRef, useEffect, useRef } from "react";
import Box, { type BoxProps } from "@mui/material/Box";
import { useTheme } from "@mui/material/styles";
import { useForkRef } from "@mui/material/utils";
import { glassStyles, sdfSurfaceStyles } from "./glass";
import { useLiquidGlass } from "./provider";
import { attachSdfLens } from "./sdf-lens";
export interface GlassSurfaceProps extends Omit<BoxProps, "component"> {
  /** Add a light veil to the SDF lens, or strengthen the static glass paint. */
  enhanced?: boolean;
}
export const GlassSurface = forwardRef<HTMLDivElement, GlassSurfaceProps>(
  function GlassSurface({ enhanced = false, sx, ...props }, ref) {
    const theme = useTheme();
    const liquid = useLiquidGlass();
    const dark = theme.palette.mode === "dark";
    const element = useRef<HTMLDivElement>(null);
    const rootRef = useForkRef(ref, element);
    useEffect(() => {
      if (liquid && element.current) return attachSdfLens(element.current);
    }, [liquid]);
    return (
      <Box
        ref={rootRef}
        data-prismode-glass={enhanced ? "enhanced" : "standard"}
        {...props}
        sx={[
          liquid
            ? sdfSurfaceStyles(dark, enhanced)
            : glassStyles(dark, enhanced),
          ...(Array.isArray(sx) ? sx : [sx]),
        ]}
      />
    );
  },
);
