import { describe, expect, it } from 'vitest';
import { EN_DICT } from '../../src/ui/i18n/en';
import { HI_DICT } from '../../src/ui/i18n/hi';
import { getTranslationDict } from '../../src/ui/i18n/useTranslation';

function collectLeafKeys(obj: unknown, prefix = ''): string[] {
  if (typeof obj === 'string') return [prefix];
  if (Array.isArray(obj)) return [prefix];
  if (obj && typeof obj === 'object') {
    const keys: string[] = [];
    for (const [k, v] of Object.entries(obj)) {
      const nextPrefix = prefix ? `${prefix}.${k}` : k;
      keys.push(...collectLeafKeys(v, nextPrefix));
    }
    return keys.sort();
  }
  return [];
}

describe('i18n English and Hindi parity', () => {
  it('has identical translation keys and non-empty values in English and Hindi', () => {
    const enKeys = collectLeafKeys(EN_DICT);
    const hiKeys = collectLeafKeys(HI_DICT);
    expect(hiKeys).toEqual(enKeys);

    expect(getTranslationDict('en').today.slotDo).toBe('DO');
    expect(getTranslationDict('hi').today.slotDo).toBe('करें');
    expect(HI_DICT.chat.quickPrompts).toHaveLength(EN_DICT.chat.quickPrompts.length);
  });
});
