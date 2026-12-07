import Link from "@docusaurus/Link";
import type { ComponentType, ReactNode } from "react";
import Layout from "@theme/Layout";
import ErrorBoundary from "@docusaurus/ErrorBoundary";
import {
  categories,
  families,
  type DemoMap,
  type FamilyEntry,
} from "../docs-registry";
import { useDirection } from "../appearance";
import { ExampleSource } from "../docs-example";
import ComponentGuideMdx from "./component-guide.mdx";

type PropsUsage = { component: string; props: string[] };
const ComponentGuide = ComponentGuideMdx as ComponentType<
  Record<"example" | "material" | "api" | "related", ReactNode>
>;

export default function Family({
  details,
  demos,
}: {
  details: { entry: FamilyEntry; source: string; props: PropsUsage[] };
  demos: DemoMap;
}) {
  const { entry, source, props } = details;
  const { direction } = useDirection();
  const category = categories.find(({ id }) => id === entry.category)!;
  const related = families.filter(
    (family) => family.category === category.id && family.label !== entry.label,
  );
  const siblings = related.filter(({ role }) => role === entry.role);
  const Demo = demos[entry.label];
  if (!Demo) throw new Error(`Missing live example for ${entry.label}`);

  return (
    <Layout title={entry.label} description={entry.decision}>
      <article className="docs-article docs-family">
        <nav className="docs-breadcrumbs" aria-label="Breadcrumb">
          <Link to="/">Overview</Link>
          <span aria-hidden="true">/</span>
          <Link to="/components/">Components</Link>
          <span aria-hidden="true">/</span>
          <Link to={category.path}>{category.label}</Link>
          <span aria-hidden="true">/</span>
          <span aria-current="page">{entry.label}</span>
        </nav>
        <h1>{entry.label}</h1>
        <p className="docs-lead">{entry.decision}</p>
        <ComponentGuide
          example={
            <ErrorBoundary
              key={entry.path}
              fallback={() => (
                <p role="alert">
                  This example could not be displayed. Reload the page to try
                  again.
                </p>
              )}
            >
              <div
                className="docs-example not-markdown"
                aria-label={`${entry.label} example`}
              >
                <Demo direction={direction} />
              </div>
              <ExampleSource code={source} />
            </ErrorBoundary>
          }
          material={
            <dl className="docs-definitions">
              <dt>Role</dt>
              <dd>{entry.role}</dd>
              <dt>Slots and recipe</dt>
              <dd>{entry.slots}</dd>
              <dt>States and variants</dt>
              <dd>{entry.states}</dd>
              <dt>Keyboard and accessibility</dt>
              <dd>{entry.behavior}</dd>
              <dt>Evidence</dt>
              <dd>{entry.evidence}</dd>
            </dl>
          }
          api={
            <>
              {props.length > 0 && (
                <table className="docs-props">
                  <caption>
                    MUI components and explicit props used in this example
                  </caption>
                  <thead>
                    <tr>
                      <th scope="col">Component</th>
                      <th scope="col">Props</th>
                    </tr>
                  </thead>
                  <tbody>
                    {props.map(({ component, props: names }) => (
                      <tr key={component}>
                        <th scope="row">
                          <code>{component}</code>
                        </th>
                        <td>
                          {names.length
                            ? names.map((name) => (
                                <code key={name}>{name}</code>
                              ))
                            : "Defaults"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p>
                <a href={entry.apple}>Apple HIG · {entry.pattern}</a>
                {" · "}
                <a href={entry.mui}>
                  {entry.muiRecipe ? "MUI recipe" : "MUI documentation"}
                </a>
                {entry.muiRecipe === "Base UI" &&
                  " (The upstream recipe uses Base UI. This example uses MUI Core.)"}
              </p>
            </>
          }
          related={
            <ul className="docs-related">
              {[
                ...siblings,
                ...related.filter((family) => !siblings.includes(family)),
              ]
                .slice(0, 3)
                .map((family) => (
                  <li key={family.path}>
                    <Link to={family.path}>{family.label}</Link>
                  </li>
                ))}
            </ul>
          }
        />
      </article>
    </Layout>
  );
}
