import { PageMetadata } from "@docusaurus/theme-common";
import LayoutProvider from "@theme/Layout/Provider";
import type { Props } from "@theme/Layout";

export default function Layout({
  children,
  title,
  description,
  wrapperClassName,
}: Props) {
  return (
    <LayoutProvider>
      <PageMetadata title={title} description={description} />
      {wrapperClassName ? (
        <div className={wrapperClassName}>{children}</div>
      ) : (
        children
      )}
    </LayoutProvider>
  );
}
