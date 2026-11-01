import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  SOCIAL_KIT_ITEMS,
  socialKitCaption,
  socialKitMediaPath,
  socialKitPosterPath,
} from '@/lib/business/social-kit';

const LINK = 'https://www.paidquickapp.com/r/maria7k2q';

describe('social kit', () => {
  it('has reels and posts in both languages with media files on disk', () => {
    expect(SOCIAL_KIT_ITEMS.filter((i) => i.kind === 'reel').length).toBeGreaterThanOrEqual(3);
    expect(SOCIAL_KIT_ITEMS.filter((i) => i.kind === 'post').length).toBeGreaterThanOrEqual(5);
    for (const item of SOCIAL_KIT_ITEMS) {
      for (const language of ['en', 'es'] as const) {
        expect(existsSync(join('public', socialKitMediaPath(item, language)))).toBe(true);
        if (item.kind === 'reel') {
          expect(existsSync(join('public', socialKitPosterPath(item, language)))).toBe(true);
        }
      }
    }
  });

  it('puts the member link and the reward disclosure in every caption, with current pricing', () => {
    for (const item of SOCIAL_KIT_ITEMS) {
      const en = socialKitCaption(item, 'en', LINK);
      const es = socialKitCaption(item, 'es', LINK);
      expect(en).toContain(LINK);
      expect(es).toContain(LINK);
      expect(en).toContain('#ad');
      expect(es).toContain('recompensa');
      for (const text of [en, es]) {
        expect(text).not.toMatch(/\$9\b|Holiday|3 free|for life/i);
      }
    }
  });
});
