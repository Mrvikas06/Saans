import { describe, expect, it } from 'vitest';
import { EN_DICT } from '../../src/ui/i18n/en';
import { getTranslationDict } from '../../src/ui/i18n/useTranslation';

describe('i18n dictionary foundation', () => {
  it('provides non-empty English strings across all app sections', () => {
    const dict = getTranslationDict('en');
    expect(dict.appName).toBe('Saans');
    expect(dict.today.slotDo).toBe('DO');
    expect(dict.chat.quickPrompts.length).toBeGreaterThanOrEqual(3);
    expect(EN_DICT.indoor.plantsMythBody).toContain('Drexel');
  });
});
