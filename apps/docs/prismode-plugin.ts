import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { LoadContext, Plugin } from "@docusaurus/types";
import {
  extractExamples,
  extractExampleProps,
} from "../../scripts/docs-example-source";
import { baseUrl, modeStorageKey } from "./site";
import { categories, families, navigation } from "./src/docs-registry";

const publicPaths = [...navigation, ...families].map(({ path }) => path);
const legacyPaths = Object.fromEntries([
  ...publicPaths.map((path) => [`#${path.replace(/\/$/, "")}`, path]),
  ["#/", "/"],
  ["#component-index", "/components/"],
  ["#/playground", "/workbench/"],
  ["#/lab", "/optics-lab/"],
  ["#/lab/light", "/optics-lab/light/"],
  ["#/lab/dark", "/optics-lab/dark/"],
]);

export default function prismode({
  siteDir,
}: LoadContext): Plugin<Record<string, string>> {
  return {
    name: "prismode-components",
    getPathsToWatch: () => [
      join(siteDir, "src/gallery-*.tsx"),
      join(siteDir, "static/assets/gallery/*.png"),
    ],
    async loadContent() {
      const groups = await Promise.all(
        categories.map(async ({ id }) => {
          const file = join(siteDir, "src", `gallery-${id}.tsx`);
          return extractExamples(await readFile(file, "utf8"), file);
        }),
      );
      return Object.assign({}, ...groups);
    },
    async contentLoaded({ content, actions }) {
      const route = (path: string) => `${baseUrl.slice(0, -1)}${path}`;
      for (const category of categories) {
        actions.addRoute({
          path: route(category.path),
          component: "@site/src/routes/Gallery",
          exact: true,
          modules: {
            category: await actions.createData(
              `category-${category.id}.json`,
              category,
            ),
          },
        });
      }
      const familyModules = await Promise.all(
        families.map(async (entry) => {
          const source = content[entry.label];
          if (!source) throw new Error(`Missing source for ${entry.label}`);
          const details = await actions.createData(
            `family-${entry.slug}.json`,
            {
              entry,
              source,
              props: extractExampleProps(source),
            },
          );
          return { entry, details };
        }),
      );
      for (const { entry, details } of familyModules) {
        actions.addRoute({
          path: route(entry.path),
          component: "@site/src/routes/Family",
          exact: true,
          modules: {
            details,
            demos: `@site/src/gallery-${entry.category}.tsx`,
          },
        });
      }
      for (const mode of ["light", "dark"]) {
        const modeData = await actions.createData(
          `lab-${mode}.json`,
          JSON.stringify(mode),
        );
        for (const path of [
          `/optics-lab/${mode}/`,
          `/optics-lab/benchmark/${mode}/`,
        ]) {
          actions.addRoute({
            path: route(path),
            component: "@site/src/routes/OpticsLab",
            exact: true,
            modules: { mode: modeData },
          });
        }
      }
    },
    injectHtmlTags() {
      // Run before the first paint. Keep the React tree deterministic so its
      // first client render still matches the generated HTML.
      return {
        headTags: [
          { tagName: "meta", attributes: { name: "emotion-insertion-point" } },
          {
            tagName: "script",
            innerHTML: `(() => {
  const base = ${JSON.stringify(baseUrl)};
  const { pathname, search, hash } = location;
  if (pathname === base || pathname === base.slice(0, -1)) {
    const params = new URLSearchParams(search);
    const mode = params.get("optics");
    const paths = ${JSON.stringify(legacyPaths)};
    const workbenchAnchor = /^#(?:component-index|(?:core|gallery)-[a-z-]+)$/.test(hash) ? hash : "";
    const path = params.has("playground") ? "/workbench/" + workbenchAnchor
      : mode === "light" || mode === "dark" ? "/optics-lab/benchmark/" + mode + "/"
      : Object.hasOwn(paths, hash) ? paths[hash] : undefined;
    if (path) { location.replace(base.slice(0, -1) + path); return; }
  }
  let saved;
  try { saved = localStorage.getItem(${JSON.stringify(modeStorageKey)}); } catch {}
  const dark = saved === "dark" || (saved !== "light" && matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) {
    const root = document.documentElement;
    root.dataset.prismodeBoot = "dark";
    setTimeout(() => delete root.dataset.prismodeBoot, 4000);
  }
})();`,
          },
        ],
      };
    },
  };
}
