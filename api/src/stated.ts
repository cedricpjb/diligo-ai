// What a sentence itself says about whose figure it is and on which accounting basis. Nothing here looks at the
// proof: reading the basis off whichever row happens to match the number is how a wrong answer gets approved.
export type Basis = 'managed' | 'reported';

const MANAGED = /\bmanaged\b|\bnon-?\s?GAAP\b|\bfully\s+taxable[-\s]equivalent\b/gi;
const GAAP = /(?<!\bnon-?\s?)\bGAAP\b/gi;
const REPORTED = /\breported\b/gi;
// "reported" is a label after these ("its reported revenue", "we posted reported revenue", "Net revenue - reported"). After anything
// else it may be the verb ("Example Corp reported revenue of..."), so it does not count.
const LABEL_BEFORE = /(?:^|[.!?:;|(\-\u2013\u2014]|['\u2019]s|s['\u2019]|\b(?:the|its|our|their|this|total|firmwide|consolidated|quarterly|of|in|versus|vs\.?|than|not|from|to|as|with|on\s+an?|posted|delivered|generated|recorded|achieved|earned|produced|had|was|were|is))\s*$/i;
const COPULA_AFTER = /^\s+(?:[a-z-]+\s+){0,4}(?:was|were|is|are)\b/i;

function reportedIsLabel(text: string, at: number): boolean {
  const before = text.slice(0, at).trimEnd();
  const after = text.slice(at + 'reported'.length);
  return /^\s+basis\b/i.test(after) || LABEL_BEFORE.test(before) || (/,$/.test(before) && COPULA_AFTER.test(after));
}

/** The basis the text states, or null when it states none or both. Only labels at or after `from` count. */
export function statedBasis(text: string, from = 0): Basis | null {
  const found = new Set<Basis>();
  for (const match of text.matchAll(MANAGED)) if (match.index >= from) found.add('managed');
  for (const match of text.matchAll(GAAP)) if (match.index >= from) found.add('reported');
  for (const match of text.matchAll(REPORTED)) if (match.index >= from && reportedIsLabel(text, match.index)) found.add('reported');
  return found.size === 1 ? [...found][0]! : null;
}

const WORD = /[A-Za-z0-9][A-Za-z0-9&-]*/g;
// Capitalised words that open a sentence or name a metric or a time, not a company.
const NOT_A_COMPANY = new Set(['a', 'an', 'and', 'the', 'our', 'its', 'their', 'this', 'that', 'we', 'they', 'it', 'in', 'on', 'for', 'at', 'as',
  'company', 'firm', 'group', 'bank', 'management', 'business', 'segment', 'division', 'board', 'total', 'net', 'gross', 'operating', 'reported',
  'managed', 'gaap', 'non-gaap', 'revenue', 'revenues', 'sales', 'cash', 'debt', 'income', 'margin', 'earnings', 'profit', 'expenses', 'costs',
  'quarter', 'quarterly', 'year', 'today', 'yesterday', 'last', 'first', 'second', 'third', 'fourth', 'consolidated', 'firmwide', 'usd', 'us']);
const SUFFIX = new Set(['inc', 'corp', 'corporation', 'co', 'company', 'ltd', 'llc', 'plc', 'group', 'holdings', 'the', 'and']);
const NAME = String.raw`((?:[A-Z][\w.&-]*[ \t]+(?:&[ \t]+)?){0,5}[A-Z][\w.&-]*)`;
const POSSESSIVE = new RegExp(String.raw`\b${NAME}['\u2019]s?(?=\s)`, 'g');
const SUBJECT = new RegExp(String.raw`^\s*(?:The\s+)?${NAME}\s+(?:reported|posted|delivered|generated|recorded|earned|had)\b`);

function nameWords(name: string): string[] { return (name.match(WORD) ?? []).map(word => word.toLowerCase()); }

/** A company the sentence names as the owner of the figure ("Example Corp's revenue"), or null. */
export function statedCompany(quote: string): string | null {
  const names = [...[...quote.matchAll(POSSESSIVE)].map(match => match[1]!), SUBJECT.exec(quote)?.[1]];
  for (const name of names) {
    if (!name) continue;
    const words = (name.match(WORD) ?? []);
    while (words.length && NOT_A_COMPANY.has(words[0]!.toLowerCase())) words.shift();
    if (words.length && !words.every(word => NOT_A_COMPANY.has(word.toLowerCase()) || /^(?:Q[1-4]|[1-4]Q\d*|FY\d*|\d+)$/i.test(word))) return words.join(' ');
  }
  return null;
}

/** True when every distinctive word of the company name appears in the text. */
export function mentionsCompany(text: string, name: string): boolean {
  const words = nameWords(name).filter(word => !SUFFIX.has(word));
  const present = new Set(nameWords(text));
  return words.length > 0 && words.every(word => present.has(word));
}
