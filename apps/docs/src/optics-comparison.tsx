import { useCallback, useEffect, useId, useState } from "react";
import Link from "@docusaurus/Link";
import {
  AppBar,
  Box,
  Button,
  FormControlLabel,
  Paper,
  Switch,
  Typography,
  type SxProps,
  type Theme,
} from "@mui/material";
import {
  GlassSurface,
  PrismodeProvider,
  type ResolvedMode,
} from "@qbit.click/prismode-ui";
import { LensStage, type LensBindings } from "./optics-lens-stage";

const referenceButton = {
  height: 56,
  px: "40px",
  "&&&&": {
    border: "1px solid transparent",
    "--prismode-dalim-fill": "transparent",
  },
} satisfies SxProps<Theme>;
const lens = {
  display: "grid",
  placeItems: "center",
  width: "min(256px, calc(100% - 64px))",
  aspectRatio: "1",
  borderRadius: "var(--optics-radius, 128px)",
  fontWeight: 650,
  "&[data-prismode-sdf], &[data-liquid-lens]": {
    backgroundColor: "transparent",
    backgroundImage: "none",
    border: "1px solid currentColor",
    boxShadow:
      "0 4px 8px rgb(0 0 0 / 25%), inset 0 -10px 25px rgb(0 0 0 / 15%)",
  },
  "&[data-liquid-lens]": {
    backdropFilter:
      "var(--lq-lens) blur(0.25px) contrast(1.2) brightness(1.05) saturate(1.1)",
  },
} satisfies SxProps<Theme>;

