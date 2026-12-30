import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import { Button } from "@mui/material";
import { siteDescription } from "../../site";
import { useDirection } from "../appearance";
import { ScrollingToolbar } from "../gallery-surfaces";

export default function Home() {
  return (
    <Layout description={siteDescription}>
      <HomeContent />
    </Layout>
  );
}

function HomeContent() {
  const { direction } = useDirection();
  return (
    <>
      <div className="docs-hero">
        <div className="docs-hero-copy">
          <p className="docs-kicker">React 19 · Material UI 9</p>
          <h1>Prismode UI</h1>
          <p className="docs-lead">
            Three design systems for your existing Material UI app. Compare the
            default Material 2 theme, Material 3, and a distinct Liquid Glass
            treatment.
          </p>
          <div className="docs-actions">
            <Button component={Link} to="/getting-started/" variant="contained">
              Get started
            </Button>
            <Button component={Link} to="/components/" variant="outlined">
              Browse components
            </Button>
          </div>
        </div>
        <div className="docs-hero-example">
          <ScrollingToolbar direction={direction} />
          <p className="docs-caption">
            Scroll the routes or open More to see how the toolbar and menu stay
            legible over content.
          </p>
        </div>
      </div>
      <div className="docs-home-links">
        <Link to="/foundations/">
          <strong>Material foundations</strong>
          <span>Choose Regular, Clear, or a quiet content surface.</span>
        </Link>
        <Link to="/integration/">
          <strong>Theming and integration</strong>
          <span>Color modes, seed colors, RTL, and SSR.</span>
        </Link>
        <Link to="/optics-lab/">
          <strong>Optics lab</strong>
          <span>Compare live refraction and blur on matched patterns.</span>
        </Link>
      </div>
    </>
  );
}
