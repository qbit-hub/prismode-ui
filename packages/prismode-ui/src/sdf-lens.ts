import { createSdfMap } from "./sdf-map";
import {
  createOpticId,
  opticalPreferences,
  supportsReferenceOptics,
} from "./reference-optics";

const svgNamespace = "http://www.w3.org/2000/svg";
export const sdfBackdrop = "--prismode-sdf-backdrop";

export function attachSdfLens(element: HTMLElement) {
  const document = element.ownerDocument;
  const window = document.defaultView;
  if (
    !window ||
    typeof ResizeObserver === "undefined" ||
    !supportsReferenceOptics()
  )
    return;
  const view = window;
  const preferences = opticalPreferences(view);
  const id = createOpticId(document, "sdf");
  const svg = document.createElementNS(svgNamespace, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  svg.setAttribute("width", "0");
  svg.setAttribute("height", "0");
  svg.style.cssText = "position:absolute;overflow:hidden;pointer-events:none";

  const filter = document.createElementNS(svgNamespace, "filter");
  filter.id = id;
  filter.setAttribute("filterUnits", "userSpaceOnUse");
  filter.setAttribute("color-interpolation-filters", "sRGB");
  filter.setAttribute("x", "0");
  filter.setAttribute("y", "0");
  const image = document.createElementNS(svgNamespace, "feImage");
  image.setAttribute("preserveAspectRatio", "none");
  image.setAttribute("result", "sdf-map");
  const displacement = document.createElementNS(
    svgNamespace,
    "feDisplacementMap",
  );
  displacement.setAttribute("in", "SourceGraphic");
  displacement.setAttribute("in2", "sdf-map");
  displacement.setAttribute("xChannelSelector", "R");
  displacement.setAttribute("yChannelSelector", "G");
  filter.append(image, displacement);
  const defs = document.createElementNS(svgNamespace, "defs");
  defs.append(filter);
  svg.append(defs);

  let frame: number | undefined;
  let lastWidth = 0;
  let lastHeight = 0;
  let canvas: HTMLCanvasElement | undefined;
  let context: CanvasRenderingContext2D | null | undefined;
  function clear() {
    element.style.removeProperty(sdfBackdrop);
    delete element.dataset.prismodeSdf;
    svg.remove();
    image.removeAttribute("href");
    // Release the raster backing store until an optical map is needed again.
    if (canvas) canvas.width = canvas.height = 0;
    lastWidth = lastHeight = 0;
  }
  function draw() {
    frame = undefined;
    if (!element.isConnected || preferences.some((query) => query.matches))
      return;
    const width = element.offsetWidth;
    const height = element.offsetHeight;
    if (width === lastWidth && height === lastHeight) return;
    if (width < 2 || height < 2) {
      clear();
      return;
    }
    lastWidth = width;
    lastHeight = height;
    if (!canvas) {
      canvas = document.createElement("canvas");
      context = canvas.getContext("2d");
    }
    if (!context) return;
    const map = createSdfMap(width, height);
    if (!map) return;
    canvas.width = map.columns;
    canvas.height = map.rows;
    const raster = context.createImageData(map.columns, map.rows);
    raster.data.set(map.pixels);
    context.putImageData(raster, 0, 0);
    for (const node of [filter, image]) {
      node.setAttribute("width", String(width));
      node.setAttribute("height", String(height));
    }
    image.setAttribute("href", canvas.toDataURL());
    displacement.setAttribute("scale", String(map.scale));
    if (!svg.isConnected) document.body.append(svg);
    element.style.setProperty(
      sdfBackdrop,
      `url(#${id}) blur(0.25px) contrast(1.2) brightness(1.05) saturate(1.1)`,
    );
    element.dataset.prismodeSdf = "true";
  }
  function schedule() {
    if (frame === undefined) frame = view.requestAnimationFrame(draw);
  }
  const observer = new ResizeObserver(schedule);
  function sync() {
    if (preferences.some((query) => query.matches)) {
      observer.disconnect();
      if (frame !== undefined) view.cancelAnimationFrame(frame);
      frame = undefined;
      clear();
    } else {
      observer.observe(element, { box: "border-box" });
      schedule();
    }
  }
  for (const query of preferences) query.addEventListener("change", sync);
  sync();
  return () => {
    observer.disconnect();
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    for (const query of preferences) query.removeEventListener("change", sync);
    clear();
  };
}
