import { galleryImage } from "./gallery-image";
import { useState } from "react";
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  AppBar,
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  Menu,
  MenuItem,
  Paper,
  Stack,
  Toolbar,
  Typography,
} from "@mui/material";
import { usePrismode } from "@qbit.click/prismode-ui";
import type { GalleryDemoProps } from "./gallery-inventory";

function AccordionDemo() {
  return (
    <Box>
      <Accordion disableGutters>
        <AccordionSummary
          id="gallery-accordion-trigger"
          aria-controls="gallery-accordion-panel"
          expandIcon={<span aria-hidden="true">⌄</span>}
        >
          Shipping details
        </AccordionSummary>
        <AccordionDetails>
          Local pickup is available on weekdays.
        </AccordionDetails>
      </Accordion>
      <Accordion disabled disableGutters>
        <AccordionSummary
          id="gallery-locked-accordion"
          aria-controls="gallery-locked-panel"
        >
          Tracking locked
        </AccordionSummary>
        <AccordionDetails>Tracking is unavailable.</AccordionDetails>
      </Accordion>
    </Box>
  );
}

const routes = [
  {
    name: "Pine Ridge",
    distance: "4.2 km",
    level: "Easy · 1 hour",
    image: galleryImage("ridge.png"),
  },
  {
    name: "Salt Dunes",
    distance: "7.6 km",
    level: "Moderate · 2 hours",
    image: galleryImage("dunes.png"),
  },
  {
    name: "West Cliffs",
    distance: "8.1 km",
    level: "Moderate · 2 hours",
    image: galleryImage("cliffs.png"),
  },
  {
    name: "Juniper Inlet",
    distance: "5.4 km",
    level: "Easy · 1 hour",
    image: galleryImage("inlet.png"),
  },
];

export function ScrollingToolbar({ direction }: GalleryDemoProps) {
  const { designSystem } = usePrismode();
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [saved, setSaved] = useState(false);
  const [shortFirst, setShortFirst] = useState(false);
  const items = saved
    ? routes.filter((route) => route.level.startsWith("Easy"))
    : [...routes];
  if (shortFirst)
    items.sort(
      (a, b) => Number.parseFloat(a.distance) - Number.parseFloat(b.distance),
    );
  return (
    <Box
      component="section"
      aria-label="Trail planner"
      sx={{
        bgcolor: "background.default",
        border: 1,
        borderColor: "divider",
        borderRadius: "20px",
        overflow: "hidden",
        position: "relative",
      }}
    >
      <Box
        role="region"
        aria-label="Scrollable trail routes"
        tabIndex={0}
        data-testid="trail-scroll"
        sx={{ height: 358, overflowY: "auto", scrollPaddingBlockStart: "72px" }}
      >
        <AppBar
          component="div"
          position="sticky"
          color="default"
          elevation={0}
          data-testid="trail-toolbar"
          sx={{
            insetBlockStart: 8,
            insetInline: 8,
            width: "auto",
            borderRadius: "20px",
          }}
        >
          <Toolbar
            variant="dense"
            disableGutters
            sx={{ px: 1.5, py: 0.5, gap: 0.5, minWidth: 0 }}
          >
            <Typography noWrap variant="subtitle2" sx={{ flex: 1 }}>
              Trail planner
            </Typography>
            <Button
              size="small"
              variant={
                saved
                  ? designSystem === "material2"
                    ? "contained"
                    : "tonal"
                  : "text"
              }
              aria-pressed={saved}
              onClick={() => setSaved(!saved)}
            >
              Easy routes
            </Button>
            <Button
              size="small"
              aria-label="Trail options"
              aria-haspopup="menu"
              aria-expanded={Boolean(anchor)}
              onClick={(event) => setAnchor(event.currentTarget)}
            >
              More
            </Button>
          </Toolbar>
        </AppBar>
        <Stack
          component="ul"
          spacing={1}
          sx={{ listStyle: "none", p: 1, pt: 1, m: 0 }}
        >
          {items.map(({ name, distance, level, image }) => (
            <Box
              component="li"
              key={name}
              sx={{
                display: "grid",
                gridTemplateColumns: "minmax(65px, 28%) minmax(0, 1fr)",
                gap: 1.5,
                alignItems: "center",
                p: 1,
                bgcolor: "background.paper",
                borderRadius: "14px",
              }}
            >
              <Box
                component="img"
                src={image}
                alt=""
                sx={{
                  width: "100%",
                  height: 88,
                  objectFit: "cover",
                  borderRadius: "8px",
                }}
              />
              <Box>
                <Typography component="p" variant="subtitle2">
                  {name}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {level}
                </Typography>
                <Typography variant="body2" sx={{ mt: 0.5, fontWeight: 650 }}>
                  {distance}
                </Typography>
              </Box>
            </Box>
          ))}
        </Stack>
      </Box>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        slotProps={{
          paper: { dir: direction },
          list: { "aria-label": "Trail options" },
        }}
      >
        <MenuItem
          selected={!shortFirst}
          onClick={() => {
            setShortFirst(false);
            setAnchor(null);
          }}
        >
          Featured order
        </MenuItem>
        <MenuItem
          selected={shortFirst}
          onClick={() => {
            setShortFirst(true);
            setAnchor(null);
          }}
        >
          Shortest first
        </MenuItem>
      </Menu>
    </Box>
  );
}

function AppBarDemo(props: GalleryDemoProps) {
  return <ScrollingToolbar {...props} />;
}

function CardDemo() {
  const [pinned, setPinned] = useState(false);
  return (
    <Card variant="outlined">
      <CardContent>
        <Typography variant="subtitle1">Weekend itinerary</Typography>
        <Typography variant="body2" color="text.secondary">
          Two walks and a market stop.
        </Typography>
      </CardContent>
      <CardActions>
        <Button
          size="small"
          aria-pressed={pinned}
          onClick={() => setPinned(!pinned)}
        >
          {pinned ? "Unpin itinerary" : "Pin itinerary"}
        </Button>
      </CardActions>
    </Card>
  );
}

function PaperDemo() {
  const [elevated, setElevated] = useState(false);
  return (
    <Stack spacing={1.5}>
      <Paper
        elevation={elevated ? 6 : 0}
        sx={{ p: 2, bgcolor: "background.default" }}
      >
        <Typography variant="body2">Elevation {elevated ? 6 : 0}</Typography>
      </Paper>
      <Button
        size="small"
        aria-pressed={elevated}
        onClick={() => setElevated(!elevated)}
      >
        Raise paper
      </Button>
    </Stack>
  );
}

export const surfaceDemos = {
  Accordion: AccordionDemo,
  "App Bar": AppBarDemo,
  Card: CardDemo,
  Paper: PaperDemo,
};

export default surfaceDemos;
