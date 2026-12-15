import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  PDFDict,
  PDFDocument,
  PDFHexString,
  PDFName,
  PDFString,
} from 'pdf-lib';
import { checkFeaturedCount } from '../../src/lib/projects.ts';

/**
 * @typedef {'OK' | 'FAIL'} Status
 * @typedef {{ id: string, status: Status, details: string[] }} CheckResult
 */

const RESUME = 'public/resume.pdf';

/**
 * ルートからの相対パスを `/` 区切りで返す。
 * @param {string} root
 * @param {string} p
 * @returns {string}
 */
function rel(root, p) {
  return path.relative(root, p).split(path.sep).join('/');
}

/**
 * dir の下のファイルを再帰で集める。ディレクトリのシンボリックリンクはたどらない。
 * @param {string} dir
 * @returns {string[]}
 */
function walkFiles(dir) {
  if (!existsSync(dir)) return [];
  /** @type {string[]} */
  const out = [];
  const entries = readdirSync(dir, { withFileTypes: true }).sort((a, b) =>
    a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
  );
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) out.push(...walkFiles(full));
    else if (e.isFile() || (e.isSymbolicLink() && isFile(full))) out.push(full);
  }
  return out;
}

/**
 * @param {string} p
 * @returns {boolean}
 */
function isFile(p) {
  try {
    return statSync(p).isFile();
  } catch {
    return false;
  }
}

/**
 * @param {string} root
 * @returns {{ result: CheckResult, bytes: Buffer | null }}
 */
function checkResumePdf(root) {
  const file = path.join(root, RESUME);
  /** @param {string} d */
  const fail = (d) => ({
    result: {
      id: 'resume-pdf',
      status: /** @type {Status} */ ('FAIL'),
      details: [d],
    },
    bytes: null,
  });
  if (!isFile(file)) return fail(`${RESUME} がない`);
  const bytes = readFileSync(file);
  if (bytes.length === 0) return fail(`${RESUME} が0バイト`);
  if (bytes.subarray(0, 5).toString('latin1') !== '%PDF-') {
    return fail(`${RESUME} が %PDF- で始まらない`);
  }
  return { result: { id: 'resume-pdf', status: 'OK', details: [] }, bytes };
}

/**
 * @param {unknown} obj
 * @returns {string}
 */
function textOf(obj) {
  if (obj === undefined || obj === null) return '';
  if (obj instanceof PDFString || obj instanceof PDFHexString) {
    try {
      return obj.decodeText();
    } catch {
      return obj.toString();
    }
  }
  return String(obj);
}

/**
 * @param {Buffer | null} bytes
 * @returns {Promise<CheckResult>}
 */
async function checkResumePdfMetadata(bytes) {
  const id = 'resume-pdf-metadata';
  if (bytes === null) {
    return { id, status: 'FAIL', details: [`${RESUME} を確かめられない`] };
  }
  let doc;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return {
      id,
      status: 'FAIL',
      details: [`${RESUME} を pdf-lib で読めない: ${message}`],
    };
  }
  // カタログがない PDF は /Metadata もないとみなす(AC-12)。
  const rootRef = doc.context.trailerInfo?.Root;
  const catalog = rootRef ? doc.context.lookup(rootRef) : undefined;
  const details = [];
  const ref = doc.context.trailerInfo?.Info;
  const obj = ref ? doc.context.lookup(ref) : undefined;
  if (obj instanceof PDFDict) {
    for (const key of ['Author', 'Creator', 'Producer']) {
      if (textOf(obj.lookup(PDFName.of(key))) !== '')
        details.push(`${key} が残っている`);
    }
    const title = textOf(obj.lookup(PDFName.of('Title')));
    if (/[\\/]|\.(docx?|pages|key|odt)/i.test(title)) {
      details.push('Title に元のファイルのパスか拡張子が入っている');
    }
  }
  if (catalog instanceof PDFDict && catalog.has(PDFName.of('Metadata'))) {
    details.push('Metadata(XMP)がカタログに残っている');
  }
  return { id, status: details.length > 0 ? 'FAIL' : 'OK', details };
}

