import type { TimelineItem } from '../lib/schemas';

// TODO(content): 仮の経歴。公開前に実際の学歴・共同研究・展示会・学会発表・リンクへ書き換える
export const timeline: TimelineItem[] = [
  {
    kind: 'work',
    period: { start: '2024-10', end: 'present' },
    title: 'RAG による社内ナレッジ検索基盤の設計・開発（仮）',
    org: '個人・チーム開発',
    links: [],
  },
  {
    kind: 'research',
    period: { start: '2024-04', end: 'present' },
    title: '衛星 InSAR による地表変動解析パイプラインの研究（仮）',
    org: '富山県立大学',
    links: [],
  },
  {
    kind: 'education',
    period: { start: '2023-04', end: 'present' },
    title: '富山県立大学 在学（ソフトウェア・データ解析）（仮）',
    org: '富山県立大学',
    links: [],
  },
];
