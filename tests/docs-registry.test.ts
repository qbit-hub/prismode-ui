// @vitest-environment node
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import ts from "typescript";
import {
  categories,
  families,
  navigation,
  searchDocs,
} from "../apps/docs/src/docs-registry";
import { materialCoverage } from "../apps/docs/src/material-coverage";
import {
  extractExampleProps,
  extractExamples,
} from "../scripts/docs-example-source";
import { withDocsConsumer } from "../scripts/docs-example-consumer";

const gallery = fileURLToPath(new URL("../apps/docs/src/", import.meta.url));

function gallerySource(id: string) {
  const filename = join(gallery, `gallery-${id}.tsx`);
  const source = readFileSync(filename, "utf8");
  return { source, snippets: extractExamples(source, filename) };
}

describe("documentation inventory and typed source", () => {
  it("provides exact unique link, material, reference and evidence entries for all catalog families", () => {
    expect(categories.map((item) => item.families.length)).toEqual([
      14, 10, 6, 4, 10, 5, 11,
    ]);
    expect(Object.keys(materialCoverage).sort()).toEqual(
      families.map((item) => item.label).sort(),
    );
    expect(new Set(families.map((item) => item.path)).size).toBe(60);
    expect(new Set(families.map((item) => item.mui)).size).toBe(60);
    for (const entry of families) {
      expect(entry.path).toBe(`/components/${entry.category}/${entry.slug}/`);
      expect(entry.apple).toMatch(
        /^https:\/\/developer\.apple\.com\/design\/human-interface-guidelines\/.+#/,
      );
      const [, , , , , , , muiPath, recipe] = materialCoverage[entry.label];
      expect(muiPath).toMatch(/^\/material-ui\/[a-z0-9-]+\/$/);
      expect(entry.mui).toBe(`https://mui.com${muiPath}`);
      expect(entry.muiRecipe).toBe(recipe);
      expect(
        [entry.decision, entry.states, entry.behavior, entry.evidence].every(
          Boolean,
        ),
      ).toBe(true);
    }
    for (const item of navigation)
      expect(item.path).toMatch(/^\/(?:[a-z-]+\/)*$/);
    expect(searchDocs("title which does not exist")).toEqual([]);
    expect(searchDocs("image list")[0].path).toBe(
      "/components/layout/image-list/",
    );
    expect(
      searchDocs("rtl SSR").some((item) => item.path === "/integration/"),
    ).toBe(true);
  });

  it("derives component names and explicit props from the real Button specimen", () => {
    const example = gallerySource("inputs").snippets.Button;
    expect(extractExampleProps(example)).toContainEqual({
      component: "Button",
      props: expect.arrayContaining(["disabled", "variant", "onClick"]),
    });
  });

  it("uses the canonical exceptions and official MUI recipe pages", () => {
    expect(
      Object.fromEntries(
        families
          .filter((item) =>
            ["Icons", "Material Icons", "Link", "Transitions"].includes(
              item.label,
            ),
          )
          .map(({ label, mui }) => [label, mui]),
      ),
    ).toEqual({
      Icons: "https://mui.com/material-ui/icons/",
      "Material Icons": "https://mui.com/material-ui/material-icons/",
      Link: "https://mui.com/material-ui/react-link/",
      Transitions: "https://mui.com/material-ui/transitions/",
    });
    expect(
      families
        .filter(({ muiRecipe }) => muiRecipe)
        .map(({ label, mui, muiRecipe }) => [label, mui, muiRecipe]),
    ).toEqual([
      [
        "Number Field",
        "https://mui.com/material-ui/react-number-field/",
        "Base UI",
      ],
      [
        "Transfer List",
        "https://mui.com/material-ui/react-transfer-list/",
        "composition",
      ],
      ["Menubar", "https://mui.com/material-ui/react-menubar/", "Base UI"],
    ]);
  });

  it.each(categories)(
    "extracts every $label snippet directly from the displayed component",
    ({ id, families }) => {
      const { source, snippets } = gallerySource(id);
      expect(Object.keys(snippets).sort()).toEqual([...families].sort());
      for (const code of Object.values(snippets)) {
        expect(code).toContain('from "@mui/material"');
        expect(code).not.toMatch(/from ["']\.|import\.meta\.url/);
        const declaration = code.slice(
          code.lastIndexOf("export default ") + "export default ".length,
        );
        expect(declaration).toMatch(/^function \w+\(/);
        expect(source).toContain(declaration);
      }
    },
  );

  it("embeds the original fixture bytes in both image-backed snippets", () => {
    const images = join(gallery, "../static/assets/gallery");
    const expected = readdirSync(images)
      .map((name) => readFileSync(join(images, name)).toString("base64"))
      .sort();
    expect(expected).toHaveLength(4);
    for (const snippet of [
      gallerySource("surfaces").snippets["App Bar"],
      gallerySource("layout").snippets["Image List"],
    ]) {
      expect(
        [...snippet.matchAll(/data:image\/png;base64,([^"]+)/g)]
          .map((match) => match[1])
          .sort(),
      ).toEqual(expected);
    }
  });

  it("type-checks all 60 snippets with the documented consumer packages", async () => {
    const snippets = Object.assign(
      {},
      ...categories.map(({ id }) => gallerySource(id).snippets),
    ) as Record<string, string>;
    await withDocsConsumer((root) => {
      const examples = families.map(({ label, slug }, index) => {
        const code = snippets[label];
        writeFileSync(join(root, `${slug}.tsx`), code);
        return {
          slug,
          name: `Example${index}`,
          props: code.includes("type GalleryDemoProps")
            ? ' direction="ltr"'
            : "",
        };
      });
      expect(examples).toHaveLength(60);
      const entry = join(root, "consumer.tsx");
      writeFileSync(
        entry,
        [
          'import { PrismodeProvider } from "@qbit.click/prismode-ui";',
          ...examples.map(
            ({ name, slug }) => `import ${name} from "./${slug}";`,
          ),
          "export function App() {",
          '  return <PrismodeProvider initialDesignSystem="liquidGlass" initialMode="system">',
          ...examples.map(({ name, props }) => `    <${name}${props} />`),
          "  </PrismodeProvider>;",
          "}",
        ].join("\n"),
      );
      const program = ts.createProgram([entry], {
        noEmit: true,
        noUnusedLocals: true,
        strict: true,
        skipLibCheck: true,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        verbatimModuleSyntax: true,
        types: [],
      });
      const declarationPath = join(
        root,
        "node_modules/@qbit.click/prismode-ui/dist/index.d.ts",
      );
      const canonicalPath = (filename: string) => {
        const resolved = ts.sys.resolvePath(filename).replaceAll("\\", "/");
        return ts.sys.useCaseSensitiveFileNames
          ? resolved
          : resolved.toLowerCase();
      };
      const declarationLoaded = program
        .getSourceFiles()
        .some(
          (sourceFile) =>
            canonicalPath(sourceFile.fileName) ===
            canonicalPath(declarationPath),
        );
      const resolvedModule = ts.resolveModuleName(
        "@qbit.click/prismode-ui",
        entry,
        program.getCompilerOptions(),
        ts.sys,
      ).resolvedModule;
      const loadedPackageFiles = program
        .getSourceFiles()
        .map(({ fileName }) => fileName)
        .filter((fileName) => fileName.toLowerCase().includes("prismode-ui"));
      expect(
        declarationLoaded,
        JSON.stringify(
          {
            declarationPath,
            declarationExists: ts.sys.fileExists(declarationPath),
            resolvedModule,
            loadedPackageFiles,
          },
          null,
          2,
        ),
      ).toBe(true);
      const problems = ts.getPreEmitDiagnostics(program);
      expect(
        ts.formatDiagnostics(problems, {
          getCanonicalFileName: (name) => name,
          getCurrentDirectory: () => root,
          getNewLine: () => "\n",
        }),
      ).toBe("");
    });
  }, 20_000);
});
