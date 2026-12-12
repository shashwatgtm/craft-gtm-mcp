// PMF count fix (22 Nov 2026): the customer count behind the 30-customer cut-off in pmf_scorecard.
// It reads a number before the noun ("12 paying customers") as before, and now also a label before the number, as a
// founder fills in a form ("Customers: 12", "Customer count: 12", "No. of customers - 12", "Logos: 12").
// It stays narrow: a churn, retention, acquisition cost or NPS figure, a share ("12% of customers"), a growth figure
// ("customers grew 12%"), interviews, a target and a negation are never read as a count. "1,200" reads as 1200.

const COUNT_WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20 };
const WORDS = Object.keys(COUNT_WORDS).join('|');

// Number before the noun: the pattern live since the stop-the-harm release, with one fix. A comma is taken only as a
// thousands separator and the match stays on one line, so the "60" in "NPS: 60, Customers: 12" or in "NPS: 60" on the
// line above "Customers: 12" is no longer read as 60 customers.
const NUMBER_FIRST = new RegExp(String.raw`\b(\d{1,3}(?:,\d{3})+|\d+|${WORDS})[ \t]+(?:[a-z-]+[ \t]+){0,2}(?:customers|clients|logos)\b`, 'gi');

// Label before the number. The label starts a clause (start of text, or after a comma, semicolon, line break, bullet,
// bracket, colon or full stop), so "Target customers: 12" or "customer churn 3%" never match.
const LABEL = String.raw`(?:(?:total\s+|current\s+)?(?:number|no\.?|count|#)\s+of\s+)?(?:(?:paying|paid|active|current|live|total)\s+)?(?:customers?\s+logos?|clients?\s+logos?|customers?|clients?|logos?)(?:\s+count)?`;
const SEP = String.raw`(?:[ \t]*[:=\-–—][ \t]*|[ \t]+)`;
// A whole number with optional thousands groups, not followed by a decimal, a share, a multiple, a money unit or a
// time unit ("Customers 12 months" is a period, not a count).
const NUM = String.raw`(\d{1,3}(?:,\d{3})+|\d+|${WORDS})\b(?![.,]?\d|-|\s*(?:%|percent\b|per\s*cent\b|x\b|k\b|m\b|mn\b|bn\b|months?\b|mos?\b|years?\b|yrs?\b|weeks?\b|days?\b|quarters?\b))`;
const LABEL_FIRST = new RegExp(String.raw`(?:^|[\n,;(|•·:]|\.\s)\s*(?:[-*•]\s*)?(${LABEL})${SEP}${NUM}`, 'gi');

// Words in the same clause before the count that make it a target or a plan, not a count you have.
const PLAN_BEFORE = /\b(?:target(?:s|ed|ing)?|goal|aim(?:s|ed|ing)?|plan(?:s|ned|ning)?|want(?:s|ed)?|hope(?:s|d)?|hoping|expect(?:s|ed|ing)?|forecast(?:s|ed|ing)?|project(?:s|ed|ing)|need(?:s|ed)?|budget(?:s|ed)?\s+for|by\s+(?:next|the\s+end|end))\b/i;
// A negation just before the count ("not 12 customers", "do not have 12 customers", "never had 12 customers").
const NEGATION_BEFORE = /\b(?:not|never|n't)\s+(?:[a-z]+\s+)?$/i;
// Words after the count in the same clause that make it a future figure.
const NOT_A_COUNT_AFTER = /^[^,;\n.]*?\b(?:next\s+(?:quarter|month|year|fy)|by\s+(?:next|the\s+end|end|q[1-4]|20\d\d)|planned|targeted|in\s+the\s+pipeline)\b/i;
// A clause ends at a semicolon, line break, colon, full stop, or a comma that is not a thousands separator.
const CLAUSE_END = /[;\n:]|,(?!\d{3}(?!\d))|\.\s/g;

function clauseBefore(text: string, index: number): string {
  const before = text.slice(0, index);
  let cut = 0;
  for (const m of before.matchAll(CLAUSE_END)) cut = (m.index ?? 0) + m[0].length;
  return before.slice(cut);
}

function notACount(clause: string, after: string): boolean {
  return PLAN_BEFORE.test(clause) || NEGATION_BEFORE.test(clause) || NOT_A_COUNT_AFTER.test(after);
}

function valueOf(raw: string): number {
  const word = COUNT_WORDS[raw.toLowerCase()];
  return word ?? Number(raw.replace(/,/g, ''));
}

/** Reads the customer count from one text, or undefined. The first count in text order wins. */
export function readCustomerCountFrom(text: string): number | undefined {
  if (!text) return undefined;
  const found: { at: number; value: number }[] = [];
  for (const m of text.matchAll(NUMBER_FIRST)) {
    const at = m.index ?? 0;
    if (notACount(clauseBefore(text, at), text.slice(at + m[0].length))) continue;
    found.push({ at, value: valueOf(m[1]) });
  }
  for (const m of text.matchAll(LABEL_FIRST)) {
    const labelAt = (m.index ?? 0) + m[0].indexOf(m[1]);
    if (notACount(clauseBefore(text, labelAt), text.slice((m.index ?? 0) + m[0].length))) continue;
    found.push({ at: labelAt, value: valueOf(m[2]) });
  }
  found.sort((a, b) => a.at - b.at);
  return found[0]?.value;
}

/** Reads the customer count from the metrics first, then the product line. */
export function readCustomerCount(...texts: (string | undefined)[]): number | undefined {
  for (const text of texts) {
    const value = readCustomerCountFrom(text ?? '');
    if (value !== undefined) return value;
  }
  return undefined;
}
