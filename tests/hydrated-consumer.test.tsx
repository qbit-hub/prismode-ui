import { useState } from "react";
import { act, fireEvent, screen } from "@testing-library/react";
import { Button, Dialog, DialogTitle, Paper } from "@mui/material";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { PrismodeProvider, usePrismode } from "../packages/prismode-ui/src";

function Consumer() {
  const { setMode } = usePrismode();
  const [open, setOpen] = useState(false);
  return (
    <Paper>
      <label>
        Consumer note
        <input defaultValue="SSR note" />
      </label>
      <Button onClick={() => setMode("dark")}>Consumer dark</Button>
      <Button onClick={() => setOpen(true)}>Consumer dialog</Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="hydrated-title"
      >
        <DialogTitle id="hydrated-title">Hydrated overlay</DialogTitle>
      </Dialog>
    </Paper>
  );
}

it("hydrates a nested package consumer in place and leaves MUI portals functional", async () => {
  const content = (
    <PrismodeProvider
      initialDesignSystem="liquidGlass"
      initialMode="light"
      storageKey={null}
    >
      <PrismodeProvider
        initialDesignSystem="liquidGlass"
        initialMode="light"
        storageKey={null}
      >
        <Consumer />
      </PrismodeProvider>
    </PrismodeProvider>
  );
  const container = document.body.appendChild(document.createElement("div"));
  container.innerHTML = renderToString(content);
  const input = container.querySelector("input");
  const recover = vi.fn();
  let root: Root | undefined;
  try {
    await act(async () => {
      root = hydrateRoot(container, content, { onRecoverableError: recover });
    });
    expect(recover).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Consumer note")).toBe(input);
    fireEvent.change(input!, { target: { value: "Keep this" } });
    fireEvent.click(screen.getByRole("button", { name: "Consumer dark" }));
    expect(screen.getByLabelText("Consumer note")).toBe(input);
    expect(input).toHaveValue("Keep this");
    fireEvent.click(screen.getByRole("button", { name: "Consumer dialog" }));
    const dialog = await screen.findByRole("dialog", {
      name: "Hydrated overlay",
    });
    expect(container.contains(dialog)).toBe(false);
    expect(dialog.closest("body")).toBe(document.body);
    expect(document.querySelector("feDisplacementMap")).toBeNull();
  } finally {
    await act(async () => {
      root?.unmount();
    });
    container.remove();
  }
});
