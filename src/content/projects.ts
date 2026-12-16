import type { ProjectEntry } from '../lib/schemas';

// TODO(content): 仮文言を含む。公開前に実測値・成果・外部リンクを実際の値に差し替える
export const projects: ProjectEntry[] = [
  {
    id: 'satellite-insar',
    title: '衛星 InSAR による地表変動の解析基盤',
    context: {
      label: '大学研究',
      period: { start: '2024-04', end: 'present' },
    },
    summary:
      'SAR 衛星データから広域の地表変動を自動抽出し、地図上で時系列可視化する解析パイプライン。',
    highlight:
      '手動中心だった干渉処理〜地図出力を Python / GDAL で自動化し、再現可能な解析フローを整備（仮文言）。',
    techStack: ['Python', 'GDAL', 'Docker', 'PostGIS', 'QGIS'],
    links: [],
    featured: true,
    order: 1,
  },
  {
    id: 'rag-knowledge-base',
    title: 'RAG による社内ナレッジ検索基盤',
    context: {
      label: '開発プロジェクト',
      period: { start: '2024-10', end: 'present' },
    },
    summary:
      '社内ドキュメントを横断検索し、出典付きで回答を返すハイブリッド RAG ナレッジ検索基盤。',
    highlight:
      '全文検索とベクトル検索の組み合わせとチャンク設計により、根拠の追跡性と検索精度を両立（仮文言）。',
    techStack: ['Python', 'TypeScript', 'PostgreSQL', 'pgvector', 'FastAPI'],
    links: [],
    featured: true,
    order: 2,
  },
];
