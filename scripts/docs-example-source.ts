import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import ts from "typescript";

export function extractExamples(
  source: string,
  filename: string,
  loadImage: (path: string) => Buffer = readFileSync,
) {
  const file = ts.createSourceFile(
    filename,
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const imports = file.statements.filter(ts.isImportDeclaration);
  const images = new Map<string, string>();

  function snippetText(statement: ts.Statement) {
    const edits: { start: number; end: number; text: string }[] = [];
    function visit(node: ts.Node) {
      // Keep the gallery on its original static assets and embed the same
      // bytes in the copied source so it does not depend on the docs site.
      if (
        ts.isCallExpression(node) &&
        ts.isIdentifier(node.expression) &&
        node.expression.text === "galleryImage"
      ) {
        const [path] = node.arguments;
        if (
          path &&
          ts.isStringLiteral(path) &&
          /^[\w-]+\.png$/.test(path.text)
        ) {
          let url = images.get(path.text);
          if (!url) {
            const bytes = loadImage(
              resolve(dirname(filename), "../static/assets/gallery", path.text),
            );
            url = `data:image/png;base64,${bytes.toString("base64")}`;
            images.set(path.text, url);
          }
          edits.push({
            start: node.getStart(file),
            end: node.getEnd(),
            text: JSON.stringify(url),
          });
          return;
        }
      }
      ts.forEachChild(node, visit);
    }
    visit(statement);
    const start = statement.getStart(file);
    let result = statement.getText(file);
    for (const edit of edits.reverse()) {
      result =
        result.slice(0, edit.start - start) +
        edit.text +
        result.slice(edit.end - start);
    }
    return result;
  }
  const declarations = new Map<string, ts.Statement>();
  let registry: ts.ObjectLiteralExpression | undefined;
  for (const statement of file.statements) {
    if (ts.isFunctionDeclaration(statement) && statement.name)
      declarations.set(statement.name.text, statement);
    if (!ts.isVariableStatement(statement)) continue;
    for (const item of statement.declarationList.declarations) {
      if (!ts.isIdentifier(item.name)) continue;
      declarations.set(item.name.text, statement);
      if (
        item.name.text.endsWith("Demos") &&
        item.initializer &&
        ts.isObjectLiteralExpression(item.initializer)
      )
        registry = item.initializer;
    }
  }
  if (!registry) throw new Error(`Demo registry missing in ${filename}`);
  const examples: Record<string, string> = {};
  for (const mapping of registry.properties) {
    if (
      !ts.isPropertyAssignment(mapping) &&
      !ts.isShorthandPropertyAssignment(mapping)
    )
      throw new Error(`Invalid demo entry in ${filename}`);
    const name = ts.isShorthandPropertyAssignment(mapping)
      ? mapping.name.text
      : mapping.initializer.getText(file);
    const label = mapping.name.getText(file).replace(/^["']|["']$/g, "");
    const main = declarations.get(name);
    if (!main || !ts.isFunctionDeclaration(main))
      throw new Error(`Missing function ${name} in ${filename}`);
    const included = new Set<ts.Statement>();
    const identifiers = new Set<string>();
    function include(node: ts.Node) {
      if (ts.isIdentifier(node)) {
        identifiers.add(node.text);
        const declaration = declarations.get(node.text);
        if (declaration && !included.has(declaration)) {
          included.add(declaration);
          include(declaration);
        }
      }
      ts.forEachChild(node, include);
    }
    include(main);
    const statements = file.statements.filter(
      (node) => included.has(node) && node !== main,
    );
    const importLines = imports.flatMap((node) => {
      const specifier = node.moduleSpecifier.getText(file);
      const clause = node.importClause;
      if (!clause) return [node.getText(file)];
      if (specifier === '"./gallery-image"') return [];
      if (specifier === '"./gallery-inventory"')
        return identifiers.has("GalleryDemoProps")
          ? ['type GalleryDemoProps = { direction: "ltr" | "rtl" };']
          : [];

      const bindings: string[] = [];
      if (clause.name && identifiers.has(clause.name.text))
        bindings.push(clause.name.text);
      const named = clause.namedBindings;
      if (named && ts.isNamedImports(named)) {
        const used = named.elements.filter((item) =>
          identifiers.has(item.name.text),
        );
        if (used.length)
          bindings.push(
            `{ ${used.map((item) => item.getText(file)).join(", ")} }`,
          );
      } else if (named && identifiers.has(named.name.text)) {
        bindings.push(named.getText(file));
      }
      return bindings.length
        ? [
            `import ${clause.isTypeOnly ? "type " : ""}${bindings.join(", ")} from ${specifier};`,
          ]
        : [];
    });
    examples[label] = [
      ...importLines,
      ...statements.map(snippetText),
      `export default ${snippetText(main)}`,
    ].join("\n\n");
  }
  return examples;
}

export function extractExampleProps(source: string) {
  const file = ts.createSourceFile(
    "example.tsx",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const muiComponents = new Map<string, string>();
  const usage = new Map<string, Set<string>>();

  for (const statement of file.statements) {
    if (
      !ts.isImportDeclaration(statement) ||
      statement.moduleSpecifier.getText(file) !== '"@mui/material"'
    )
      continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings)) {
      for (const { name, propertyName } of bindings.elements) {
        muiComponents.set(name.text, (propertyName ?? name).text);
      }
    }
  }

  function visit(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const name = muiComponents.get(node.tagName.getText(file));
      if (name) {
        const props = usage.get(name) ?? new Set<string>();
        for (const attribute of node.attributes.properties) {
          if (ts.isJsxAttribute(attribute))
            props.add(attribute.name.getText(file));
        }
        usage.set(name, props);
      }
    }
    ts.forEachChild(node, visit);
  }
  visit(file);
  return [...usage].map(([component, props]) => ({
    component,
    props: [...props].sort(),
  }));
}
