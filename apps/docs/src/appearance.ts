import { createContext, useContext } from "react";
import { baseUrl } from "../site";
import type { GalleryDemoProps } from "./gallery-inventory";

type Direction = GalleryDemoProps["direction"];
export const DirectionContext = createContext<{
  direction: Direction;
  setDirection: (direction: Direction) => void;
}>({ direction: "ltr", setDirection: () => {} });

export function useDirection() {
  return useContext(DirectionContext);
}

export function toSitePath(path: string) {
  return `${baseUrl.slice(0, -1)}${path}`;
}

export function sitePath(pathname: string) {
  const path = pathname.startsWith(baseUrl)
    ? pathname.slice(baseUrl.length - 1)
    : pathname;
  return path.endsWith("/") ? path : `${path}/`;
}

export function isOpticsBenchmark(pathname: string) {
  return sitePath(pathname).startsWith("/optics-lab/benchmark/");
}