function ClippedSpecimen({ bindings }: { bindings: LensBindings }) {
  const { ref: specimen } = bindings;
  useEffect(() => {
    const element = specimen.current!;
    const ns = "http://www.w3.org/2000/svg";
    const transfer = document.createElementNS(ns, "feComponentTransfer");
    transfer.setAttribute("in", "sdf-map");
    transfer.setAttribute("result", "clipped-map");
    for (const name of ["feFuncR", "feFuncG"] as const) {
      const channel = document.createElementNS(ns, name);
      channel.setAttribute("type", "linear");
      channel.setAttribute("slope", "4");
      channel.setAttribute("intercept", "-1.5");
      transfer.append(channel);
    }
    const clipped = document.createElementNS(ns, "feDisplacementMap");
    clipped.setAttribute("in", "SourceGraphic");
    clipped.setAttribute("in2", "clipped-map");
    clipped.setAttribute("xChannelSelector", "R");
    clipped.setAttribute("yChannelSelector", "G");

    const mapObserver = new MutationObserver(syncScale);
    let displacement: Element | null = null;
    function syncScale() {
      // Reproduce Appendix A's clipping at the same calibrated strength:
      // half the peak as scale quadruples channel excursions from neutral.
      clipped.setAttribute(
        "scale",
        String(Number(displacement?.getAttribute("scale")) / 4),
      );
    }
    function connect() {
      mapObserver.disconnect();
      const id = element.style
        .getPropertyValue("--prismode-sdf-backdrop")
        .match(/#([\w-]+)/)?.[1];
      const filter = id ? document.getElementById(id) : null;
      displacement =
        filter?.querySelector('feDisplacementMap[in2="sdf-map"]') ?? null;
      if (!filter || !displacement) return;
      syncScale();
      filter.append(transfer, clipped);
      mapObserver.observe(displacement, {
        attributes: true,
        attributeFilter: ["scale"],
      });
    }
    const elementObserver = new MutationObserver(connect);
    elementObserver.observe(element, {
      attributes: true,
      attributeFilter: ["data-prismode-sdf"],
    });
    connect();
    return () => {
      elementObserver.disconnect();
      mapObserver.disconnect();
      transfer.remove();
      clipped.remove();
    };
  }, [specimen]);
  return (
    <GlassSurface {...bindings} sx={lens} data-testid="clipped-lens">
      <span>Liquid Glass</span>
    </GlassSurface>
  );
}

export function OpticsComparison({
  mode,
  direction = "ltr",
  embedded = false,
  followsDocsMode = false,
}: {
  mode: ResolvedMode;
  direction?: "ltr" | "rtl";
  embedded?: boolean;
  followsDocsMode?: boolean;
}) {
  const [panel, setPanel] = useState(false);
  const [reset, setReset] = useState(0);
  const instructions = useId();
  const buttonHeading = useId();
  const lensHeading = useId();
  const stage = { instructions, reset };
  const transformTheme = useCallback(
    (theme: Theme) => ({ ...theme, direction }),
    [direction],
  );
  return (
    <PrismodeProvider
      key={mode}
      initialDesignSystem="liquidGlass"
      initialMode={mode}
      storageKey={null}
      transformTheme={transformTheme}
    >
      <Box
        className={embedded ? "optics-page optics-embedded" : "optics-page"}
        data-mode={mode}
        component={embedded ? "section" : "main"}
        sx={(theme) => ({
          bgcolor: embedded ? "transparent" : "background.default",
          color: "text.primary",
          "--optics-ink": theme.palette.text.primary,
          "--optics-paper": theme.palette.background.paper,
          "--optics-line": theme.palette.divider,
          "--optics-muted": theme.palette.text.secondary,
          "--optics-selected": theme.palette.primary.main,
          "--optics-selected-ink": theme.palette.primary.contrastText,
        })}
      >
        <header className="optics-header">
          <Typography className="optics-title" component="h1">
            Liquid Glass comparison
          </Typography>
          <p>Compare refraction and blur over the same fixed pattern.</p>
          <nav className="optics-nav" aria-label="Comparison settings">
            {!embedded && <Link to="/">Documentation</Link>}
            {embedded && (
              <Link
                to="/optics-lab/"
                aria-current={followsDocsMode ? "page" : undefined}
              >
                Docs mode ({mode === "dark" ? "Dark" : "Light"})
              </Link>
            )}
            <Link
              to={`/optics-lab/${embedded ? "" : "benchmark/"}light/`}
              aria-current={
                !followsDocsMode && mode === "light" ? "page" : undefined
              }
            >
              Light
            </Link>
            <Link
              to={`/optics-lab/${embedded ? "" : "benchmark/"}dark/`}
              aria-current={
                !followsDocsMode && mode === "dark" ? "page" : undefined
              }
            >
              Dark
            </Link>
            {embedded && (
              <Link to={`/optics-lab/benchmark/${mode}/`}>
                Full-page benchmark
              </Link>
            )}
          </nav>
        </header>
        <section className="optics-section" aria-labelledby={buttonHeading}>
          <Typography
            className="optics-heading"
            component="h2"
            id={buttonHeading}
          >
            Button refraction
          </Typography>
          <div className="optics-grid">
            <figure>
              <figcaption>Previous root treatment</figcaption>
              <div
                className="optics-pattern"
                data-testid="previous-button-stage"
              >
                <Button
                  variant="contained"
                  data-prismode-glass="clear"
                  sx={[
                    referenceButton,
                    {
                      "&&&&": {
                        borderRadius: "999px",
                        border: "1px solid transparent",
                        boxShadow: "var(--prismode-dalim-rim)",
                        "--prismode-optic-profile": "dalim-button",
                      },
                      "&&&&::before, &&&&::after": { display: "none" },
                      "@media (prefers-reduced-transparency: no-preference) and (forced-colors: none)":
                        {
                          backdropFilter:
                            "var(--prismode-dalim-lens, blur(4px))",
                        },
                    },
                  ]}
                >
                  Liquid Glass
                </Button>
              </div>
            </figure>
            <figure>
              <figcaption>
                Liquefy lens with shared geometry · 56 px reference height
              </figcaption>
              <div
                className="optics-pattern"
                data-testid="layered-button-stage"
              >
                <PrismodeProvider
                  initialDesignSystem="liquidGlass"
                  initialMode={mode}
                  storageKey={null}
                  transformTheme={transformTheme}
                >
                  <Button
                    data-prismode-glass="clear"
                    variant="contained"
                    sx={referenceButton}
                  >
                    Liquid Glass
                  </Button>
                </PrismodeProvider>
              </div>
            </figure>
          </div>
        </section>
        <section className="optics-section" aria-labelledby={lensHeading}>
          <Typography
            className="optics-heading"
            component="h2"
            id={lensHeading}
          >
            Surface lenses
          </Typography>
          <p id={instructions}>
            Drag each lens or focus it and use the arrow keys.
          </p>
          <div className="optics-tools">
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={panel}
                  onChange={(_, checked) => setPanel(checked)}
                />
              }
              label="Show panel corners"
            />
            <button
              type="button"
              onClick={() => setReset((count) => count + 1)}
            >
              Reset positions
            </button>
          </div>
          <div
            key={String(panel)}
            className="optics-grid optics-grid-lenses"
            data-panel={panel || undefined}
          >
            <LensStage
              name="liquefy"
              caption="Liquefy rim displacement"
              {...stage}
            >
              {(bindings) => (
                <AppBar
                  {...bindings}
                  component="div"
                  position="static"
                  color="default"
                  elevation={0}
                  sx={lens}
                  data-testid="liquefy-lens"
                >
                  <span>Liquid Glass</span>
                </AppBar>
              )}
            </LensStage>
            <LensStage
              name="sdf"
              caption="SDF lens with calibrated signed encoding"
              {...stage}
            >
              {(bindings) => (
                <GlassSurface {...bindings} sx={lens} data-testid="sdf-lens">
                  <span>Liquid Glass</span>
                </GlassSurface>
              )}
            </LensStage>
            <LensStage
              name="clipped"
              caption="SDF lens with clipped encoding (matched strength)"
              {...stage}
            >
              {(bindings) => <ClippedSpecimen bindings={bindings} />}
            </LensStage>
            <LensStage
              name="blur"
              caption="Blur only · matching post-processing"
              {...stage}
            >
              {(bindings) => (
                <Paper
                  {...bindings}
                  elevation={0}
                  data-testid="blur-lens"
                  sx={[
                    lens,
                    {
                      "@media (prefers-reduced-transparency: no-preference) and (forced-colors: none)":
                        {
                          backgroundColor: "transparent",
                          border: "1px solid currentColor",
                          backdropFilter:
                            "blur(0.25px) contrast(1.2) brightness(1.05) saturate(1.1)",
                          boxShadow:
                            "0 4px 8px rgb(0 0 0 / 25%), inset 0 -10px 25px rgb(0 0 0 / 15%)",
                        },
                    },
                  ]}
                >
                  <span>Liquid Glass</span>
                </Paper>
              )}
            </LensStage>
          </div>
        </section>
      </Box>
    </PrismodeProvider>
  );
}
