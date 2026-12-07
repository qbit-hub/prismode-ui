import React, { type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import {
  AppBar,
  Box,
  Button,
  Card,
  Dialog,
  Drawer,
  Paper,
  Typography,
} from "@mui/material";
import { GlassSurface, PrismodeProvider } from "@qbit.click/prismode-ui";

const query = new URLSearchParams(location.search);
const mode = query.get("mode") === "dark" ? "dark" : "light";
const seed = query.get("seed") === "gray" ? "#707070" : "#6750A4";
const localBacking = query.get("backed") === "true";
const surfaceBackdrops = ["#ffffff", "#101114", "#6f7988", "#e9c3a1"];
const buttonBackdrops = ["#ffffff", "#000000", "#6f7988", "#e9c3a1"];

function Ink({ children }: { children: ReactNode }) {
  return <span data-contrast-ink>{children}</span>;
}

function Surface({ role, children }: { role: string; children: ReactNode }) {
  switch (role) {
    case "AppBar":
      return <AppBar position="static">{children}</AppBar>;
    case "Paper":
      return <Paper>{children}</Paper>;
    case "Card":
      return <Card>{children}</Card>;
    default:
      return (
        <GlassSurface enhanced={role === "Enhanced GlassSurface"}>
          {children}
        </GlassSurface>
      );
  }
}

function Matrix() {
  return (
    <main className="matrix">
      {["AppBar", "Paper", "Card", "GlassSurface", "Enhanced GlassSurface"].map(
        (role) => (
          <section key={role} className="row">
            <h2>{role}</h2>
            {surfaceBackdrops.map((backdrop) => (
              <div
                className="swatch"
                style={{ backgroundColor: backdrop }}
                data-case={role}
                data-backdrop={backdrop}
                key={backdrop}
              >
                <Surface role={role}>
                  <Typography component="div" className="content">
                    {localBacking && role.endsWith("GlassSurface") ? (
                      <Box
                        component="span"
                        sx={{ bgcolor: "background.paper", px: 1, py: 0.5 }}
                      >
                        <Ink>Readable text</Ink>
                      </Box>
                    ) : (
                      <Ink>Readable text</Ink>
                    )}
                  </Typography>
                </Surface>
              </div>
            ))}
          </section>
        ),
      )}
      <section className="row">
        <h2>Tonal Button</h2>
        {buttonBackdrops.map((backdrop) => (
          <div
            className="swatch"
            style={{ backgroundColor: backdrop }}
            data-case="Tonal Button"
            data-backdrop={backdrop}
            key={backdrop}
          >
            <Button variant="tonal" color="primary">
              <Ink>Tonal action</Ink>
            </Button>
          </div>
        ))}
      </section>
      <section className="row">
        <h2>Button focus</h2>
        {(["paper", "default"] as const).map((color) => (
          <Box
            className="swatch"
            sx={{ bgcolor: `background.${color}` }}
            data-case="Focus"
            data-backdrop={color}
            key={color}
          >
            <Button>Keyboard focus</Button>
          </Box>
        ))}
      </section>
      <section className="row">
        <h2>Pattern</h2>
        {["AppBar", "Card", "GlassSurface", "Enhanced GlassSurface"].map(
          (role) => (
            <div className="swatch pattern" data-pattern={role} key={role}>
              <Surface role={role}>
                <Typography component="div" className="content">
                  <Ink>Readable text</Ink>
                </Typography>
              </Surface>
            </div>
          ),
        )}
      </section>
    </main>
  );
}

function Overlay({ role }: { role: string }) {
  const content = (
    <Typography component="div" className="content">
      <Ink>Readable text</Ink>
    </Typography>
  );
  if (role === "Dialog" || role === "Dialog without scrim") {
    return (
      <Dialog
        open
        hideBackdrop={role === "Dialog without scrim"}
        aria-label={role}
        slotProps={{ paper: { className: "overlay" } }}
      >
        {content}
      </Dialog>
    );
  }
  return (
    <Drawer
      open
      variant={role === "Docked Drawer" ? "permanent" : "temporary"}
      slotProps={{ paper: { className: "overlay drawer" } }}
    >
      {content}
    </Drawer>
  );
}

const overlay = query.get("overlay");
if (overlay) document.body.style.backgroundColor = query.get("backdrop")!;

createRoot(document.querySelector("#root")!).render(
  <PrismodeProvider
    initialDesignSystem="liquidGlass"
    initialMode={mode}
    initialSeed={seed}
    storageKey={null}
  >
    {overlay ? <Overlay role={overlay} /> : <Matrix />}
  </PrismodeProvider>,
);
