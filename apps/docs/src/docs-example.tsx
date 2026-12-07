import { Fragment, useRef, useState } from "react";
import Link from "@docusaurus/Link";
import { Button } from "@mui/material";
import { usePrismode } from "@qbit.click/prismode-ui";
import { Highlight, themes } from "prism-react-renderer";

export function CodeSample({
  code,
  language = "tsx",
}: {
  code: string;
  language?: string;
}) {
  const contents = useRef<HTMLElement>(null);
  const [status, setStatus] = useState("");
  const { resolvedMode } = usePrismode();
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setStatus("Copied");
    } catch {
      if (!contents.current) return;
      const range = document.createRange();
      range.selectNodeContents(contents.current);
      const selection = window.getSelection();
      selection?.removeAllRanges();
      selection?.addRange(range);
      setStatus("Selected. Use your copy shortcut.");
    }
  }
  return (
    <div className="docs-code" dir="ltr">
      <div className="docs-code-actions">
        <span className="docs-code-language">{language.toUpperCase()}</span>
        <Button size="small" onClick={() => void copy()}>
          Copy code
        </Button>
        <span aria-live="polite">{status}</span>
      </div>
      <Highlight
        code={code}
        language={language}
        theme={resolvedMode === "dark" ? themes.vsDark : themes.vsLight}
      >
        {({ tokens, getTokenProps, style }) => (
          <pre tabIndex={0} aria-label="Source code" style={style}>
            <code ref={contents}>
              {tokens.map((line, index) => (
                <Fragment key={index}>
                  {index > 0 && "\n"}
                  {line
                    .filter(({ empty }) => !empty)
                    .map((token, tokenIndex) => (
                      <span key={tokenIndex} {...getTokenProps({ token })} />
                    ))}
                </Fragment>
              ))}
            </code>
          </pre>
        )}
      </Highlight>
    </div>
  );
}

export function ExampleSource({ code }: { code: string }) {
  return (
    <details className="docs-example-code">
      <summary>Example source</summary>
      <p>
        Paste the example into a TSX file. See{" "}
        <Link to="/getting-started/">Getting started</Link> for the consumer
        setup.
      </p>
      <CodeSample code={code} />
    </details>
  );
}
