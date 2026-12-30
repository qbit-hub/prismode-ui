import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import Link from "@docusaurus/Link";
import { useHistory, useLocation } from "@docusaurus/router";
import useBaseUrl from "@docusaurus/useBaseUrl";
import { ClickAwayListener } from "@mui/material";
import { useTheme } from "@mui/material/styles";
import {
  usePrismode,
  type ColorMode,
  type DesignSystem,
} from "@qbit.click/prismode-ui";
import { categories, families, navigation, searchDocs } from "./docs-registry";
import {
  isOpticsBenchmark,
  useDirection,
  sitePath,
  toSitePath,
} from "./appearance";
import type { GalleryDemoProps } from "./gallery-inventory";

type Direction = GalleryDemoProps["direction"];

function Settings({
  path,
  direction,
  onDirection,
}: {
  path: string;
  direction: Direction;
  onDirection: (direction: Direction) => void;
}) {
  const { designSystem, setDesignSystem, mode, setMode, seed, setSeed } =
    usePrismode();
  const details = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);
  const previousPath = useRef(path);
  function close() {
    if (details.current?.open) details.current.open = false;
  }
  useEffect(() => {
    // The browser can open the disclosure before React hydrates it.
    if (previousPath.current !== path) {
      previousPath.current = path;
      close();
    }
  }, [path]);

  return (
    <ClickAwayListener onClickAway={close}>
      <details
        ref={details}
        className="docs-settings"
        onKeyDown={(event) => {
          if (event.key === "Escape" && event.currentTarget.open) {
            close();
            summary.current?.focus();
          }
        }}
      >
        <summary ref={summary}>Appearance</summary>
        <div className="docs-preferences">
          <label>
            Design
            <select
              value={designSystem}
              onChange={(event) =>
                setDesignSystem(event.target.value as DesignSystem)
              }
            >
              <option value="liquidGlass">Liquid Glass</option>
              <option value="material3">Material 3</option>
              <option value="material2">Material 2 (MUI default)</option>
            </select>
          </label>
          <label>
            Mode
            <select
              value={mode}
              onChange={(event) => setMode(event.target.value as ColorMode)}
            >
              <option value="system">System</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </select>
          </label>
          <label>
            Direction
            <select
              value={direction}
              onChange={(event) => onDirection(event.target.value as Direction)}
            >
              <option value="ltr">LTR</option>
              <option value="rtl">RTL</option>
            </select>
          </label>
          <label>
            Seed
            <input
              type="color"
              disabled={designSystem === "material2"}
              title={
                designSystem === "material2"
                  ? "Material 2 uses MUI default colors"
                  : undefined
              }
              value={seed}
              onChange={(event) => setSeed(event.target.value)}
            />
          </label>
        </div>
      </details>
    </ClickAwayListener>
  );
}

