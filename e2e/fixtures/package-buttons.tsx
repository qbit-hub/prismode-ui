import React from "react";
import { createRoot } from "react-dom/client";
import { Button, ButtonGroup } from "@mui/material";
import { PrismodeProvider, usePrismode } from "@qbit.click/prismode-ui";

function Buttons() {
  const { designSystem, setDesignSystem, seed, setSeed } = usePrismode();
  return (
    <>
      <label>
        Design{" "}
        <select
          value={designSystem}
          onChange={(event) =>
            setDesignSystem(
              event.target.value === "material3" ? "material3" : "liquidGlass",
            )
          }
        >
          <option value="material3">Material 3</option>
          <option value="liquidGlass">Liquid Glass</option>
        </select>
      </label>
      <output aria-label="Seed">{seed}</output>
      <input
        aria-label="Change seed"
        type="color"
        value={seed}
        onChange={(event) => setSeed(event.target.value)}
      />
      <main>
        <div className="stage">
          <Button variant="outlined">Outline</Button>
        </div>
        <div className="stage">
          <Button variant="tonal">Save copy</Button>
        </div>
        <div className="stage">
          <Button variant="elevated">Keep draft</Button>
        </div>
        <div className="stage">
          <Button variant="contained" data-prismode-glass="clear">
            Shift backdrop
          </Button>
        </div>
        <div className="stage">
          <Button variant="tonal" data-prismode-glass="clear">
            Clear tonal
          </Button>
        </div>
        <div className="stage">
          <Button variant="elevated" data-prismode-glass="clear">
            Clear elevated
          </Button>
        </div>
        <div className="stage">
          <Button variant="outlined" data-prismode-glass="clear">
            Clear outlined
          </Button>
        </div>
        <div className="stage">
          <Button variant="text" data-prismode-glass="clear">
            Clear text
          </Button>
        </div>
        <div className="stage flat">
          <Button variant="contained">Save draft</Button>
        </div>
        <div className="stage flat">
          <Button variant="outlined" color="error">
            Discard
          </Button>
        </div>
        <div className="stage flat">
          <Button variant="contained" color="error">
            Delete draft
          </Button>
        </div>
        <div className="stage flat">
          <Button variant="text">Reset</Button>
        </div>
        <div className="stage">
          <Button variant="tonal" disabled>
            Disabled
          </Button>
        </div>
        <div className="stage">
          <Button variant="outlined" data-prismode-glass="clear" loading>
            Saving
          </Button>
        </div>
        <div className="stage">
          <Button variant="elevated" disableElevation>
            Flat elevation
          </Button>
        </div>
        <div className="stage">
          <ButtonGroup variant="outlined" aria-label="Size">
            <Button data-prismode-glass="clear" aria-pressed="true">
              Small
            </Button>
            <Button data-prismode-glass="clear" disabled>
              Large
            </Button>
          </ButtonGroup>
        </div>
        <div className="stage flat">
          <Button variant="outlined">Flat outline</Button>
        </div>
        <div className="stage flat">
          <Button variant="tonal">Flat tonal</Button>
        </div>
        <div className="stage flat">
          <Button variant="elevated">Flat elevated</Button>
        </div>
        <div className="stage">
          <Button
            variant="outlined"
            data-prismode-glass="clear"
            loading
            loadingPosition="start"
          >
            Saving at start
          </Button>
        </div>
        <div className="stage">
          <Button
            variant="outlined"
            data-prismode-glass="clear"
            loading
            loadingPosition="end"
          >
            Saving at end
          </Button>
        </div>
        <div className="stage">
          <Button variant="tonal" data-prismode-glass="clear" loading>
            Saving tonal
          </Button>
        </div>
      </main>
    </>
  );
}

const dark = new URLSearchParams(location.search).get("mode") === "dark";
createRoot(document.querySelector("#root")!).render(
  <PrismodeProvider
    initialDesignSystem="material3"
    initialSeed="#5269a5"
    initialMode={dark ? "dark" : "light"}
    storageKey={null}
  >
    <Buttons />
  </PrismodeProvider>,
);
