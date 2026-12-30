import { useState } from "react";
import {
  Autocomplete,
  Box,
  Button,
  ButtonGroup,
  Checkbox,
  Fab,
  FormControl,
  FormControlLabel,
  FormGroup,
  InputLabel,
  MenuItem,
  NativeSelect,
  Radio,
  RadioGroup,
  Rating,
  Select,
  Slider,
  Stack,
  Switch,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import { usePrismode } from "@qbit.click/prismode-ui";
import type { GalleryDemoProps } from "./gallery-inventory";

function AutocompleteDemo({ direction }: GalleryDemoProps) {
  return (
    <Autocomplete
      options={["Amber", "Indigo", "Jade", "Slate"]}
      defaultValue="Jade"
      slotProps={{ popper: { dir: direction }, paper: { dir: direction } }}
      getOptionDisabled={(option) => option === "Slate"}
      renderInput={(params) => <TextField {...params} label="Accent color" />}
    />
  );
}

function ButtonDemo() {
  const { designSystem } = usePrismode();
  const [saved, setSaved] = useState(false);
  const [flipped, setFlipped] = useState(false);
  return (
    <Stack spacing={2}>
      <Stack direction="row" sx={{ flexWrap: "wrap", gap: 1 }}>
        <Button variant="contained" onClick={() => setSaved(!saved)}>
          {saved ? "Saved" : "Save draft"}
        </Button>
        <Button
          variant="outlined"
          color="error"
          onClick={() => setSaved(false)}
        >
          Discard
        </Button>
        <Button variant="text" onClick={() => setSaved(false)}>
          Reset
        </Button>
        {designSystem !== "material2" && (
          <>
            <Button variant="tonal" onClick={() => setSaved(true)}>
              Save copy
            </Button>
            <Button variant="elevated" onClick={() => setSaved(true)}>
              Keep draft
            </Button>
          </>
        )}
        <Button
          variant="contained"
          color="error"
          onClick={() => setSaved(false)}
        >
          Delete draft
        </Button>
        <Button variant="text" loading>
          Saving
        </Button>
        <Button disabled>Disabled</Button>
      </Stack>
      <Stack spacing={1}>
        <Typography variant="subtitle2">
          Clear over a patterned backdrop
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Switch Appearance → Design to compare this live example. Liquid Glass
          uses Regular for functional surfaces, Clear where the backdrop is part
          of the design, and solid fills where content or semantic actions need
          contrast.
        </Typography>
        <Box
          sx={(theme) => ({
            display: "grid",
            placeItems: "center",
            minHeight: 112,
            p: 2,
            borderRadius: 3,
            border: "1px solid",
            borderColor: "divider",
            backgroundImage:
              "repeating-linear-gradient(135deg, rgb(255 255 255 / 44%) 0 2px, transparent 2px 14px), " +
              (theme.palette.mode === "dark"
                ? "linear-gradient(115deg, #1e4a61, #6e50a3 49%, #24756f)"
                : "linear-gradient(115deg, #547abd, #c872a8 49%, #65bcac)"),
            backgroundSize: "auto, 180% 100%",
            backgroundPosition: flipped ? "right" : "left",
            "@media (forced-colors: active)": { backgroundImage: "none" },
          })}
        >
          <Button
            variant="contained"
            data-prismode-glass="clear"
            aria-pressed={flipped}
            onClick={() => setFlipped(!flipped)}
          >
            Shift backdrop
          </Button>
        </Box>
      </Stack>
    </Stack>
  );
}

function ButtonGroupDemo() {
  const [size, setSize] = useState("Regular");
  return (
    <Stack spacing={1}>
      <ButtonGroup aria-label="Preview sizes" size="small">
        {["Small", "Regular", "Large"].map((item) => (
          <Button
            key={item}
            aria-pressed={size === item}
            variant={size === item ? "contained" : "outlined"}
            onClick={() => setSize(item)}
          >
            {item}
          </Button>
        ))}
      </ButtonGroup>
      <Typography variant="body2">Preview size: {size}</Typography>
    </Stack>
  );
}

function CheckboxDemo() {
  const [email, setEmail] = useState(true);
  const [sms, setSms] = useState(false);
  return (
    <FormGroup aria-label="Updates by channel">
      <FormControlLabel
        label="All channels"
        control={
          <Checkbox
            checked={email && sms}
            indeterminate={email !== sms}
            onChange={(_, value) => {
              setEmail(value);
              setSms(value);
            }}
          />
        }
      />
      <Stack sx={{ ps: 2 }}>
        <FormControlLabel
          label="Email"
          control={
            <Checkbox
              checked={email}
              onChange={(_, value) => setEmail(value)}
            />
          }
        />
        <FormControlLabel
          label="SMS"
          control={
            <Checkbox checked={sms} onChange={(_, value) => setSms(value)} />
          }
        />
        <FormControlLabel
          label="Push unavailable"
          control={<Checkbox disabled />}
        />
      </Stack>
    </FormGroup>
  );
}

function FabDemo() {
  const [count, setCount] = useState(0);
  return (
    <Stack direction="row" spacing={2} sx={{ alignItems: "center" }}>
      <Fab
        size="medium"
        color="primary"
        aria-label="Add a task"
        onClick={() => setCount(count + 1)}
      >
        <Typography aria-hidden="true" variant="h5">
          +
        </Typography>
      </Fab>
      <Typography variant="body2">Tasks added: {count}</Typography>
    </Stack>
  );
}

function NumberFieldDemo() {
  const [value, setValue] = useState("2");
  const count = Number(value);
  const valid =
    value !== "" && Number.isInteger(count) && count >= 1 && count <= 10;
  return (
    <Stack spacing={1}>
      <TextField
        label="Quantity"
        type="number"
        size="small"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        error={!valid}
        helperText="Enter a whole number from 1 to 10."
        slotProps={{ htmlInput: { min: 1, max: 10, step: 1 } }}
      />
      <ButtonGroup size="small" aria-label="Adjust quantity">
        <Button
          disabled={valid && count <= 1}
          onClick={() => setValue(String(valid ? count - 1 : 1))}
        >
          Decrease
        </Button>
        <Button
          disabled={valid && count >= 10}
          onClick={() => setValue(String(valid ? count + 1 : 1))}
        >
          Increase
        </Button>
      </ButtonGroup>
    </Stack>
  );
}

function RadioGroupDemo() {
  return (
    <RadioGroup aria-label="Shipping speed" defaultValue="standard">
      <FormControlLabel value="standard" control={<Radio />} label="Standard" />
      <FormControlLabel value="express" control={<Radio />} label="Express" />
      <FormControlLabel
        value="same-day"
        control={<Radio disabled />}
        label="Same day"
      />
    </RadioGroup>
  );
}

function RatingDemo() {
  const [rating, setRating] = useState<number | null>(3.5);
  return (
    <Stack spacing={1}>
      <Rating
        name="gallery-rating"
        value={rating}
        precision={0.5}
        onChange={(_, value) => setRating(value)}
      />
      <Typography variant="body2">Your rating: {rating ?? "None"}</Typography>
    </Stack>
  );
}

function SelectDemo({ direction }: GalleryDemoProps) {
  const [value, setValue] = useState("weekly");
  return (
    <Stack spacing={2}>
      <FormControl fullWidth size="small">
        <InputLabel id="gallery-digest-label">Digest frequency</InputLabel>
        <Select
          labelId="gallery-digest-label"
          label="Digest frequency"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          MenuProps={{ slotProps: { paper: { dir: direction } } }}
        >
          <MenuItem value="daily">Daily</MenuItem>
          <MenuItem value="weekly">Weekly</MenuItem>
          <MenuItem value="monthly">Monthly</MenuItem>
          <MenuItem value="instant" disabled>
            Instant
          </MenuItem>
        </Select>
      </FormControl>
      <FormControl fullWidth variant="standard">
        <InputLabel htmlFor="gallery-native-region">Native region</InputLabel>
        <NativeSelect
          defaultValue="local"
          inputProps={{ id: "gallery-native-region" }}
        >
          <option value="local">Local</option>
          <option value="remote">Remote</option>
        </NativeSelect>
      </FormControl>
    </Stack>
  );
}

function SliderDemo() {
  const [value, setValue] = useState(40);
  const [range, setRange] = useState([20, 65]);
  return (
    <Stack spacing={1}>
      <Typography variant="body2" id="gallery-volume-label">
        Volume: {value}%
      </Typography>
      <Slider
        aria-labelledby="gallery-volume-label"
        value={value}
        onChange={(_, next) => setValue(next)}
        step={5}
        valueLabelDisplay="auto"
      />
      <Slider
        aria-label="Locked volume"
        defaultValue={60}
        disabled
        size="small"
      />
      <Slider
        value={range}
        onChange={(_, next) => setRange(next)}
        getAriaLabel={(thumb) =>
          thumb === 0 ? "Minimum volume" : "Maximum volume"
        }
        valueLabelDisplay="auto"
        disableSwap
      />
    </Stack>
  );
}

function SwitchDemo() {
  const [size, setSize] = useState<"medium" | "small">("medium");
  const [offExample, setOffExample] = useState(false);
  const [onExample, setOnExample] = useState(true);
  return (
    <Stack spacing={1}>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={size}
        aria-label="Switch size"
        onChange={(_, next: "medium" | "small" | null) => {
          if (next) setSize(next);
        }}
      >
        <ToggleButton value="medium">Medium</ToggleButton>
        <ToggleButton value="small">Small</ToggleButton>
      </ToggleButtonGroup>
      <FormGroup
        sx={{ gap: 0.5, "& .MuiFormControlLabel-root": { m: 0, gap: 1 } }}
      >
        <FormControlLabel
          label="Enabled off"
          control={
            <Switch
              size={size}
              checked={offExample}
              onChange={(_, value) => setOffExample(value)}
            />
          }
        />
        <FormControlLabel
          label="Enabled on"
          control={
            <Switch
              size={size}
              checked={onExample}
              onChange={(_, value) => setOnExample(value)}
            />
          }
        />
        <FormControlLabel
          label="Disabled off"
          control={<Switch size={size} checked={false} disabled />}
        />
        <FormControlLabel
          label="Disabled on"
          control={<Switch size={size} checked disabled />}
        />
      </FormGroup>
    </Stack>
  );
}

function TextFieldDemo() {
  const [email, setEmail] = useState("example");
  const error = email !== "" && !email.includes("@");
  return (
    <Stack spacing={2}>
      <TextField
        label="Gallery note"
        size="small"
        defaultValue="Edit this note"
      />
      <TextField
        label="Work email"
        type="email"
        size="small"
        value={email}
        onChange={(event) => setEmail(event.target.value)}
        error={error}
        helperText={
          error ? "Include an @ in the address." : "Used for delivery."
        }
      />
      <TextField
        label="Read-only ID"
        size="small"
        defaultValue="PX-014"
        slotProps={{ input: { readOnly: true } }}
      />
      <TextField
        label="Disabled reference"
        size="small"
        variant="filled"
        defaultValue="PX-014"
        disabled
      />
    </Stack>
  );
}

const people = ["Ada", "Lin", "Rae"];

function TransferListDemo() {
  const [assigned, setAssigned] = useState(["Rae"]);
  const [selected, setSelected] = useState<string[]>([]);
  const available = people.filter((name) => !assigned.includes(name));
  const count = selected.length;
  function move(toAssigned: boolean) {
    const moving = selected.filter(
      (name) => assigned.includes(name) !== toAssigned,
    );
    setAssigned(
      toAssigned
        ? [...assigned, ...moving]
        : assigned.filter((name) => !moving.includes(name)),
    );
    setSelected(selected.filter((name) => !moving.includes(name)));
  }
  return (
    <Stack spacing={1}>
      {(
        [
          ["Available", available],
          ["Assigned", assigned],
        ] as const
      ).map(([label, names]) => (
        <FormGroup key={label} aria-label={label} sx={{ minHeight: 54 }}>
          <Typography variant="subtitle2">{label}</Typography>
          {names.map((name) => (
            <FormControlLabel
              key={name}
              label={name}
              control={
                <Checkbox
                  size="small"
                  checked={selected.includes(name)}
                  onChange={(_, value) =>
                    setSelected(
                      value
                        ? [...selected, name]
                        : selected.filter((entry) => entry !== name),
                    )
                  }
                />
              }
            />
          ))}
          {names.length === 0 && <Typography variant="body2">Empty</Typography>}
        </FormGroup>
      ))}
      <Stack direction="row" sx={{ gap: 1, flexWrap: "wrap" }}>
        <Button
          size="small"
          disabled={!selected.some((name) => available.includes(name))}
          onClick={() => move(true)}
        >
          Assign
        </Button>
        <Button
          size="small"
          disabled={!selected.some((name) => assigned.includes(name))}
          onClick={() => move(false)}
        >
          Remove
        </Button>
      </Stack>
      <Typography variant="body2">{count} selected</Typography>
    </Stack>
  );
}

function ToggleButtonDemo() {
  const [alignment, setAlignment] = useState("center");
  return (
    <Stack spacing={1}>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={alignment}
        aria-label="Caption alignment"
        onChange={(_, value: string | null) => {
          if (value) setAlignment(value);
        }}
      >
        <ToggleButton value="start">Start</ToggleButton>
        <ToggleButton value="center">Center</ToggleButton>
        <ToggleButton value="end">End</ToggleButton>
      </ToggleButtonGroup>
      <Typography variant="body2" sx={{ textAlign: alignment }}>
        Caption preview
      </Typography>
    </Stack>
  );
}

export const inputDemos = {
  Autocomplete: AutocompleteDemo,
  Button: ButtonDemo,
  "Button Group": ButtonGroupDemo,
  Checkbox: CheckboxDemo,
  "Floating Action Button": FabDemo,
  "Number Field": NumberFieldDemo,
  "Radio Group": RadioGroupDemo,
  Rating: RatingDemo,
  Select: SelectDemo,
  Slider: SliderDemo,
  Switch: SwitchDemo,
  "Text Field": TextFieldDemo,
  "Transfer List": TransferListDemo,
  "Toggle Button": ToggleButtonDemo,
};

export default inputDemos;