function DocsSearch({ path }: { path: string }) {
  const history = useHistory();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const resultList = useRef<HTMLUListElement>(null);
  const matches = searchDocs(query).slice(0, 9);
  const showing = open && query.trim().length > 0;
  useEffect(() => {
    setOpen(false);
    setQuery("");
  }, [path]);
  function keyDown(event: KeyboardEvent) {
    if (event.key === "Escape") {
      setOpen(false);
      input.current?.focus();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      const links = Array.from(resultList.current?.querySelectorAll("a") ?? []);
      if (!links.length) return;
      event.preventDefault();
      const index = links.findIndex((link) => link === document.activeElement);
      const next =
        event.key === "ArrowDown"
          ? index + 1
          : index <= 0
            ? links.length - 1
            : index - 1;
      links[next % links.length]?.focus();
    }
  }
  return (
    <form
      role="search"
      className="docs-search"
      onKeyDown={keyDown}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
      onSubmit={(event) => {
        event.preventDefault();
        if (matches[0]) {
          history.push(toSitePath(matches[0].path));
          setOpen(false);
        }
      }}
    >
      <input
        ref={input}
        type="search"
        aria-label="Search documentation"
        placeholder="Search documentation"
        autoComplete="off"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
      />
      {showing && (
        <div className="docs-search-results">
          {matches.length ? (
            <ul aria-label="Search results" ref={resultList}>
              {matches.map((entry) => (
                <li key={entry.path}>
                  <Link to={entry.path} onClick={() => setOpen(false)}>
                    {entry.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p role="status">
              No results. Try a component name or guide topic.
            </p>
          )}
        </div>
      )}
    </form>
  );
}

export function SiteLayout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const path = sitePath(pathname);
  const mark = useBaseUrl("/prismode.svg");
  const standalone = isOpticsBenchmark(pathname);
  const workbench = path === "/workbench/";
  const activeCategory = categories.find((category) =>
    path.startsWith(category.path),
  );
  const { direction, setDirection: onDirection } = useDirection();
  const [menuOpen, setMenuOpen] = useState(false);
  const main = useRef<HTMLElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const previous = useRef(path);
  const theme = useTheme();
  const vars = {
    "--docs-canvas": theme.palette.background.default,
    "--docs-paper": theme.palette.background.paper,
    "--docs-ink": theme.palette.text.primary,
    "--docs-muted": theme.palette.text.secondary,
    "--docs-line": theme.palette.divider,
    "--docs-link": theme.palette.mode === "dark" ? "#bed0ff" : "#254ea3",
  } as CSSProperties;
  useEffect(() => {
    if (previous.current !== path) {
      previous.current = path;
      setMenuOpen(false);
      main.current?.focus({ preventScroll: true });
    }
  }, [path]);
  if (standalone) return <>{children}</>;
  return (
    <div className="docs" style={vars}>
      <a
        className="docs-skip"
        href="#docs-content"
        onClick={(event) => {
          event.preventDefault();
          main.current?.focus();
        }}
      >
        Skip to content
      </a>
      <header className="docs-header">
        <Link className="docs-brand" to="/">
          <img src={mark} width={30} height={30} alt="" /> Prismode UI
        </Link>
        <DocsSearch path={path} />
        {!workbench && (
          <Settings
            path={path}
            direction={direction}
            onDirection={onDirection}
          />
        )}
        <button
          className="docs-menu-toggle"
          type="button"
          ref={menuButton}
          aria-expanded={menuOpen}
          aria-controls="docs-navigation"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          Menu
        </button>
      </header>
      <div
        className={
          workbench ? "docs-layout docs-workbench-layout" : "docs-layout"
        }
      >
        <nav
          className="docs-sidebar"
          aria-label="Documentation"
          id="docs-navigation"
          data-open={menuOpen}
          onKeyDown={(event) => {
            if (event.key === "Escape" && menuOpen) {
              setMenuOpen(false);
              menuButton.current?.focus();
            }
          }}
        >
          {navigation.map((item) => (
            <div className="docs-nav-group" key={item.path}>
              <Link
                className={
                  item.path.startsWith("/components/") &&
                  item.path !== "/components/"
                    ? "docs-subnav"
                    : undefined
                }
                to={item.path}
                aria-current={path === item.path ? "page" : undefined}
                data-section={
                  (item.path !== "/" &&
                    path.startsWith(item.path) &&
                    path !== item.path) ||
                  undefined
                }
                onClick={() => setMenuOpen(false)}
              >
                {item.label}
              </Link>
              {item.path === activeCategory?.path && (
                <ul
                  className="docs-family-nav"
                  aria-label={`${activeCategory.label} components`}
                >
                  {families
                    .filter(({ category }) => category === activeCategory.id)
                    .map((family) => (
                      <li key={family.path}>
                        <Link
                          to={family.path}
                          aria-current={
                            path === family.path ? "page" : undefined
                          }
                          onClick={() => setMenuOpen(false)}
                        >
                          {family.label}
                        </Link>
                      </li>
                    ))}
                </ul>
              )}
            </div>
          ))}
          <a href="https://github.com/qbit-hub/prismode-ui">GitHub</a>
        </nav>
        <main id="docs-content" ref={main} tabIndex={-1} className="docs-main">
          {children}
        </main>
      </div>
    </div>
  );
}
