import { useRef, useState, type MouseEvent } from "react";
import {
  BottomNavigation,
  BottomNavigationAction,
  Box,
  Breadcrumbs,
  Button,
  Drawer,
  Link,
  Menu,
  MenuItem,
  Pagination,
  Paper,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  Stack,
  Step,
  StepLabel,
  Stepper,
  SvgIcon,
  Tab,
  Tabs,
  Typography,
} from "@mui/material";
import type { GalleryDemoProps } from "./gallery-inventory";

function BottomNavigationDemo() {
  const [view, setView] = useState("Home");
  return (
    <Stack spacing={1}>
      <BottomNavigation
        showLabels
        value={view}
        onChange={(_, next: string) => setView(next)}
        aria-label="Sample destinations"
      >
        <BottomNavigationAction
          label="Home"
          value="Home"
          sx={{ minWidth: 0 }}
          icon={
            <SvgIcon>
              <path d="m12 3 9 8h-3v9h-5v-6h-2v6H6v-9H3z" />
            </SvgIcon>
          }
        />
        <BottomNavigationAction
          label="Saved"
          value="Saved"
          sx={{ minWidth: 0 }}
          icon={
            <SvgIcon>
              <path d="M6 3h12v18l-6-4-6 4z" />
            </SvgIcon>
          }
        />
      </BottomNavigation>
      <Typography variant="body2" aria-live="polite">
        Current destination: {view}
      </Typography>
    </Stack>
  );
}

const crumbs = ["Home", "Collections", "Weekend plans"];

function BreadcrumbsDemo() {
  const [level, setLevel] = useState(2);
  return (
    <Stack spacing={1}>
      <Breadcrumbs aria-label="Sample location">
        {crumbs.slice(0, level).map((crumb, index) => (
          <Link
            key={crumb}
            component="button"
            type="button"
            onClick={() => setLevel(index)}
          >
            {crumb}
          </Link>
        ))}
        <Typography color="text.primary" aria-current="page">
          {crumbs[level]}
        </Typography>
      </Breadcrumbs>
      {level !== 2 && (
        <Button size="small" onClick={() => setLevel(2)}>
          Open weekend plans
        </Button>
      )}
    </Stack>
  );
}

function DrawerDemo({ direction }: GalleryDemoProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outlined" onClick={() => setOpen(true)}>
        Open sample drawer
      </Button>
      <Drawer
        anchor="right"
        open={open}
        onClose={() => setOpen(false)}
        slotProps={{
          paper: {
            dir: direction,
            role: "dialog",
            "aria-modal": true,
            "aria-labelledby": "core-drawer-title",
          },
        }}
      >
        <Stack spacing={2} sx={{ p: 3, width: "min(280px, 85vw)" }}>
          <Typography variant="h6" id="core-drawer-title">
            Sample navigation
          </Typography>
          <Link href="#core-accordion" onClick={() => setOpen(false)}>
            Go to Accordion
          </Link>
          <Button onClick={() => setOpen(false)}>Close sample drawer</Button>
        </Stack>
      </Drawer>
    </>
  );
}

function LinkDemo() {
  return (
    <Stack spacing={1}>
      <Link href="#component-index">Return to component index</Link>
      <Link href="#core-tabs" underline="always">
        Jump to Tabs
      </Link>
    </Stack>
  );
}

function MenuDemo({ direction }: GalleryDemoProps) {
  const [anchor, setAnchor] = useState<HTMLButtonElement | null>(null);
  const [choice, setChoice] = useState("Name");
  function open(event: MouseEvent<HTMLButtonElement>) {
    setAnchor(event.currentTarget);
  }
  return (
    <Stack spacing={1}>
      <Button
        id="core-menu-trigger"
        variant="outlined"
        aria-haspopup="menu"
        aria-expanded={Boolean(anchor)}
        aria-controls={anchor ? "core-menu-items" : undefined}
        onClick={open}
      >
        Sort samples
      </Button>
      <Menu
        anchorEl={anchor}
        open={Boolean(anchor)}
        onClose={() => setAnchor(null)}
        slotProps={{
          paper: { dir: direction },
          list: {
            id: "core-menu-items",
            "aria-labelledby": "core-menu-trigger",
          },
        }}
      >
        {["Name", "Last updated", "Owner"].map((item) => (
          <MenuItem
            key={item}
            selected={choice === item}
            onClick={() => {
              setChoice(item);
              setAnchor(null);
            }}
          >
            {item}
          </MenuItem>
        ))}
        <MenuItem disabled>Custom order</MenuItem>
      </Menu>
      <Typography variant="body2" aria-live="polite">
        Sort by {choice}
      </Typography>
    </Stack>
  );
}

const workspaceMenus = [
  { label: "File", items: ["New draft", "Save copy"] },
  { label: "View", items: ["Show outline", "Show notes"] },
];

