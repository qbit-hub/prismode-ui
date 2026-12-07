import { useState } from "react";
import {
  Alert,
  Backdrop,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  LinearProgress,
  Skeleton,
  Snackbar,
  Stack,
  Typography,
} from "@mui/material";
import type { GalleryDemoProps } from "./gallery-inventory";

function AlertDemo() {
  const [visible, setVisible] = useState(true);
  return (
    <Stack spacing={1}>
      {visible ? (
        <Alert severity="warning" onClose={() => setVisible(false)}>
          Storage is almost full.
        </Alert>
      ) : (
        <Button size="small" onClick={() => setVisible(true)}>
          Restore warning
        </Button>
      )}
      <Alert severity="success" variant="outlined">
        Changes saved locally.
      </Alert>
    </Stack>
  );
}

function BackdropDemo() {
  const [open, setOpen] = useState(false);
  return (
    <Box
      sx={{
        position: "relative",
        minHeight: 80,
        display: "grid",
        placeItems: "center",
      }}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) setOpen(false);
      }}
    >
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Dim preview
      </Button>
      <Backdrop
        open={open}
        sx={{ position: "absolute", zIndex: 1, borderRadius: 1 }}
      >
        {open && (
          <Button autoFocus variant="contained" onClick={() => setOpen(false)}>
            Clear backdrop
          </Button>
        )}
      </Backdrop>
    </Box>
  );
}

function DialogDemo({ direction }: GalleryDemoProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Review draft
      </Button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="gallery-dialog-title"
        slotProps={{ paper: { dir: direction } }}
      >
        <DialogTitle id="gallery-dialog-title">Review draft</DialogTitle>
        <DialogContent>
          Confirm that the local fixture is ready to review.
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Close review</Button>
        </DialogActions>
      </Dialog>
    </>
  );
}

function ProgressDemo() {
  const [value, setValue] = useState(25);
  const [pending, setPending] = useState(false);
  return (
    <Stack spacing={1.5}>
      <LinearProgress
        variant={pending ? "indeterminate" : "determinate"}
        value={value}
        aria-label="Upload progress"
      />
      <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
        <CircularProgress
          size={26}
          variant="determinate"
          value={value}
          aria-label="Upload completion"
        />
        <Typography variant="body2">{value}% complete</Typography>
      </Stack>
      <Button
        size="small"
        onClick={() => setValue(value === 100 ? 0 : value + 25)}
      >
        {value === 100 ? "Reset upload" : "Advance upload"}
      </Button>
      <Button
        size="small"
        aria-pressed={pending}
        onClick={() => setPending(!pending)}
      >
        Unknown duration
      </Button>
    </Stack>
  );
}

function SkeletonDemo() {
  const [loading, setLoading] = useState(true);
  return (
    <Stack spacing={1}>
      <Box sx={{ minHeight: 52 }} aria-busy={loading}>
        {loading ? (
          <>
            <Skeleton width="80%" />
            <Skeleton width="55%" />
          </>
        ) : (
          <Typography>River trail guide</Typography>
        )}
      </Box>
      <Button size="small" onClick={() => setLoading(!loading)}>
        {loading ? "Reveal article" : "Show loading state"}
      </Button>
    </Stack>
  );
}

function SnackbarDemo() {
  const [open, setOpen] = useState(false);
  const [archived, setArchived] = useState(false);
  return (
    <>
      <Button
        variant="outlined"
        onClick={() => {
          setArchived(true);
          setOpen(true);
        }}
      >
        Archive sample
      </Button>
      {archived && <Typography variant="body2">Sample archived</Typography>}
      <Snackbar
        open={open}
        onClose={(_, reason) => {
          if (reason !== "clickaway") setOpen(false);
        }}
        message="Sample archived"
        action={
          <Button
            size="small"
            onClick={() => {
              setArchived(false);
              setOpen(false);
            }}
          >
            Undo archive
          </Button>
        }
      />
    </>
  );
}

export const feedbackDemos = {
  Alert: AlertDemo,
  Backdrop: BackdropDemo,
  Dialog: DialogDemo,
  Progress: ProgressDemo,
  Skeleton: SkeletonDemo,
  Snackbar: SnackbarDemo,
};

export default feedbackDemos;
