import type { Server } from "node:http";

export function startPages(
  port?: number,
  fixtures?: ReadonlyMap<string, Buffer>,
): Promise<Server>;
