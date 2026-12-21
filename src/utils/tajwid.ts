export type TajwidRule = 'ghunnah' | 'qalqalah' | 'mad' | 'ikhfa';

export interface TajwidSegment {
  text: string;
  rule: TajwidRule | null;
}

const QALQALAH_LETTERS = new Set(['ق', 'ط', 'ب', 'ج', 'د']);
const SUKUN = '\u0652';
const SHADDA = '\u0651';
const MAD_TILDE = '\u0653';
const TANWIN = new Set(['\u064B', '\u064C', '\u064D']);
const IKHFA_LETTERS = new Set([
  'ت', 'ث', 'ج', 'د', 'ذ', 'ز', 'س', 'ش', 'ص', 'ض', 'ط', 'ظ', 'ف', 'ق', 'ك',
]);
const COMBINING_DIACRITICS = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

/**
 * Splits Arabic ayah text into safe declarative segments tagged with basic
 * tajwid cues (Ghunnah, Qalqalah, Mad Wajib/Jaiz, Ikhfa).
 * Note: Visual learning cue — always verify pronunciation with a qualified teacher.
 */
export function tokenizeTajwid(arabic: string): TajwidSegment[] {
  const tokens: Array<{ text: string; base: string; marks: string }> = [];
  for (let i = 0; i < arabic.length; ) {
    const ch = arabic[i];
    if (/\s/.test(ch)) {
      tokens.push({ text: ch, base: ch, marks: '' });
      i++;
      continue;
    }
    let j = i + 1;
    let marks = '';
    while (j < arabic.length && COMBINING_DIACRITICS.test(arabic[j])) {
      marks += arabic[j];
      j++;
    }
    tokens.push({ text: arabic.slice(i, j), base: ch, marks });
    i = j;
  }

  const nextBaseLetter = (fromIdx: number): string | null => {
    for (let k = fromIdx + 1; k < tokens.length; k++) {
      if (/\s/.test(tokens[k].base)) continue;
      return tokens[k].base;
    }
    return null;
  };

  const segments: TajwidSegment[] = [];
  const push = (text: string, rule: TajwidRule | null) => {
    if (!text) return;
    const prev = segments[segments.length - 1];
    if (prev && prev.rule === rule) {
      prev.text += text;
    } else {
      segments.push({ text, rule });
    }
  };

  for (let i = 0; i < tokens.length; i++) {
    const tk = tokens[i];
    let rule: TajwidRule | null = null;

    if (tk.marks.includes(MAD_TILDE)) {
      rule = 'mad';
    } else if ((tk.base === 'ن' || tk.base === 'م') && tk.marks.includes(SHADDA)) {
      rule = 'ghunnah';
    } else if (QALQALAH_LETTERS.has(tk.base) && tk.marks.includes(SUKUN)) {
      rule = 'qalqalah';
    } else if (
      (tk.base === 'ن' && tk.marks.includes(SUKUN)) ||
      [...TANWIN].some((t) => tk.marks.includes(t))
    ) {
      const nextL = nextBaseLetter(i);
      if (nextL && IKHFA_LETTERS.has(nextL)) {
        rule = 'ikhfa';
      }
    }

    push(tk.text, rule);
  }

  return segments;
}

export const TAJWID_CLASS_MAP: Record<TajwidRule, string> = {
  ghunnah: 'text-emerald-600 dark:text-emerald-400',
  qalqalah: 'text-sky-600 dark:text-sky-400',
  mad: 'text-rose-600 dark:text-rose-400',
  ikhfa: 'text-amber-600 dark:text-amber-400',
};
