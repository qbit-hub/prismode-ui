import { lazy, Suspense, useState } from "react";
import Layout from "@theme/Layout";
import Link from "@docusaurus/Link";
import {
  categories,
  families,
  searchDocs,
  type CategoryId,
  type FamilyEntry,
} from "../docs-registry";
import { useDirection } from "../appearance";
import { familyId } from "../gallery-inventory";

const Preview = lazy(async () => {
  const { demos } = await import("../component-gallery");
  return {
    default: function GalleryPreview({ entry }: { entry: FamilyEntry }) {
      const { direction } = useDirection();
      const Demo = demos[entry.label];
      return <Demo direction={direction} />;
    },
  };
});

export default function Gallery({
  category,
}: {
  category?: { id: CategoryId; label: string; path: string };
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<FamilyEntry["label"]>();
  const matches = query.trim()
    ? new Set(searchDocs(query).map(({ path }) => path))
    : undefined;
  const entries = families.filter(
    (entry) =>
      (!category || entry.category === category.id) &&
      (!matches || matches.has(entry.path)),
  );
  const title = category?.label ?? "Components";

  return (
    <Layout
      title={title}
      description={`Explore Prismode's ${category ? title.toLowerCase() : "Material UI Core components"}, live examples, and typed source.`}
    >
      <div className="docs-index" id="component-index">
        {category && (
          <nav className="docs-breadcrumbs" aria-label="Breadcrumb">
            <Link to="/components/">Components</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{title}</span>
          </nav>
        )}
        <h1>{title}</h1>
        <p className="docs-lead">
          Explore{" "}
          {category
            ? title.toLowerCase()
            : `${families.length} Material UI Core families and utilities`}{" "}
          with live examples, typed source, and accessibility guidance.
        </p>
        <label className="docs-gallery-filter">
          Filter components
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        {entries.length === 0 && (
          <p role="status">No components match your search.</p>
        )}
        {(category ? [category] : categories).map((group) => {
          const groupEntries = entries.filter(
            (entry) => entry.category === group.id,
          );
          if (!groupEntries.length) return null;
          return (
            <section key={group.id} aria-label={group.label}>
              {!category && (
                <h2>
                  <Link to={group.path}>{group.label}</Link>
                </h2>
              )}
              <ul>
                {groupEntries.map((entry) => (
                  <li key={entry.path} className="docs-gallery-card">
                    <Link to={entry.path}>
                      <strong>{entry.label}</strong>
                      <span>{entry.decision}</span>
                    </Link>
                    <button
                      type="button"
                      className="docs-preview-toggle"
                      aria-label={`Preview ${entry.label}`}
                      aria-expanded={selected === entry.label}
                      aria-controls={`preview-${familyId(entry.label)}`}
                      onClick={() =>
                        setSelected(
                          selected === entry.label ? undefined : entry.label,
                        )
                      }
                    >
                      {selected === entry.label ? "Close preview" : "Preview"}
                    </button>
                    <div
                      id={`preview-${familyId(entry.label)}`}
                      hidden={selected !== entry.label}
                    >
                      {selected === entry.label && (
                        <div className="docs-example">
                          <Suspense
                            fallback={<p role="status">Loading example…</p>}
                          >
                            <Preview entry={entry} />
                          </Suspense>
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Layout>
  );
}
