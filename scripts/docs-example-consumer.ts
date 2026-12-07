import {
  copyFileSync,
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const workspace = fileURLToPath(new URL("../", import.meta.url));
const sourcePackage = join(workspace, "packages", "prismode-ui");
const packageName = "@qbit.click/prismode-ui";

// Install the built package's public entry points in a fresh directory.
// Reuse the lockfile's installed third-party packages for offline checks.
export async function withDocsConsumer<T>(
  run: (root: string) => T | Promise<T>,
) {
  const temp = realpathSync(tmpdir());
  const root = mkdtempSync(join(temp, "prismode-docs-consumer-"));
  try {
    const pkg = join(root, "node_modules", packageName);
    const manifest = join(sourcePackage, "package.json");
    const { dependencies, peerDependencies } = JSON.parse(
      readFileSync(manifest, "utf8"),
    );
    mkdirSync(pkg, { recursive: true });
    copyFileSync(manifest, join(pkg, "package.json"));
    cpSync(join(sourcePackage, "dist"), join(pkg, "dist"), { recursive: true });

    for (const name of [
      ...Object.keys({ ...dependencies, ...peerDependencies }),
      "@types/react",
      "@types/react-dom",
    ]) {
      const nested = join(sourcePackage, "node_modules", name);
      const source = realpathSync(
        existsSync(nested) ? nested : join(workspace, "node_modules", name),
      );
      const target = join(root, "node_modules", name);
      mkdirSync(dirname(target), { recursive: true });
      symlinkSync(
        source,
        target,
        process.platform === "win32" ? "junction" : "dir",
      );
    }

    return await run(root);
  } finally {
    if (dirname(realpathSync(root)) !== temp)
      throw new Error(`Consumer fixture left its temporary directory: ${root}`);
    rmSync(root, { recursive: true, force: true });
  }
}