/**
 * @param {string} root
 * @returns {CheckResult}
 */
function checkTodoContent(root) {
  const files = walkFiles(path.join(root, 'src'));
  const config = path.join(root, 'astro.config.mjs');
  if (isFile(config)) files.push(config);
  const entries = files
    .map((f) => ({ f, r: rel(root, f) }))
    .sort((a, b) => (a.r < b.r ? -1 : 1));
  const details = [];
  for (const { f, r } of entries) {
    const lines = readFileSync(f, 'utf8').split(/\r?\n/);
    lines.forEach((line, i) => {
      if (line.includes('TODO(content)')) {
        details.push(`${r}:${i + 1} TODO(content)`);
      }
    });
  }
  return {
    id: 'todo-content',
    status: details.length > 0 ? 'FAIL' : 'OK',
    details,
  };
}

/**
 * @param {string} root
 * @returns {Promise<CheckResult>}
 */
async function checkFeatured(root) {
  const id = 'featured';
  const source = 'src/content/projects.ts';
  const file = path.join(root, source);
  try {
    const { projects } = await import(pathToFileURL(file).href);
    if (!Array.isArray(projects)) {
      throw new Error('名前付き export の projects が配列ではない');
    }
    const { count, status } = checkFeaturedCount(projects);
    return {
      id,
      status,
      details:
        status === 'FAIL' ? [`featured が ${count} 件(2件以上が必要)`] : [],
    };
  } catch (cause) {
    const message = cause instanceof Error ? cause.message : String(cause);
    throw new Error(`${source}: ${message}`, { cause });
  }
}

/**
 * 判定のルートを決める。ふつうは cwd を使う。
 * `npm run check:release` で起動されたときは、npm を流したディレクトリ(INIT_CWD)を
 * ルートにする(npm は cwd をパッケージのルートに移すため)。
 * @param {{ cwd: string, env: Record<string, string | undefined> }} opts
 * @returns {string}
 */
export function resolveRoot({ cwd, env }) {
  const init = env.INIT_CWD;
  if (env.npm_lifecycle_event !== 'check:release' || !init) return cwd;
  return path.resolve(init);
}

/** 出力と戻り値の順番。 */
export const CHECK_IDS = [
  'resume-pdf',
  'resume-pdf-metadata',
  'todo-content',
  'featured',
];

/**
 * 判定が例外を投げても、その項目を FAIL にして続ける。
 * @param {string} id
 * @param {() => CheckResult | Promise<CheckResult>} fn
 * @returns {Promise<CheckResult>}
 */
async function guard(id, fn) {
  try {
    return await fn();
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return {
      id,
      status: 'FAIL',
      details: [`${id} を確かめられない: ${message}`],
    };
  }
}

/**
 * 公開前チェックを流し、項目ごとの状態と詳細を返す。ファイルは読むだけで変えない。
 * @param {string} root
 * @returns {Promise<CheckResult[]>}
 */
export async function runChecksWithDetails(root) {
  /** @type {{ result: CheckResult, bytes: Buffer | null }} */
  let pdf;
  try {
    pdf = checkResumePdf(root);
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    pdf = {
      result: {
        id: 'resume-pdf',
        status: 'FAIL',
        details: [`${RESUME} を確かめられない: ${message}`],
      },
      bytes: null,
    };
  }
  return [
    pdf.result,
    await guard('resume-pdf-metadata', () => checkResumePdfMetadata(pdf.bytes)),
    await guard('todo-content', () => checkTodoContent(root)),
    await guard('featured', () => checkFeatured(root)),
  ];
}

/**
 * 項目IDをキー、状態('OK' | 'FAIL')を値にした連想を返す。
 * @param {string} root
 * @returns {Promise<Record<string, Status>>}
 */
export async function runChecks(root) {
  const results = await runChecksWithDetails(root);
  return Object.fromEntries(results.map((r) => [r.id, r.status]));
}

export default runChecks;
