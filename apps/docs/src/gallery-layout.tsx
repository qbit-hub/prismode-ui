import { galleryImage } from "./gallery-image";
import { useState } from "react";
import {
  Box,
  Button,
  ButtonBase,
  Container,
  Grid,
  ImageList,
  ImageListItem,
  Stack,
  Typography,
} from "@mui/material";

const tiles = ["Ridge", "Dunes", "Cliffs", "Inlet"];
const tile = {
  p: 1,
  bgcolor: "action.selected",
  borderRadius: 1,
  textAlign: "center",
} as const;

function BoxDemo() {
  const [highlight, setHighlight] = useState(false);
  return (
    <Stack spacing={1}>
      <Box
        component="aside"
        sx={{
          p: 2,
          border: 1,
          borderColor: highlight ? "primary.main" : "divider",
          bgcolor: highlight ? "action.selected" : "transparent",
          borderRadius: 1,
        }}
      >
        <Typography variant="body2">Inset content</Typography>
      </Box>
      <Button
        size="small"
        aria-pressed={highlight}
        onClick={() => setHighlight(!highlight)}
      >
        Highlight box
      </Button>
    </Stack>
  );
}

function ContainerDemo() {
  const [centered, setCentered] = useState(true);
  return (
    <Stack spacing={1}>
      <Box sx={{ border: 1, borderColor: "divider", p: 0.5, borderRadius: 1 }}>
        <Container
          disableGutters
          maxWidth={false}
          sx={{ ...tile, maxWidth: centered ? "12ch" : "none" }}
        >
          Content
        </Container>
      </Box>
      <Button
        size="small"
        aria-pressed={centered}
        onClick={() => setCentered(!centered)}
      >
        Limit width
      </Button>
    </Stack>
  );
}

function GridDemo() {
  const [dense, setDense] = useState(false);
  return (
    <Stack spacing={1}>
      <Grid container spacing={1}>
        {tiles.map((name) => (
          <Grid key={name} size={dense ? 6 : 12}>
            <Box sx={tile}>{name}</Box>
          </Grid>
        ))}
      </Grid>
      <Button
        size="small"
        aria-pressed={dense}
        onClick={() => setDense(!dense)}
      >
        Two columns
      </Button>
    </Stack>
  );
}

function StackDemo() {
  const [horizontal, setHorizontal] = useState(false);
  return (
    <Stack spacing={1}>
      <Stack direction={horizontal ? "row" : "column"} spacing={1}>
        {["One", "Two", "Three"].map((word) => (
          <Box key={word} sx={tile}>
            {word}
          </Box>
        ))}
      </Stack>
      <Button
        size="small"
        aria-pressed={horizontal}
        onClick={() => setHorizontal(!horizontal)}
      >
        Horizontal stack
      </Button>
    </Stack>
  );
}

const prints = [
  {
    name: "Ridge",
    src: galleryImage("ridge.png"),
  },
  {
    name: "Dunes",
    src: galleryImage("dunes.png"),
  },
  {
    name: "Cliffs",
    src: galleryImage("cliffs.png"),
  },
  {
    name: "Inlet",
    src: galleryImage("inlet.png"),
  },
];

function ImageListDemo() {
  const [selected, setSelected] = useState("Ridge");
  return (
    <>
      <ImageList
        cols={2}
        gap={6}
        sx={{ overflow: "visible", m: 0 }}
        aria-label="Landscape prints"
      >
        {prints.map(({ name, src }) => (
          <ImageListItem key={name}>
            <ButtonBase
              aria-label={`Select ${name} print`}
              aria-pressed={selected === name}
              disableRipple
              sx={{
                p: 0,
                width: "100%",
                overflow: "hidden",
                borderRadius: 1,
                outline:
                  selected === name ? "2px solid" : "2px solid transparent",
                outlineColor:
                  selected === name ? "primary.main" : "transparent",
                outlineOffset: 2,
                transition: "outline-color 160ms ease, transform 160ms ease",
                "&:hover": {
                  outlineColor: selected === name ? "primary.main" : "divider",
                },
                "&.Mui-focusVisible": {
                  outline: "3px solid",
                  outlineColor: "primary.main",
                  outlineOffset: 3,
                },
                "&:active": { transform: "scale(.99)" },
                "@media (prefers-reduced-motion: reduce)": {
                  transition: "none",
                  transform: "none",
                },
              }}
              onClick={() => setSelected(name)}
            >
              <Box
                component="img"
                src={src}
                alt={name}
                loading="lazy"
                sx={{
                  width: "100%",
                  aspectRatio: "4 / 3",
                  objectFit: "cover",
                  display: "block",
                  borderRadius: 1,
                }}
              />
            </ButtonBase>
          </ImageListItem>
        ))}
      </ImageList>
      <Typography variant="body2" sx={{ mt: 1 }} aria-live="polite">
        Selected print: {selected}
      </Typography>
    </>
  );
}

export const layoutDemos = {
  Box: BoxDemo,
  Container: ContainerDemo,
  Grid: GridDemo,
  Stack: StackDemo,
  "Image List": ImageListDemo,
};

export default layoutDemos;
