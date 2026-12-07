import Layout from "@theme/Layout";
import { useLocation } from "@docusaurus/router";
import { usePrismode, type ResolvedMode } from "@qbit.click/prismode-ui";
import { isOpticsBenchmark, useDirection } from "../appearance";
import { OpticsComparison } from "../optics-comparison";

export default function OpticsLab({ mode }: { mode?: ResolvedMode }) {
  const { resolvedMode } = usePrismode();
  const { direction } = useDirection();
  const { pathname } = useLocation();
  const standalone = isOpticsBenchmark(pathname);
  return (
    <Layout
      title="Optics lab"
      description="Compare real Liquid Glass refraction, signed distance fields, and blur."
    >
      <OpticsComparison
        mode={mode ?? resolvedMode}
        followsDocsMode={mode === undefined}
        direction={direction}
        embedded={!standalone}
      />
    </Layout>
  );
}
