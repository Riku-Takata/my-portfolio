import { describe, expect, it } from 'vitest';
import { resume } from '../../src/content/resume';

describe('resume', () => {
  it('summary は 1 以上 120 以下の長さで空でない', () => {
    const { summary } = resume.profile;
    expect(summary).not.toBe('');
    expect(summary.length).toBeGreaterThanOrEqual(1);
    expect(summary.length).toBeLessThanOrEqual(120);
  });

  it('公開済みの値が確定した値のまま', () => {
    expect(resume.profile.nameJa).toBe('高田 莉玖');
    expect(resume.profile.nameEn).toBe('Riku Takata');
    expect(resume.profile.affiliation).toBe(
      'Toyama Prefecture University | Product Engineer',
    );
    expect(resume.profile.links).toEqual({
      github: 'https://github.com/Riku-Takata',
      zenn: 'https://zenn.dev/riku_takata',
      note: 'https://note.com/',
      speakerDeck: 'https://speakerdeck.com/',
      x: 'https://x.com/tk1_chestnut',
      email: 'RikuChestnut66@gmail.com',
      resumePdf: '/resume.pdf',
    });
  });
});
