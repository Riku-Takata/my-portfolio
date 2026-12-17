import type { Domain, MediaPolicyItem } from '../lib/schemas';

export type Resume = {
  profile: {
    nameJa: string;
    nameEn: string;
    affiliation: string;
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
  domains: Domain[];
  mediaPolicy: MediaPolicyItem[];
};

export const resume = {
  profile: {
    nameJa: '高田 莉玖',
    nameEn: 'Riku Takata',
    affiliation: 'Toyama Prefecture University | Product Engineer',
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
