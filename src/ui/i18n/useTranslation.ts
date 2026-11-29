import type { Language } from '../../domain/schemas';
import { EN_DICT } from './en';
import type { TranslationDict } from './types';

let hindiDict: TranslationDict | null = null;

export function registerHindiDict(dict: TranslationDict): void {
  hindiDict = dict;
}

export function getTranslationDict(language: Language): TranslationDict {
  if (language === 'hi' && hindiDict) {
    return hindiDict;
  }
  return EN_DICT;
}
