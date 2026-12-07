import { useState } from "react";
import {
  Avatar,
  AvatarGroup,
  Badge,
  Box,
  Button,
  Chip,
  Divider,
  IconButton,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  Stack,
  SvgIcon,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  Tooltip,
  Typography,
} from "@mui/material";

function AvatarDemo() {
  const [showTeam, setShowTeam] = useState(true);
  return (
    <Stack
      direction="row"
      sx={{ gap: 2, alignItems: "center", flexWrap: "wrap" }}
    >
      <AvatarGroup max={4}>
        <Avatar aria-label="Ada">AD</Avatar>
        {showTeam && [
          <Avatar
            key="lin"
            aria-label="Lin"
            sx={{ bgcolor: "secondary.main", color: "secondary.contrastText" }}
          >
            LN
          </Avatar>,
          <Avatar
            key="rae"
            aria-label="Rae"
            sx={{ bgcolor: "primary.main", color: "primary.contrastText" }}
          >
            RA
          </Avatar>,
        ]}
      </AvatarGroup>
      <Button size="small" onClick={() => setShowTeam(!showTeam)}>
        {showTeam ? "Show owner" : "Show team"}
      </Button>
    </Stack>
  );
}

function BadgeDemo() {
  const [unread, setUnread] = useState(3);
  return (
    <Stack
      direction="row"
      sx={{ gap: 1, alignItems: "center", flexWrap: "wrap" }}
    >
      <Badge color="primary" badgeContent={unread} showZero>
        <Button
          variant="outlined"
          size="small"
          aria-label={unread + " unread messages"}
          onClick={() => setUnread(0)}
        >
          Inbox
        </Button>
      </Badge>
      <Button size="small" onClick={() => setUnread(unread + 1)}>
        Add unread
      </Button>
    </Stack>
  );
}

function ChipDemo() {
  const [tags, setTags] = useState(["Planning", "Review"]);
  const [selected, setSelected] = useState<string>();
  return (
    <Stack
      direction="row"
      sx={{ gap: 1, flexWrap: "wrap", alignItems: "center" }}
    >
      {tags.map((tag) => (
        <Chip
          key={tag}
          label={tag}
          clickable
          aria-pressed={selected === tag}
          color={selected === tag ? "primary" : "default"}
          onClick={() => setSelected(selected === tag ? undefined : tag)}
          onDelete={() => setTags(tags.filter((item) => item !== tag))}
        />
      ))}
      <Button
        size="small"
        onClick={() => {
          setTags(["Planning", "Review"]);
          setSelected(undefined);
        }}
      >
        Restore tags
      </Button>
    </Stack>
  );
}

function DividerDemo() {
  const [sideBySide, setSideBySide] = useState(false);
  return (
    <Stack spacing={1}>
      <Stack
        direction={sideBySide ? "row" : "column"}
        sx={{ gap: 1, minHeight: 44 }}
      >
        <Typography variant="body2">Draft</Typography>
        <Divider
          orientation={sideBySide ? "vertical" : "horizontal"}
          flexItem
        />
        <Typography variant="body2">Published</Typography>
      </Stack>
      <Button size="small" onClick={() => setSideBySide(!sideBySide)}>
        {sideBySide ? "Stack panels" : "Align side by side"}
      </Button>
    </Stack>
  );
}

function IconsDemo() {
  const [active, setActive] = useState(false);
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      <IconButton
        aria-label="Toggle signal"
        aria-pressed={active}
        color={active ? "primary" : "default"}
        onClick={() => setActive(!active)}
      >
        <SvgIcon>
          <circle
            cx="12"
            cy="12"
            r="9"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          />
          {active && <circle cx="12" cy="12" r="4" />}
        </SvgIcon>
      </IconButton>
      <Typography variant="body2">
        {active ? "Signal on" : "Signal off"}
      </Typography>
    </Stack>
  );
}

function MaterialIconsDemo() {
  const [bookmarked, setBookmarked] = useState(false);
  return (
    <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
      <IconButton
        aria-label="Bookmark sample"
        aria-pressed={bookmarked}
        color="primary"
        onClick={() => setBookmarked(!bookmarked)}
      >
        <SvgIcon>
          <path
            d={
              bookmarked
                ? "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2z"
                : "M17 3H7c-1.1 0-2 .9-2 2v16l7-3 7 3V5c0-1.1-.9-2-2-2zm0 15-5-2.2L7 18V5h10z"
            }
          />
        </SvgIcon>
      </IconButton>
      <Typography variant="body2">
        {bookmarked ? "Bookmarked" : "Bookmark outline"}
      </Typography>
    </Stack>
  );
}

function ListDemo() {
  const [selected, setSelected] = useState("Inbox");
  return (
    <List disablePadding aria-label="Mail folders">
      {["Inbox", "Drafts", "Archive"].map((item) => (
        <ListItem key={item} disablePadding>
          <ListItemButton
            selected={selected === item}
            onClick={() => setSelected(item)}
            aria-pressed={selected === item}
          >
            <ListItemText primary={item} />
          </ListItemButton>
        </ListItem>
      ))}
    </List>
  );
}

const stock = [
  { name: "Pencil", units: 12 },
  { name: "Paper", units: 104 },
  { name: "Ink", units: 8 },
];

function TableDemo() {
  const [order, setOrder] = useState<"asc" | "desc">("asc");
  const rows = [...stock].sort((a, b) =>
    order === "asc" ? a.units - b.units : b.units - a.units,
  );
  return (
    <TableContainer>
      <Table size="small" aria-label="Stationery stock">
        <TableHead>
          <TableRow>
            <TableCell>Item</TableCell>
            <TableCell align="right" sortDirection={order}>
              <TableSortLabel
                active
                direction={order}
                onClick={() => setOrder(order === "asc" ? "desc" : "asc")}
              >
                Units
              </TableSortLabel>
            </TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map(({ name, units }) => (
            <TableRow key={name} hover>
              <TableCell component="th" scope="row">
                {name}
              </TableCell>
              <TableCell align="right">{units}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

function TooltipDemo() {
  return (
    <Box>
      <Tooltip
        describeChild
        title="Preview changes before publishing."
        arrow
        enterDelay={100}
      >
        <Button variant="outlined">Preview help</Button>
      </Tooltip>
    </Box>
  );
}

function TypographyDemo() {
  const [large, setLarge] = useState(false);
  return (
    <Stack spacing={1}>
      <Typography variant={large ? "h4" : "h6"} component="p">
        Reading sample
      </Typography>
      <Typography variant="body2" color="text.secondary">
        A caption keeps the hierarchy clear.
      </Typography>
      <Button
        size="small"
        aria-pressed={large}
        onClick={() => setLarge(!large)}
      >
        Large heading
      </Button>
    </Stack>
  );
}

export const dataDisplayDemos = {
  Avatar: AvatarDemo,
  Badge: BadgeDemo,
  Chip: ChipDemo,
  Divider: DividerDemo,
  Icons: IconsDemo,
  "Material Icons": MaterialIconsDemo,
  List: ListDemo,
  Table: TableDemo,
  Tooltip: TooltipDemo,
  Typography: TypographyDemo,
};

export default dataDisplayDemos;
