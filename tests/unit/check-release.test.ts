import { afterEach, describe, expect, it } from 'vitest';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { PDFDict, PDFDocument, PDFHexString, PDFName } from 'pdf-lib';
import defaultRun, {
  CHECK_IDS,
  resolveRoot,
  runChecks,
  runChecksWithDetails,
} from '../../scripts/lib/check-release.mjs';

type Result = { id: string; status: string; details: string[] };
type PdfOpts = {
  author?: string;
  title?: string;
  xmp?: boolean;
  objectStreams?: boolean;
};

const IDS = ['resume-pdf', 'resume-pdf-metadata', 'todo-content', 'featured'];
function infoDictOf(doc: PDFDocument): PDFDict | undefined {
  const ref = doc.context.trailerInfo?.Info;
  const obj = ref ? doc.context.lookup(ref) : undefined;
  return obj instanceof PDFDict ? obj : undefined;
}

async function makePdf(opts: PdfOpts = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create({ updateMetadata: false });
  doc.addPage();
  if (opts.author !== undefined) doc.setAuthor(opts.author);
  if (opts.title !== undefined) doc.setTitle(opts.title);
  if (opts.xmp) {
    doc.catalog.set(
      PDFName.of('Metadata'),
      doc.context.register(
        doc.context.flateStream('<x:xmpmeta/>', {
          Type: 'Metadata',
          Subtype: 'XML',
        }),
      ),
    );
  }
  return doc.save({ useObjectStreams: opts.objectStreams ?? false });
}

const dirs: string[] = [];
afterEach(() => {
  while (dirs.length > 0) rmSync(dirs.pop()!, { recursive: true, force: true });
});

function put(root: string, file: string, content: string | Uint8Array) {
  const full = path.join(root, file);
  mkdirSync(path.dirname(full), { recursive: true });
  writeFileSync(full, content);
}

const projectSource = 'src/content/projects.ts';

async function makeFixture(
  source = 'export const projects = [{ featured: true }, { featured: true }];',
): Promise<string> {
  const root = mkdtempSync(path.join(os.tmpdir(), 'check-release-'));
  dirs.push(root);
  put(root, 'public/resume.pdf', await makePdf());
  put(root, 'astro.config.mjs', 'export default {};\n');
  put(root, 'src/pages/index.astro', '---\n---\n<h1>hi</h1>\n');
  put(root, projectSource, source);
  return root;
}

function statusOf(results: Result[], id: string): string {
  return results.find((r) => r.id === id)!.status;
}
function detailsOf(results: Result[], id: string): string {
  return results.find((r) => r.id === id)!.details.join('\n');
}
function snapshot(root: string): Record<string, string> {
  const out: Record<string, string> = {};
  const walk = (dir: string) => {
    for (const e of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) walk(full);
      else {
        const st = statSync(full);
        out[path.relative(root, full)] =
          `${st.size}:${st.mtimeMs}:${readFileSync(full).toString('base64')}`;
      }
    }
  };
  walk(root);
  return out;
}

