import type { Language } from '../../domain/schemas';
import { EN_DICT } from './en';
import { HI_DICT } from './hi';
import type { TranslationDict } from './types';

export function getTranslationDict(language: Language): TranslationDict {
  return language === 'hi' ? HI_DICT : EN_DICT;
}
