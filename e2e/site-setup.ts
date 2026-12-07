import { execFileSync } from "node:child_process";
import type { FullConfig } from "@playwright/test";
import { startPages } from "../scripts/serve-pages.mjs";

export default async function setup(config: FullConfig) {
  const { baseURL } = config.projects[0].use;
  if (!baseURL) throw new Error("Playwright requires the static site URL");
  const port = Number(new URL(baseURL).port);
  const fixtures = new Map<string, Buffer>();
  if (config.metadata.packageFixtures) {
    for (const name of ["liquid-contrast", "package-buttons"]) {
      fixtures.set(
        `__fixtures/${name}.js`,
        execFileSync(
          "bun",
          [
            "build",
            `e2e/fixtures/${name}.tsx`,
            "--target=browser",
            "--production",
          ],
          {
            maxBuffer: 8 * 1024 * 1024,
          },
        ),
      );
    }
  }
  const server = await startPages(port, fixtures);
  return () =>
    new Promise<void>((resolve, reject) =>
      server.close((error: Error | undefined) =>
        error ? reject(error) : resolve(),
      ),
    );
}
