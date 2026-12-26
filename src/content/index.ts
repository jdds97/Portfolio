import { en, type Text } from './en.ts';
import { es } from './es.ts';
import { nl } from './nl.ts';

export type { Text };
export const TEXTS = { en, es, nl };
export type Lang = keyof typeof TEXTS;
export const LANGS = Object.keys(TEXTS) as Lang[];

/** English lives at the root; the others have their own address. */
export const pathOf = (lang: Lang) => (lang === 'en' ? '' : `${lang}/`);
