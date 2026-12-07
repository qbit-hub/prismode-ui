import type { ComponentType } from "react";
import { Box, Link, Typography } from "@mui/material";
import {
  galleryInventory,
  familyId,
  type GalleryDemoProps,
  type GalleryFamily,
} from "./gallery-inventory";
import { inputDemos } from "./gallery-inputs";
import { dataDisplayDemos } from "./gallery-data-display";
import { feedbackDemos } from "./gallery-feedback";
import { surfaceDemos } from "./gallery-surfaces";
import { navigationDemos } from "./gallery-navigation";
import { layoutDemos } from "./gallery-layout";
import { utilityDemos } from "./gallery-utilities";

export const demos: Record<GalleryFamily, ComponentType<GalleryDemoProps>> = {
  ...inputDemos,
  ...dataDisplayDemos,
  ...feedbackDemos,
  ...surfaceDemos,
  ...navigationDemos,
  ...layoutDemos,
  ...utilityDemos,
};

export function ComponentGallery({ direction }: GalleryDemoProps) {
  return (
    <Box
      component="section"
      className="component-gallery"
      aria-labelledby="component-gallery-title"
    >
      <Typography
        component="h2"
        variant="h4"
        id="component-gallery-title"
        gutterBottom
      >
        Material UI Core gallery
      </Typography>
      <Box
        component="nav"
        aria-label="Component index"
        className="gallery-index"
        id="component-index"
        tabIndex={-1}
        sx={{ borderColor: "divider" }}
      >
        {galleryInventory.map(({ id, label, families }) => (
          <div key={id}>
            <Link
              href={`#gallery-${id}`}
              color="text.primary"
              variant="subtitle2"
              underline="hover"
            >
              {label}
            </Link>
            <ul className="gallery-index-links">
              {families.map((family) => (
                <li key={family}>
                  <Link
                    href={`#${familyId(family)}`}
                    variant="body2"
                    underline="hover"
                  >
                    {family}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </Box>
      {galleryInventory.map(({ id, label, families }) => (
        <Box
          component="section"
          className="gallery-category"
          key={id}
          aria-labelledby={`gallery-${id}`}
        >
          <div className="gallery-category-heading">
            <Typography
              component="h3"
              variant="h5"
              id={`gallery-${id}`}
              tabIndex={-1}
            >
              {label}
            </Typography>
            <Link
              href="#component-index"
              variant="body2"
              underline="hover"
              aria-label={`Back to index from ${label}`}
            >
              Component index
            </Link>
          </div>
          <div className="gallery-demo-grid">
            {families.map((family) => {
              const Demo = demos[family];
              const id = familyId(family);
              return (
                <Box
                  component="article"
                  className="gallery-demo"
                  key={family}
                  id={id}
                  tabIndex={-1}
                  aria-labelledby={`${id}-heading`}
                  sx={{ borderColor: "divider", bgcolor: "background.paper" }}
                >
                  <Typography
                    component="h4"
                    variant="subtitle1"
                    id={`${id}-heading`}
                  >
                    {family}
                  </Typography>
                  <Demo direction={direction} />
                </Box>
              );
            })}
          </div>
        </Box>
      ))}
    </Box>
  );
}