function MenubarDemo({ direction }: GalleryDemoProps) {
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);
  const [focused, setFocused] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [command, setCommand] = useState("No command selected");
  return (
    <Stack spacing={1}>
      <Stack direction="row" role="menubar" aria-label="Workspace commands">
        {workspaceMenus.map(({ label }, index) => (
          <Button
            key={label}
            id={`core-menubar-${index}`}
            ref={(node) => {
              triggers.current[index] = node;
            }}
            role="menuitem"
            tabIndex={index === focused ? 0 : -1}
            aria-haspopup="menu"
            aria-expanded={open === index}
            aria-controls={open === index ? "core-menubar-items" : undefined}
            onFocus={() => setFocused(index)}
            onClick={() => setOpen(index)}
            onKeyDown={(event) => {
              const { key } = event;
              if (key === "ArrowDown") {
                event.preventDefault();
                setOpen(index);
              } else if (
                key === "ArrowRight" ||
                key === "ArrowLeft" ||
                key === "Home" ||
                key === "End"
              ) {
                event.preventDefault();
                const delta =
                  key === (direction === "rtl" ? "ArrowLeft" : "ArrowRight")
                    ? 1
                    : -1;
                const last = workspaceMenus.length - 1;
                const next =
                  key === "Home"
                    ? 0
                    : key === "End"
                      ? last
                      : (index + delta + workspaceMenus.length) %
                        workspaceMenus.length;
                triggers.current[next]?.focus();
              }
            }}
          >
            {label}
          </Button>
        ))}
      </Stack>
      <Menu
        anchorEl={open === null ? null : triggers.current[open]}
        open={open !== null}
        onClose={() => setOpen(null)}
        slotProps={{
          paper: { dir: direction },
          list: {
            id: "core-menubar-items",
            "aria-labelledby":
              open === null ? undefined : `core-menubar-${open}`,
          },
        }}
      >
        {open !== null &&
          workspaceMenus[open].items.map((item) => (
            <MenuItem
              key={item}
              onClick={() => {
                setCommand(item);
                setOpen(null);
              }}
            >
              {item}
            </MenuItem>
          ))}
      </Menu>
      <Typography variant="body2" aria-live="polite">
        {command}
      </Typography>
    </Stack>
  );
}

function PaginationDemo() {
  const [page, setPage] = useState(1);
  return (
    <Stack spacing={1}>
      <Pagination
        count={5}
        page={page}
        size="small"
        onChange={(_, next) => setPage(next)}
      />
      <Typography variant="body2">Collection page {page} of 5</Typography>
    </Stack>
  );
}

function SpeedDialDemo() {
  const [action, setAction] = useState("Choose a shortcut");
  return (
    <Box sx={{ position: "relative", minHeight: 168 }}>
      <Typography variant="body2" aria-live="polite">
        {action}
      </Typography>
      <SpeedDial
        ariaLabel="Sample shortcuts"
        direction="up"
        icon={<SpeedDialIcon />}
        sx={{ position: "absolute", insetInlineEnd: 0, bottom: 0 }}
      >
        <SpeedDialAction
          icon={
            <SvgIcon>
              <path d="M4 4h16v16H4zm3 3v2h10V7zm0 4v2h7v-2z" />
            </SvgIcon>
          }
          slotProps={{ tooltip: { title: "Draft" } }}
          onClick={() => setAction("Draft selected")}
        />
        <SpeedDialAction
          icon={
            <SvgIcon>
              <path d="M4 4h16v4H4zm1 6h14v10H5zm4 2v2h6v-2z" />
            </SvgIcon>
          }
          slotProps={{ tooltip: { title: "Archive" } }}
          onClick={() => setAction("Archive selected")}
        />
      </SpeedDial>
    </Box>
  );
}

function StepperDemo() {
  const [step, setStep] = useState(0);
  return (
    <Stack spacing={1.5}>
      <Stepper activeStep={step} alternativeLabel>
        {["Draft", "Review", "Send"].map((label) => (
          <Step key={label}>
            <StepLabel>{label}</StepLabel>
          </Step>
        ))}
      </Stepper>
      <Stack direction="row" sx={{ gap: 1 }}>
        <Button
          size="small"
          disabled={step === 0}
          onClick={() => setStep(step - 1)}
        >
          Previous step
        </Button>
        <Button size="small" onClick={() => setStep(step === 2 ? 0 : step + 1)}>
          {step === 2 ? "Start over" : "Next step"}
        </Button>
      </Stack>
    </Stack>
  );
}

function TabsDemo() {
  const [tab, setTab] = useState(0);
  return (
    <Paper variant="outlined" sx={{ minWidth: 0 }}>
      <Tabs
        value={tab}
        onChange={(_, next: number) => setTab(next)}
        selectionFollowsFocus
        aria-label="Project views"
        variant="fullWidth"
      >
        <Tab
          label="Summary"
          id="core-tab-summary"
          aria-controls="core-panel-summary"
        />
        <Tab
          label="History"
          id="core-tab-history"
          aria-controls="core-panel-history"
        />
      </Tabs>
      {(
        [
          ["summary", "The project has three open tasks."],
          ["history", "The last update was a draft review."],
        ] as const
      ).map(([name, copy], index) => (
        <Box
          key={name}
          role="tabpanel"
          hidden={index !== tab}
          id={`core-panel-${name}`}
          aria-labelledby={`core-tab-${name}`}
          sx={{ p: 1.5 }}
        >
          {copy}
        </Box>
      ))}
    </Paper>
  );
}

export const navigationDemos = {
  "Bottom Navigation": BottomNavigationDemo,
  Breadcrumbs: BreadcrumbsDemo,
  Drawer: DrawerDemo,
  Link: LinkDemo,
  Menu: MenuDemo,
  Menubar: MenubarDemo,
  Pagination: PaginationDemo,
  "Speed Dial": SpeedDialDemo,
  Stepper: StepperDemo,
  Tabs: TabsDemo,
};

export default navigationDemos;