describe('check-release', () => {
  it('1: すべて満たすと4項目すべて OK', async () => {
    const root = await makeFixture();
    for (const objectStreams of [false, true]) {
      put(root, 'public/resume.pdf', await makePdf({ objectStreams }));
      const bytes = readFileSync(path.join(root, 'public/resume.pdf'));
      const doc = await PDFDocument.load(bytes, { updateMetadata: false });
      const info = infoDictOf(doc);
      for (const k of ['Producer', 'Creator', 'Author']) {
        expect(info?.has(PDFName.of(k)) ?? false).toBe(false);
      }
      expect(await runChecks(root)).toEqual({
        'resume-pdf': 'OK',
        'resume-pdf-metadata': 'OK',
        'todo-content': 'OK',
        featured: 'OK',
      });
    }
    expect(Object.keys(await runChecks(root))).toEqual(CHECK_IDS);
    const results: Result[] = await runChecksWithDetails(root);
    expect(results.map((r) => r.id)).toEqual(IDS);
    expect(CHECK_IDS).toEqual(IDS);
    expect(defaultRun).toBe(runChecks);
  });

  it('2: resume.pdf が0バイトだと pdf と metadata が FAIL', async () => {
    const root = await makeFixture();
    put(root, 'public/resume.pdf', '');
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf')).toBe('FAIL');
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
  });

  it('3: resume.pdf がないと FAIL でパスが入る', async () => {
    const root = await makeFixture();
    rmSync(path.join(root, 'public/resume.pdf'));
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf')).toBe('FAIL');
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
    expect(detailsOf(results, 'resume-pdf')).toContain('public/resume.pdf');
  });

  it('4: %PDF- で始まらないと FAIL', async () => {
    const root = await makeFixture();
    put(root, 'public/resume.pdf', 'hello');
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf')).toBe('FAIL');
    expect(detailsOf(results, 'resume-pdf')).toContain('public/resume.pdf');
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
  });

  it('4b: %PDF- で始まっても pdf-lib で読めないと metadata が FAIL', async () => {
    const root = await makeFixture();
    // 暗号化された PDF は pdf-lib の load が例外を投げる。
    put(
      root,
      'public/resume.pdf',
      '%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n' +
        '2 0 obj\n<< /Filter /Standard /V 1 /R 2 >>\nendobj\n' +
        'trailer\n<< /Root 1 0 R /Encrypt 2 0 R >>\n%%EOF\n',
    );
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf')).toBe('OK');
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
  });

  it('4c: Info もカタログもない最小の PDF は metadata が OK', async () => {
    const root = await makeFixture();
    put(root, 'public/resume.pdf', '%PDF-1.4\n%%EOF\n');
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf')).toBe('OK');
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('OK');
  });

  it('5: Author が残っていると FAIL', async () => {
    const root = await makeFixture();
    put(root, 'public/resume.pdf', await makePdf({ author: 'Riku' }));
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
    expect(detailsOf(results, 'resume-pdf-metadata')).toContain('Author');
  });

  it('6: オブジェクトストリームの Info の Author も見つける', async () => {
    const root = await makeFixture();
    const bytes = await makePdf({ author: 'Riku', objectStreams: true });
    expect(Buffer.from(bytes).toString('latin1')).not.toContain('/Author');
    put(root, 'public/resume.pdf', bytes);
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
    expect(detailsOf(results, 'resume-pdf-metadata')).toContain('Author');
  });

  it.each([
    ['C:\\Users\\me\\resume.docx', 'FAIL'],
    ['/Users/me/resume.pdf', 'FAIL'],
    ['resume.pages', 'FAIL'],
    ['Riku Takata Resume', 'OK'],
  ])('7: Title %s は %s', async (title, expected) => {
    const root = await makeFixture();
    put(root, 'public/resume.pdf', await makePdf({ title }));
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf-metadata')).toBe(expected);
    if (expected === 'FAIL')
      expect(detailsOf(results, 'resume-pdf-metadata')).toContain('Title');
  });

  it('8: カタログに Metadata があると FAIL', async () => {
    const root = await makeFixture();
    put(root, 'public/resume.pdf', await makePdf({ xmp: true }));
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('FAIL');
    expect(detailsOf(results, 'resume-pdf-metadata')).toContain('Metadata');
  });

  it('9: BOM だけの Author は空とみなす', async () => {
    const root = await makeFixture();
    const doc = await PDFDocument.create({ updateMetadata: false });
    doc.addPage();
    doc.setAuthor('x');
    infoDictOf(doc)!.set(PDFName.of('Author'), PDFHexString.of('FEFF'));
    put(root, 'public/resume.pdf', await doc.save());
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'resume-pdf-metadata')).toBe('OK');
  });

  it('10: TODO(content) の行を1行ずつ拾い、対象外は見ない', async () => {
    const root = await makeFixture();
    put(
      root,
      'src/lib/x.ts',
      'const a = 1;\n// TODO(content) a TODO(content) b\n',
    );
    put(root, 'astro.config.mjs', '// TODO(content)\nexport default {};\n');
    put(root, 'docs/a.md', 'TODO(content)\n');
    put(root, 'scripts/a.mjs', '// TODO(content)\n');
    put(root, 'README.md', 'TODO(content)\n');
    const results: Result[] = await runChecksWithDetails(root);
    expect(statusOf(results, 'todo-content')).toBe('FAIL');
    const details = results.find((r) => r.id === 'todo-content')!.details;
    expect(details).toContain('src/lib/x.ts:2 TODO(content)');
    expect(details.filter((d) => d.startsWith('src/lib/x.ts:2'))).toHaveLength(
      1,
    );
    expect(
      details.filter((d) => d.startsWith('astro.config.mjs:1')),
    ).toHaveLength(1);
    expect(details).toHaveLength(2);
    for (const d of details) {
      expect(d).not.toContain('docs/');
      expect(d).not.toContain('scripts/');
      expect(d).not.toContain('README.md');
    }
  });

  it.each([
    { flags: [], count: 0, status: 'FAIL' },
    { flags: [false, true, false], count: 1, status: 'FAIL' },
    { flags: [true, false, true], count: 2, status: 'OK' },
    { flags: [true, true, true, true], count: 4, status: 'OK' },
  ])(
    'TypeScript 原稿の $flags は $count 件で $status',
    async ({ flags, count, status }) => {
      const entries = JSON.stringify(flags.map((featured) => ({ featured })));
      const root = await makeFixture(`export const projects = ${entries};`);
      const results: Result[] = await runChecksWithDetails(root);
      expect(statusOf(results, 'featured')).toBe(status);
      expect(detailsOf(results, 'featured')).toBe(
        status === 'FAIL' ? `featured が ${count} 件(2件以上が必要)` : '',
      );
    },
  );

  it.each([
    ['export の欠落', 'export const other = [];', 'projects が配列ではない'],
    ['配列以外', 'export const projects = {};', 'projects が配列ではない'],
    ['読み込みエラー', 'throw new Error("fixture error");', 'fixture error'],
  ])(
    'TypeScript 原稿の%sで featured が FAIL',
    async (_name, source, reason) => {
      const root = await makeFixture(source);
      const results: Result[] = await runChecksWithDetails(root);
      expect(statusOf(results, 'featured')).toBe('FAIL');
      expect(detailsOf(results, 'featured')).toContain(projectSource);
      expect(detailsOf(results, 'featured')).toContain(reason);
    },
  );

  it('17: runChecks はファイルを変えない', async () => {
    const root = await makeFixture();
    const before = snapshot(root);
    await runChecksWithDetails(root);
    await runChecks(root);
    expect(snapshot(root)).toEqual(before);
  });

  it('18: TypeScript 原稿がなくても4項目を返す', async () => {
    const root = await makeFixture();
    rmSync(path.join(root, projectSource));
    const results: Result[] = await runChecksWithDetails(root);
    expect(results.map((r) => r.id)).toEqual(IDS);
    expect(results.map((r) => r.status)).toEqual(['OK', 'OK', 'OK', 'FAIL']);
    expect(detailsOf(results, 'featured')).toContain(projectSource);
  });

  it('resolveRoot: npm 経由のときだけ INIT_CWD を使う', async () => {
    const root = await makeFixture();
    const pkg = path.join(root, 'pkg');
    const outside = path.join(root, 'fixture');
    mkdirSync(pkg);
    mkdirSync(outside);
    const run = 'check:release';
    expect(resolveRoot({ cwd: pkg, env: {} })).toBe(pkg);
    expect(
      resolveRoot({
        cwd: pkg,
        env: { npm_lifecycle_event: 'test', INIT_CWD: outside },
      }),
    ).toBe(pkg);
    expect(
      resolveRoot({
        cwd: pkg,
        env: { npm_lifecycle_event: run, INIT_CWD: pkg },
      }),
    ).toBe(pkg);
    const inside = path.join(pkg, 'tmp', 'fixture');
    expect(
      resolveRoot({
        cwd: pkg,
        env: { npm_lifecycle_event: run, INIT_CWD: inside },
      }),
    ).toBe(inside);
    expect(
      resolveRoot({
        cwd: pkg,
        env: { npm_lifecycle_event: run, INIT_CWD: outside },
      }),
    ).toBe(outside);
  });
});
