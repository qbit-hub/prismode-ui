import { useRef, useState, type MouseEvent } from "react";
import {
  Box,
  Button,
  ButtonGroup,
  ClickAwayListener,
  Collapse,
  Fade,
  InitColorSchemeScript,
  FormControl,
  InputLabel,
  OutlinedInput,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Modal,
  NoSsr,
  Paper,
  Popover,
  Popper,
  Portal,
  ScopedCssBaseline,
  Stack,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { GlassSurface } from "@qbit.click/prismode-ui";
import type { GalleryDemoProps } from "./gallery-inventory";

function ClickAwayDemo() {
  const [open, setOpen] = useState(false);
  return (
    <ClickAwayListener onClickAway={() => setOpen(false)}>
      <Stack
        spacing={1}
        onKeyDown={(event) => {
          if (event.key === "Escape") setOpen(false);
        }}
      >
        <Button
          aria-expanded={open}
          aria-controls={open ? "core-click-away-note" : undefined}
          onClick={() => setOpen(!open)}
        >
          {open ? "Hide note" : "Show note"}
        </Button>
        {open && (
          <Paper variant="outlined" sx={{ p: 1 }} id="core-click-away-note">
            Click outside this example or press Escape.
          </Paper>
        )}
      </Stack>
    </ClickAwayListener>
  );
}

function CssBaselineDemo() {
  const [reset, setReset] = useState(true);
  const sample = (
    <Box
      sx={{
        width: 120,
        px: 2,
        py: 1,
        border: 1,
        borderColor: "divider",
        boxSizing: "inherit",
      }}
    >
      Sample
    </Box>
  );
  return (
    <Stack spacing={1}>
      <Box sx={{ boxSizing: "content-box" }}>
        {reset ? <ScopedCssBaseline>{sample}</ScopedCssBaseline> : sample}
      </Box>
      <Button
        size="small"
        aria-pressed={reset}
        onClick={() => setReset(!reset)}
      >
        Apply scoped reset
      </Button>
    </Stack>
  );
}

function ColorSchemeScriptDemo() {
  const [preview, setPreview] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  async function show(mode: "light" | "dark") {
    setLoading(true);
    setError(false);
    try {
      const { renderToStaticMarkup } = await import("react-dom/server");
      const script = renderToStaticMarkup(
        <InitColorSchemeScript
          defaultMode={mode}
          attribute="data-preview-scheme"
          modeStorageKey="prismode-gallery-preview-mode"
          colorSchemeStorageKey="prismode-gallery-preview-scheme"
        />,
      );
      // Parsed as the first script in an isolated document before its sample content paints.
      setPreview(`<!doctype html><html lang="en"><head><meta charset="utf-8"><style>
        html { font: 14px system-ui; background: #f6f2ff; color: #221b35; }
        html[data-preview-scheme="dark"] { background: #231c36; color: #f6f2ff; }
        p { margin: 12px; } .dark { display: none; }
        [data-preview-scheme="dark"] .dark { display: inline; }
        [data-preview-scheme="dark"] .light { display: none; }
        </style></head><body>${script}<p>Initial paint: <span class="light">light</span><span class="dark">dark</span></p></body></html>`);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }
  return (
    <Stack spacing={1}>
      <ButtonGroup size="small" aria-label="Preview initial color scheme">
        <Button disabled={loading} onClick={() => void show("light")}>
          Try light
        </Button>
        <Button disabled={loading} onClick={() => void show("dark")}>
          Try dark
        </Button>
      </ButtonGroup>
      {error && (
        <Typography variant="body2">Preview could not load.</Typography>
      )}
      {preview && (
        <Box
          component="iframe"
          title="Initial color scheme preview"
          srcDoc={preview}
          sx={{
            width: "100%",
            height: 56,
            border: 1,
            borderColor: "divider",
            borderRadius: 1,
          }}
        />
      )}
    </Stack>
  );
}

function ModalDemo({ direction }: GalleryDemoProps) {
  const [nestedOpen, setNestedOpen] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Open sample modal
      </Button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="core-modal-title"
        sx={{ display: "grid", placeItems: "center" }}
      >
        <GlassSurface
          enhanced
          role="dialog"
          aria-modal="true"
          aria-labelledby="core-modal-title"
          dir={direction}
          tabIndex={-1}
          sx={{ p: 3, width: "min(320px, calc(100vw - 32px))" }}
        >
          <Stack spacing={2}>
            <Typography variant="h6" id="core-modal-title">
              Custom modal contents
            </Typography>
            <Button onClick={() => setNestedOpen(true)}>
              Open nested dialog
            </Button>
            <Button onClick={() => setOpen(false)}>Close sample modal</Button>
          </Stack>
        </GlassSurface>
      </Modal>
      <Dialog
        open={nestedOpen}
        onClose={() => setNestedOpen(false)}
        aria-labelledby="core-modal-nested-title"
        slotProps={{ paper: { dir: direction } }}
      >
        <DialogTitle id="core-modal-nested-title">Nested review</DialogTitle>
        <DialogContent>
          The top modal owns focus until this review is closed.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setNestedOpen(false)}>
            Close nested dialog
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function NoSsrDemo() {
  const [show, setShow] = useState(false);
  return (
    <Stack spacing={1}>
      <Button size="small" aria-expanded={show} onClick={() => setShow(!show)}>
        {show ? "Hide client content" : "Mount client content"}
      </Button>
      {show && (
        <NoSsr
          defer
          fallback={
            <Typography variant="body2">Waiting for the client…</Typography>
          }
        >
          <Typography variant="body2">Mounted only in the browser.</Typography>
        </NoSsr>
      )}
    </Stack>
  );
}

function PopoverDemo({ direction }: GalleryDemoProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <>
      <Button
        variant="outlined"
        aria-haspopup="dialog"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? "core-popover-panel" : undefined}
        onClick={(event: MouseEvent<HTMLButtonElement>) =>
          setAnchor(event.currentTarget)
        }
      >
        Open anchored note
      </Button>
      <Popover
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        anchorOrigin={{
          vertical: "bottom",
          horizontal: direction === "rtl" ? "right" : "left",
        }}
        transformOrigin={{
          vertical: "top",
          horizontal: direction === "rtl" ? "right" : "left",
        }}
        slotProps={{
          paper: {
            id: "core-popover-panel",
            dir: direction,
            role: "dialog",
            "aria-modal": true,
            "aria-label": "Anchored note",
            sx: { p: 2 },
          },
        }}
      >
        <Stack spacing={1}>
          <Typography variant="body2">
            This note follows its trigger.
          </Typography>
          <Button size="small" onClick={() => setAnchor(null)}>
            Close anchored note
          </Button>
        </Stack>
      </Popover>
    </>
  );
}

