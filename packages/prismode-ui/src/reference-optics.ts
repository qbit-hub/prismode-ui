import {
  attachLiquidLens,
  isLensSupported,
  type LensFilterController,
} from "@liquefy-ui/core";
import { useEffect } from "react";

export const opticalOwner = "--prismode-optic-owner";
export const opticalProfile = "--prismode-optic-profile";
let nextOpticId = 0;
let markersRegistered = false;

export function createOpticId(document: Document, type: string) {
  let id: string;
  do id = `prismode-${++nextOpticId}-${type}`;
  while (document.getElementById(id));
  return id;
}

export function supportsReferenceOptics() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    isLensSupported()
  );
}

export function opticalPreferences(view: Window) {
  return [
    view.matchMedia("(prefers-reduced-transparency: reduce)"),
    view.matchMedia("(forced-colors: active)"),
  ];
}

const prioritySlots = [
  ".MuiAppBar-root",
  ".MuiBottomNavigation-root",
  ".MuiPopover-paper",
  ".MuiMenu-paper",
  ".MuiDialog-paper",
  ".MuiDrawer-paper",
  ".MuiAutocomplete-paper",
  ".MuiSnackbarContent-root",
].join(",");
const selector = [
  prioritySlots,
  ".MuiPaper-root",
  ".MuiButton-root",
  ".MuiIconButton-root",
  ".MuiOutlinedInput-root",
  ".MuiSwitch-track",
  ".MuiCheckbox-root",
  ".MuiRadio-root",
  ".MuiChip-root",
  ".MuiAlert-root",
  ".MuiTooltip-tooltip",
].join(",");
export const maxVisibleLenses = 12;

export function useReferenceOptics(owner: string | undefined, active: boolean) {
  useEffect(() => {
    if (
      !active ||
      !owner ||
      typeof MutationObserver === "undefined" ||
      !supportsReferenceOptics()
    )
      return;
    if (!markersRegistered && typeof CSS.registerProperty === "function") {
      // Per-element markers also work for portaled slots and cannot leak into
      // nested providers using a different theme.
      for (const name of [opticalOwner, opticalProfile]) {
        try {
          CSS.registerProperty({ name, syntax: "*", inherits: false });
        } catch (error) {
          if (
            !(error instanceof DOMException) ||
            error.name !== "InvalidModificationError"
          )
            throw error;
        }
      }
      markersRegistered = true;
    }
    const preferences = opticalPreferences(window);
    const mounted = new Map<
      HTMLElement,
      { profile: string; controller?: LensFilterController }
    >();
    const pending = new Set<HTMLElement>();
    const observed = new Map<
      HTMLElement,
      { profile: string; priority: boolean }
    >();
    const visible = new Set<HTMLElement>();
    const intersection =
      typeof IntersectionObserver === "function"
        ? new IntersectionObserver((entries) => {
            for (const entry of entries) {
              const element = entry.target as HTMLElement;
              if (!observed.has(element)) continue;
              if (entry.isIntersecting) visible.add(element);
              else visible.delete(element);
            }
            schedule();
          })
        : null;
    const remove = (el: HTMLElement) => {
      const entry = mounted.get(el);
      if (!entry) return;
      entry.controller?.destroy();
      if (
        entry.profile === "dalim-button" &&
        el.style.getPropertyValue("--prismode-dalim-lens") === `url(#${owner})`
      )
        el.style.removeProperty("--prismode-dalim-lens");
      mounted.delete(el);
    };
    let frame = 0;
    function forget(element: HTMLElement) {
      intersection?.unobserve(element);
      observed.delete(element);
      visible.delete(element);
      remove(element);
    }
    function refresh() {
      frame = 0;
      const reduced = preferences.some((query) => query.matches);
      for (const el of observed.keys()) if (!el.isConnected) forget(el);
      for (const el of mounted.keys())
        if (reduced || !visible.has(el)) remove(el);
      for (const el of pending) {
        if (!el.isConnected) continue;
        const css = getComputedStyle(el);
        const profile = css.getPropertyValue(opticalProfile).trim();
        if (
          !el.matches(selector) ||
          css.getPropertyValue(opticalOwner).trim() !== owner ||
          !profile
        ) {
          if (observed.has(el)) forget(el);
          continue;
        }
        if (!observed.has(el)) {
          intersection?.observe(el);
          if (!intersection) visible.add(el);
        }
        observed.set(el, { profile, priority: el.matches(prioritySlots) });
      }
      pending.clear();
      if (reduced) return;
      // A shared DALIM filter is already present. Reserve the per-element
      // canvas budget for Liquefy, with bars and portaled overlays first.
      const priority: HTMLElement[] = [];
      const ordinary: HTMLElement[] = [];
      const selected = new Set<HTMLElement>();
      for (const el of visible) {
        const entry = observed.get(el);
        if (!entry) continue;
        const { profile } = entry;
        if (profile === "dalim-button") selected.add(el);
        else if (entry.priority) priority.push(el);
        else ordinary.push(el);
      }
      for (const el of [...priority, ...ordinary].slice(0, maxVisibleLenses))
        selected.add(el);
      for (const el of mounted.keys()) if (!selected.has(el)) remove(el);
      for (const el of selected) {
        const profile = observed.get(el)!.profile;
        if (mounted.get(el)?.profile === profile) continue;
        remove(el);
        if (profile === "dalim-button") {
          el.style.setProperty("--prismode-dalim-lens", `url(#${owner})`);
          mounted.set(el, { profile });
        } else if (
          profile === "surface" ||
          profile === "control" ||
          profile === "panel"
        ) {
          const controller = attachLiquidLens(el, {
            blur: profile === "panel" ? 20 : profile === "surface" ? 0.6 : 0.35,
            strength: profile === "control" ? 0.72 : 0.88,
            // A shallower bezel curve spreads the bend across more of the rim.
            // Liquefy derives scale from the curve and caps compression, so
            // the stronger visible displacement retains its foldover margin.
            curve: profile === "panel" ? 2 : 1.5,
            respectReducedTransparency: true,
          });
          if (controller) mounted.set(el, { profile, controller });
        }
      }
    }
    function collect(root: ParentNode) {
      if (root instanceof HTMLElement && root.matches(selector))
        pending.add(root);
      root
        .querySelectorAll<HTMLElement>(selector)
        .forEach((el) => pending.add(el));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(refresh);
    }
    function rescan() {
      collect(document.body);
      schedule();
    }
    // MUI portal slots are outside the provider DOM tree. The per-provider style
    // marker identifies ownership without changing the portal container.
    const observer = new MutationObserver((records) => {
      let removed = false;
      for (const record of records) {
        if (
          record.type === "attributes" &&
          record.target instanceof HTMLElement
        ) {
          if (record.target.matches(selector) || observed.has(record.target))
            pending.add(record.target);
        } else {
          removed ||= Array.from(record.removedNodes).some(
            (node) => node instanceof HTMLElement,
          );
          for (const node of record.addedNodes)
            if (node instanceof HTMLElement) collect(node);
        }
      }
      if (pending.size || (removed && observed.size)) schedule();
    });
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "data-prismode-glass"],
    });
    for (const query of preferences) query.addEventListener("change", rescan);
    rescan();
    return () => {
      observer.disconnect();
      intersection?.disconnect();
      cancelAnimationFrame(frame);
      for (const query of preferences)
        query.removeEventListener("change", rescan);
      for (const el of mounted.keys()) remove(el);
    };
  }, [owner, active]);
}
