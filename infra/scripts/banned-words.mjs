// BR-22: tìm chữ cấm trong chữ người dùng nhìn thấy, ở mọi app, mọi gói và dữ liệu trong db/. Danh sách chữ nằm ở packages/contracts/src/banned-words.ts.
// Chỉ xem nội dung chuỗi và chữ trong JSX; không xem tên biến, import, chú thích, kiểu dữ liệu.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import ts from 'typescript';

/** @typedef {{ text: string, line: number }} Piece Một đoạn chữ và dòng nó bắt đầu, tính từ 0. */

const SKIP_FOLDER = /^(?:node_modules|dist|coverage|test|tests|\..*|android|ios)$/;
const SKIP_FILE = /^(?:package\.json|tsconfig.*\.json|README\.md)$|\.test\.|\.d\.ts$/;
const ALLOW = /BR-22 cho phép:(.*)/;
const COMMENT_LINE = /^\s*(?:\/\/|\{?\/\*|--|<!--)/;

/** @type {(source: string) => string} Bỏ nội dung, giữ dấu xuống dòng để số dòng không lệch. */
const blank = (source) => source.replace(/[^\n]/g, ' ');
/** @type {(source: string, index: number) => number} */
const lineAt = (source, index) => source.slice(0, index).split('\n').length - 1;

/** @type {(source: string, name: string) => Piece[]} */
function fromCode(source, name) {
  const file = /\.(?:json|webmanifest)$/.test(name) ? ts.parseJsonText(name, source) : ts.createSourceFile(name, source, ts.ScriptTarget.Latest, true);
  /** @type {Piece[]} */
  const pieces = [];
  /** @type {(node: ts.Node) => void} */
  const visit = (node) => {
    if (ts.isImportDeclaration(node) || ts.isExportDeclaration(node) || ts.isTypeNode(node)) return;
    if (ts.isCallExpression(node) && (node.expression.kind === ts.SyntaxKind.ImportKeyword || node.expression.getText(file) === 'require')) return;
    if (ts.isPropertyAssignment(node)) return visit(node.initializer); // Tên trường không phải chữ hiển thị.
    if (ts.isStringLiteralLike(node) || ts.isTemplateHead(node) || ts.isTemplateMiddleOrTemplateTail(node) || ts.isJsxText(node)) {
      const start = ts.isJsxText(node) ? node.getFullStart() : node.getStart(file);
      if (!/^\S*package\.json$/.test(node.text)) pieces.push({ text: node.text, line: file.getLineAndCharacterOfPosition(start).line });
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
  return pieces;
}

/** @type {(source: string, comment: RegExp, strings: RegExp) => Piece[]} */
function fromStrings(source, comment, strings) {
  // Chuỗi đứng trước trong biểu thức, để "--" hay "/*" nằm trong chuỗi không bị coi là chú thích.
  return Array.from(source.matchAll(new RegExp(`(${strings.source})|${comment.source}`, 'g')))
    .filter((match) => match[1]).map((match) => ({ text: match[0], line: lineAt(source, match.index) }));
}

/** @type {Record<string, (source: string, name: string) => Piece[]>} */
const READERS = {
  ...Object.fromEntries(['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.json', '.webmanifest'].map((type) => [type, fromCode])),
  '.sql': (source) => fromStrings(source, /--[^\n]*|\/\*[\s\S]*?\*\//, /\b[eE]'(?:[^'\\]|\\[\s\S]|'')*'|'(?:[^']|'')*'|\$(?<tag>\w*)\$[\s\S]*?\$\k<tag>\$/),
  '.css': (source) => fromStrings(source, /\/\*[\s\S]*?\*\//, /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'/),
  '.svg': (source) => [{ text: source.replace(/<!--[\s\S]*?-->|<[^>]*>/g, blank), line: 0 }],
  ...Object.fromEntries(['.html', '.md', '.mdx'].map((type) => [type, (source) => [{ text: source.replace(/<!--[\s\S]*?-->/g, blank), line: 0 }]])),
};

/**
 * Lỗi trong một file, mỗi lỗi một dòng "file:dòng: ...". Cho qua một chỗ: ghi "BR-22 cho phép: <lý do>" trong chú thích ngay trên dòng đó hoặc cùng dòng.
 * @param {string} name
 * @param {string} content
 * @param {(text: string) => { word: string, index: number }[]} find
 */
export function checkFile(name, content, find) {
  const read = READERS[extname(name)];
  if (!read) return [];
  const source = content.normalize('NFC').replaceAll('\r\n', '\n');
  const lines = source.split('\n');
  /** @type {(line: number) => string | undefined} */
  const reason = (line) => {
    const above = lines[line - 1] ?? '';
    // Chú thích nằm cuối một dòng code chỉ tính cho dòng đó, không tính cho dòng dưới.
    return (lines[line]?.match(ALLOW) ?? (COMMENT_LINE.test(above) ? above.match(ALLOW) : null))?.[1];
  };
  return read(source, name).flatMap(({ text, line }) => {
    const shown = text.replace(/&nbsp;|&#160;|&#xa0;/gi, ' ');
    return find(shown).flatMap(({ word, index }) => {
      const at = line + lineAt(shown, index);
      const why = reason(at);
      if (why !== undefined && /\p{L}{2}/u.test(why)) return [];
      return [`${name}:${at + 1}: chữ cấm "${word}"${why === undefined ? '' : ', chỗ cho phép phải ghi lý do'}`];
    });
  });
}

/** @type {(root: string, folder: string) => string[]} */
const filesIn = (root, folder) => !existsSync(join(root, folder)) ? [] : readdirSync(join(root, folder), { withFileTypes: true }).flatMap((entry) => {
  const path = `${folder}/${entry.name}`;
  if (entry.isDirectory()) return SKIP_FOLDER.test(entry.name) ? [] : filesIn(root, path);
  return SKIP_FILE.test(entry.name) ? [] : [path];
});

/**
 * @param {string} root
 * @param {(text: string) => { word: string, index: number }[]} find
 */
export const checkRepo = (root, find) => ['apps', 'packages', 'db/migrations', 'db/seed'].flatMap((folder) => filesIn(root, folder))
  .filter((path) => extname(path) in READERS)
  .flatMap((path) => checkFile(path, readFileSync(join(root, path), 'utf8'), find));
