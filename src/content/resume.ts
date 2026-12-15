import type { Domain, MediaPolicyItem } from '../lib/schemas';

export type Resume = {
  profile: {
    nameJa: string;
    nameEn: string;
    affiliation: string;
    focus: string[];
    coreTags: string[];
    summary: string; // トップの meta description と OGP の概要(String.length で 120 以内)
    links: {
      github: string;
      zenn: string;
      note: string;
      speakerDeck: string;
      x: string;
      email: string;
      resumePdf: '/resume.pdf';
    };
  };
  about: string[]; // 段落。1〜4個
  skills: { category: string; items: string[] }[];
  experience: {
    kind: 'education' | 'internship' | 'presentation' | 'work';
    title: string;
    org: string;
    start: string; // 'YYYY-MM'
    end?: string; // 'YYYY-MM' か 'present'
    note?: string;
  }[];
  domains: Domain[];
  mediaPolicy: MediaPolicyItem[];
};

export const resume = {
  profile: {
    nameJa: '高田 莉玖',
    nameEn: 'Riku Takata',
    affiliation: 'Toyama Prefecture University | Product Engineer',
    focus: [
      'Next.js',
      'React',
      'TypeScript',
      'Node.js',
      'Python',
      'Satellite Data',
      'XR',
    ],
    // TODO(content): 仮のタグ。公開前にコア領域のタグ(3〜4個)を最終調整する
    coreTags: ['Product Engineering', 'Satellite InSAR', 'AI / RAG Systems'],
    // TODO(content): 仮の概要。公開前に最終文言へ調整する(120文字以内)
    summary:
      'Web プロダクト開発と衛星 InSAR 解析・RAG 検索基盤の設計に取り組むエンジニア。設計の背景と技術選定の記録を公開しています。',
    links: {
      github: 'https://github.com/Riku-Takata',
      zenn: 'https://zenn.dev/riku_takata',
      // TODO(content): 仮の URL。note のプロフィールの URL に書き換える
      note: 'https://note.com/',
      // TODO(content): 仮の URL。Speaker Deck のプロフィールの URL に書き換える
      speakerDeck: 'https://speakerdeck.com/',
      x: 'https://x.com/tk1_chestnut',
      email: 'RikuChestnut66@gmail.com',
      resumePdf: '/resume.pdf',
    },
  },
  // TODO(content): 仮の段落。公開前に About の本文(1〜4段落)を最終調整する
  about: [
    '富山県立大学で衛星データ解析（InSAR）の研究に取り組みつつ、TypeScript / Python を軸にした Web プロダクトおよび AI・RAG 検索基盤の設計・実装を行っています。',
    '単なる機能実装にとどまらず、課題設定・アーキテクチャ選定・検証プロセスの再現性までを一貫して設計することを重視しています。',
  ],
  // TODO(content): 仮のスキル。公開前にカテゴリと項目を最終調整する
  skills: [
    {
      category: 'Web / Frontend',
      items: ['TypeScript', 'Next.js', 'React', 'Astro', 'Tailwind CSS'],
    },
    {
      category: 'Backend / AI',
      items: ['Python', 'Node.js', 'FastAPI', 'PostgreSQL', 'pgvector'],
    },
    {
      category: 'Satellite / GIS',
      items: ['InSAR', 'GDAL', 'PostGIS', 'QGIS', 'Docker'],
    },
  ],
  // TODO(content): 仮の経歴。公開前に実際の時期・所属・実績へ書き換える
  experience: [
    {
      kind: 'work',
      title: 'RAG による社内ナレッジ検索基盤の設計・開発（仮）',
      org: '個人・チーム開発',
      start: '2024-10',
      end: 'present',
    },
    {
      kind: 'education',
      title: '衛星 InSAR による地表変動解析パイプラインの研究（仮）',
      org: '富山県立大学',
      start: '2024-04',
      end: 'present',
    },
    {
      kind: 'education',
      title: '富山県立大学 在学（ソフトウェア・データ解析）（仮）',
      org: '富山県立大学',
      start: '2023-04',
      end: 'present',
    },
  ],
  // TODO(content): 仮の専門領域。公開前に実際の専門領域・キーワードへ最終調整する
  domains: [
    {
      title: 'Web プロダクト・AI 基盤',
      description:
        'TypeScript と Python を軸に、RAG 検索や業務ツールを設計から運用まで一貫して構築しています。',
      keywords: ['TypeScript', 'Next.js', 'Python', 'RAG / LLM'],
    },
    {
      title: '衛星データ解析・地理空間',
      description:
        'SAR 衛星の干渉解析（InSAR）と GIS を組み合わせ、広域の地表変動を可視化する解析基盤を研究しています。',
      keywords: ['Satellite InSAR', 'GDAL', 'GIS', 'Python'],
    },
  ],
  mediaPolicy: [
    {
      media: 'github',
      role: 'Code & Architecture',
      description: '実装、環境構築、構成図などの技術仕様(一次情報)',
    },
    {
      media: 'zenn',
      role: 'Tech Deep Dive',
      description: '技術選定の理由、ボトルネックの解き方、技術検証のログ',
    },
    {
      media: 'note',
      role: 'Context & Log',
      description:
        'カンファレンスの参加記、登壇・出展の振り返り、研究・開発の背景',
    },
    {
      media: 'slide',
      role: 'Slides',
      description: '展示会・学会・LT の発表スライド',
    },
  ],
} satisfies Resume;