function PopperDemo({ direction }: GalleryDemoProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  return (
    <ClickAwayListener onClickAway={() => setAnchor(null)}>
      <Box
        onKeyDown={(event) => {
          if (event.key === "Escape") setAnchor(null);
        }}
      >
        <Button
          variant="outlined"
          aria-expanded={Boolean(anchor)}
          aria-controls={anchor ? "core-popper-note" : undefined}
          onClick={(event) => setAnchor(anchor ? null : event.currentTarget)}
        >
          Toggle inline help
        </Button>
        <Popper
          open={Boolean(anchor)}
          anchorEl={anchor}
          placement="bottom-start"
          sx={{ zIndex: "tooltip" }}
        >
          <Paper
            id="core-popper-note"
            dir={direction}
            role="note"
            sx={{ p: 1.5, mt: 0.5, maxWidth: 220 }}
          >
            The rest of the page stays interactive.
          </Paper>
        </Popper>
      </Box>
    </ClickAwayListener>
  );
}

function PortalDemo() {
  const destination = useRef<HTMLDivElement>(null);
  const [show, setShow] = useState(false);
  return (
    <Stack spacing={1}>
      <Box>
        <Button size="small" aria-pressed={show} onClick={() => setShow(!show)}>
          Send to destination
        </Button>
        {show && (
          <Portal container={() => destination.current}>
            <Typography variant="body2">Rendered in destination.</Typography>
          </Portal>
        )}
      </Box>
      <Box
        ref={destination}
        aria-label="Portal destination"
        sx={{
          p: 1,
          minHeight: 40,
          border: "1px dashed",
          borderColor: "divider",
          borderRadius: 1,
        }}
      />
    </Stack>
  );
}

function TextareaAutosizeDemo() {
  // OutlinedInput’s multiline slot uses MUI TextareaAutosize.
  return (
    <FormControl fullWidth>
      <InputLabel htmlFor="core-auto-notes">Growing notes</InputLabel>
      <OutlinedInput
        id="core-auto-notes"
        label="Growing notes"
        multiline
        minRows={2}
        maxRows={5}
      />
    </FormControl>
  );
}

function TransitionsDemo() {
  const [show, setShow] = useState(false);
  const reducedMotion = useMediaQuery("(prefers-reduced-motion: reduce)");
  const duration = reducedMotion ? 0 : 240;
  return (
    <Stack spacing={1}>
      <Button size="small" aria-expanded={show} onClick={() => setShow(!show)}>
        {show ? "Hide transition samples" : "Play transitions"}
      </Button>
      <Collapse in={show} timeout={duration} unmountOnExit>
        <Paper variant="outlined" sx={{ p: 1 }}>
          Collapse
        </Paper>
      </Collapse>
      <Fade in={show} timeout={duration} unmountOnExit>
        <Paper variant="outlined" sx={{ p: 1 }}>
          Fade
        </Paper>
      </Fade>
    </Stack>
  );
}

function MediaQueryDemo() {
  const [wideQuery, setWideQuery] = useState(false);
  const width = wideQuery ? 1100 : 600;
  const matches = useMediaQuery(`(min-width: ${width}px)`);
  return (
    <Stack spacing={1}>
      <Typography variant="body2" aria-live="polite">
        Viewport ≥ {width}px: {matches ? "matched" : "not matched"}
      </Typography>
      <Button size="small" onClick={() => setWideQuery(!wideQuery)}>
        Change breakpoint
      </Button>
    </Stack>
  );
}

export const utilityDemos = {
  "Click-Away Listener": ClickAwayDemo,
  "CSS Baseline": CssBaselineDemo,
  InitColorSchemeScript: ColorSchemeScriptDemo,
  Modal: ModalDemo,
  "No SSR": NoSsrDemo,
  Popover: PopoverDemo,
  Popper: PopperDemo,
  Portal: PortalDemo,
  "Textarea Autosize": TextareaAutosizeDemo,
  Transitions: TransitionsDemo,
  useMediaQuery: MediaQueryDemo,
};

export default utilityDemos;
