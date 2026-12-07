import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useLocation } from "@docusaurus/router";
import createCache from "@emotion/cache";
import { CacheProvider } from "@emotion/react";
import { prefixer } from "stylis";
import rtlPlugin from "@mui/stylis-plugin-rtl";
import type { Theme } from "@mui/material/styles";
import { PrismodeProvider, usePrismode } from "@qbit.click/prismode-ui";
import { modeStorageKey } from "../../../site";
import { DirectionContext, sitePath } from "../../appearance";
import { SiteLayout } from "../../SiteLayout";
import type { GalleryDemoProps } from "../../gallery-inventory";

function ModeAttributes({ children }: { children: ReactNode }) {
  const { resolvedMode } = usePrismode();
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedMode;
    root.style.colorScheme = resolvedMode;
    if (root.dataset.prismodeBoot === resolvedMode) {
      delete root.dataset.prismodeBoot;
    }
  }, [resolvedMode]);
  return children;
}

export default function Root({ children }: { children: ReactNode }) {
  const [direction, setDirection] =
    useState<GalleryDemoProps["direction"]>("ltr");
  const { pathname } = useLocation();
  const caches = useMemo(() => {
    const insertionPoint =
      typeof document === "undefined"
        ? undefined
        : (document.querySelector<HTMLMetaElement>(
            'meta[name="emotion-insertion-point"]',
          ) ?? undefined);
    return {
      ltr: createCache({
        key: "prismode",
        insertionPoint,
        stylisPlugins: [prefixer],
      }),
      rtl: createCache({
        key: "prismode-rtl",
        insertionPoint,
        stylisPlugins: [prefixer, rtlPlugin],
      }),
    };
  }, []);
  const transformTheme = useCallback(
    (theme: Theme): Theme => ({ ...theme, direction }),
    [direction],
  );
  const directionState = useMemo(
    () => ({ direction, setDirection }),
    [direction],
  );

  return (
    <CacheProvider value={caches[direction]}>
      <DirectionContext.Provider value={directionState}>
        <div dir={direction} data-prismode-root>
          <PrismodeProvider
            initialDesignSystem={
              sitePath(pathname) === "/workbench/" ? "material3" : "liquidGlass"
            }
            storageKey={modeStorageKey}
            transformTheme={transformTheme}
          >
            <ModeAttributes>
              <SiteLayout>{children}</SiteLayout>
            </ModeAttributes>
          </PrismodeProvider>
        </div>
      </DirectionContext.Provider>
    </CacheProvider>
  );
}
