import Link from "@docusaurus/Link";
import { useLocation } from "@docusaurus/router";
import type { Props } from "@theme/DocRoot/Layout/Main";
import { sitePath } from "../../../../appearance";
import { guidePages } from "../../../../docs-registry";

export default function GuideContent({ children }: Props) {
  const { pathname } = useLocation();
  const guide = guidePages.find(({ id }) => `/${id}/` === sitePath(pathname));

  return (
    <div className="docs-article docs-guide">
      {guide && (
        <nav className="docs-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Overview</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{guide.label}</span>
        </nav>
      )}
      {children}
    </div>
  );
}
