/**
 * Source edits that need to understand TypeScript: removing exported stories by name, then the
 * imports and top-level helpers they leave unused. A regex cannot tell where a multi-line story
 * object ends; the compiler API can.
 */
import ts from 'typescript';

const parse = (text: string) => ts.createSourceFile('file.tsx', text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

const isExported = (statement: ts.Statement) => ts.canHaveModifiers(statement) && (ts.getModifiers(statement)?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword) ?? false);

/** Splices out [start, end) ranges, last first, and collapses the blank lines they leave. */
const cut = (text: string, ranges: Array<[number, number]>) => {
  let out = text;
  for (const [start, end] of [...ranges].sort((a, b) => b[0] - a[0])) out = out.slice(0, start) + out.slice(end);
  return out.replace(/\n{3,}/g, '\n\n');
};

/**
 * Removes every `export const Name = …` that `shouldRemove` accepts, then every other export that
 * refers to one removed (a story spreading a removed story's args goes too), with their doc
 * comments; then imports and top-level `const`s nothing uses any more. Returns the new text;
 * `removed` receives the export names that went.
 */
export function removeExports(source: string, shouldRemove: (name: string, text: string) => boolean, removed: string[] = []): string {
  const file = parse(source);
  const exports = file.statements.flatMap((statement) => {
    if (!ts.isVariableStatement(statement) || !isExported(statement)) return [];
    const [declaration] = statement.declarationList.declarations;
    if (statement.declarationList.declarations.length !== 1 || !declaration || !ts.isIdentifier(declaration.name)) return [];
    return [{ name: declaration.name.text, statement, text: statement.getText(file) }];
  });
  const gone = new Set(exports.filter((e) => shouldRemove(e.name, e.text)).map((e) => e.name));
  // A removed name is still referred to by a story that spreads it: that story goes too.
  for (let changed = true; changed; ) {
    changed = false;
    for (const e of exports) {
      if (gone.has(e.name)) continue;
      const mentions = [...gone].some((name) => new RegExp(`\\b${name}\\b`).test(e.text));
      if (mentions) {
        gone.add(e.name);
        changed = true;
      }
    }
  }
  const ranges: Array<[number, number]> = [];
  for (const e of exports) {
    if (!gone.has(e.name)) continue;
    removed.push(e.name);
    ranges.push([e.statement.getFullStart(), e.statement.getEnd()]);
  }
  return ranges.length === 0 ? source : dropUnused(cut(source, ranges));
}

/** Imports and non-exported top-level consts that nothing refers to, removed until a round finds none. */
const dropUnused = (source: string): string => {
  let text = source;
  for (let round = 0; round < 10; round += 1) {
    const file = parse(text);
    const uses = new Map<string, number>();
    const visit = (node: ts.Node) => {
      if (ts.isIdentifier(node)) uses.set(node.text, (uses.get(node.text) ?? 0) + 1);
      ts.forEachChild(node, visit);
    };
    visit(file);
    // Every name is counted once in its own declaration: a count of 1 means nothing else mentions it.
    const unusedName = (name: string) => (uses.get(name) ?? 0) <= 1;
    const edits: Array<[number, number, string]> = [];
    for (const statement of file.statements) {
      if (ts.isImportDeclaration(statement) && statement.importClause) {
        const clause = statement.importClause;
        const named = clause.namedBindings && ts.isNamedImports(clause.namedBindings) ? clause.namedBindings.elements : [];
        const defaultName = clause.name?.text;
        const keptNamed = named.filter((e) => !unusedName(e.name.text));
        const keepDefault = defaultName !== undefined && !unusedName(defaultName);
        const anyRemoved = keptNamed.length !== named.length || (defaultName !== undefined && !keepDefault);
        if (!anyRemoved || (named.length === 0 && defaultName === undefined)) continue;
        if (keptNamed.length === 0 && !keepDefault) edits.push([statement.getFullStart(), statement.getEnd(), '']);
        else {
          const parts = [keepDefault ? defaultName : undefined, keptNamed.length > 0 ? `{ ${keptNamed.map((e) => e.getText(file)).join(', ')} }` : undefined].filter(Boolean);
          edits.push([statement.getStart(file), statement.getEnd(), `import ${clause.isTypeOnly ? 'type ' : ''}${parts.join(', ')} from ${statement.moduleSpecifier.getText(file)};`]);
        }
      } else if (ts.isVariableStatement(statement) && !isExported(statement) && statement.declarationList.declarations.length === 1) {
        const [declaration] = statement.declarationList.declarations;
        if (declaration && ts.isIdentifier(declaration.name) && unusedName(declaration.name.text)) edits.push([statement.getFullStart(), statement.getEnd(), '']);
      }
    }
    if (edits.length === 0) break;
    for (const [start, end, replacement] of edits.sort((a, b) => b[0] - a[0])) text = text.slice(0, start) + replacement + text.slice(end);
    text = text.replace(/\n{3,}/g, '\n\n');
  }
  return text;
};
