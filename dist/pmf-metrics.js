import { readSignal } from './text-signals.js';
const WORD_NUM = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100
};
function normalizePMFText(raw0) {
    let s = raw0
        .replace(/\bis\s+not\s+(?:above|below|over|under|more\s+than|less\s+than)\s+[^()]*\(\s*(?:it\s+is|actual\s+is|actually)\s+([^()]+)\)/gi, 'is $1')
        .replace(/\bis\s+not\s+(?:bad|low|poor|weak)\s+at\s+/gi, 'is ')
        .replace(/\b(?:lifetime value|ltv)\s+is\s+\w+\s+times\s+(?:customer acquisition cost|cac)\s*\(\s*([^()\s]+)\s+vs\.?\s+([^()\s]+)\s*\)/gi, 'lifetime value is $1; customer acquisition cost is $2');
    s = s.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\s+point\s+(zero|one|two|three|four|five|six|seven|eight|nine)\s+percent\b/gi, (_, a, b) => `${WORD_NUM[a.toLowerCase()] ?? 0}.${WORD_NUM[b.toLowerCase()] ?? 0}%`);
    s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\s+percent\b/gi, (_, tens, ones) => `${(WORD_NUM[tens.toLowerCase()] ?? 0) + (ones ? (WORD_NUM[ones.toLowerCase()] ?? 0) : 0)}%`);
    s = s.replace(/\b(net promoter score|nps)\s+is\s+(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\b/gi, (_, lbl, tens, ones) => `${lbl} is ${(WORD_NUM[tens.toLowerCase()] ?? 0) + (ones ? (WORD_NUM[ones.toLowerCase()] ?? 0) : 0)}`);
    if (!/\bretention\b|\bnrr\b/i.test(s)) {
        s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\s+out\s+of\s+(?:a\s+|one\s+|100\s+)?hundred\s+(?:accounts?|customers?)\s+renew/gi, (_, tens, ones) => `logo retention is ${(WORD_NUM[tens.toLowerCase()] ?? 0) + (ones ? (WORD_NUM[ones.toLowerCase()] ?? 0) : 0)}%`);
    }
    return s;
}
export function readPMFMetrics(rawInput) {
    const raw = normalizePMFText(rawInput);
    const result = { values: {}, currencies: {}, evidence: [], issues: [], retentionIsNet: false };
    const currency = '(?:\\b(?:USD|INR|SGD|EUR|GBP|AED|SAR|CAD|AUD|NZD|HKD|JPY|CNY|CHF|ZAR|BRL|MXN|KRW|SEK|NOK|DKK|PLN|TRY|IDR|MYR|THB|PHP|VND)\\b|US\\$|HK\\$|NZ\\$|S\\$|A\\$|C\\$|₹|€|£|¥|\\$)';
    const currencyName = (value) => ({ '₹': 'INR', '€': 'EUR', '£': 'GBP', 'US$': 'USD', 'S$': 'SGD', 'A$': 'AUD', 'C$': 'CAD', 'HK$': 'HKD', 'NZ$': 'NZD' }[value.toUpperCase()] || value.toUpperCase());
    // Consume numeric notation as a whole. Unsupported units and intervals must
    // never leave a truncated prefix available to the scalar scoring rules.
    const numericText = raw.replace(/\b\d{4}-\d{2}-\d{2}\b/g, '');
    // A fraction is one unsupported number, never its numerator. Dates are not fractions.
    const fraction = /(?<![/\d.])(?:(?:churn|nps|ltv|cac|mrr|arr|acv|retention|nrr|activation)[^.;\n]{0,30}?)?\d[\d,]*(?:\.\d+)?\s*\/\s*[+-]?\d[\d,]*(?:\.\d+)?(?!\s*\/\s*\d)(?!\d)/gi;
    for (const m of numericText.matchAll(fraction)) {
        const near = /(?:churn|nps|ltv|cac|mrr|arr|acv|retention|nrr|activation)/i.test(m[0]) || /^\s*%/.test(numericText.slice(m.index + m[0].length));
        if (near) {
            result.issues.push('Unsupported numeric fraction: "' + m[0].trim() + '". Supply one confirmed scalar in ordinary currency units or percent, with its measurement period. No numerator or denominator has been scored.');
            return result;
        }
    }
    const unsupported = /\d[\d,]*(?:\.\d+)?\s*(?:lakhs?|lacs?|crores?|thousand|million|billion|basis\s+points?|bps)\b|\d(?:\.\d+)?e[+-]?\d+\b|\d[\d,]*(?:\.\d+)?\s*(?:[kmb]\b)?\s*%?\s*(?:to|[-–—])\s*(?:(?:USD|INR|GBP|EUR|CAD|SGD)\s*|[$£€₹]\s*)?[+-]?\d|\bas\s+a\s+fraction\b/i.exec(numericText);
    if (unsupported) {
        result.issues.push('Unsupported numeric unit or interval: "' + unsupported[0] + '". Supply one confirmed scalar in ordinary currency units or percent, with its measurement period. No numeric prefix has been scored.');
        return result;
    }
    // A ratio owns its entire span: its CAC token is never an acquisition cost.
    const ratioLabel = 'ltv\\s*(?:-\\s*to\\s*-|to|/|:)\\s*cac(?:\\s+ratio)?';
    const ratioSpans = [...raw.matchAll(new RegExp('\\b' + ratioLabel + '\\b\\s*(?::|=|is|of|was)?\\s*([+-]?\\d+(?:\\.\\d+)?)', 'gi'))].map(m => [m.index, m.index + m[0].length]);
    const periodPrefix = '(?:(?:monthly|annual|yearly|quarterly)\\s+)?';
    const churnLabel = periodPrefix + '(?:logo\\s+)?churn(?:\\s+rates?)?';
    const retentionLabel = periodPrefix + '(?:(?:net revenue|net|customer|logo)\\s+)?(?<!gross\\s)(?<!gross revenue\\s)retention(?:\\s+rates?)?|nrr';
    const nextMeasure = new RegExp('\\b(?:' + churnLabel + '|' + retentionLabel + '|nps|activation|ltv|cac|mrr|arr|acv)\\b', 'i');
    const definitions = [
        ['ltvCacRatio', ratioLabel, 0, Infinity],
        ['churn', churnLabel, 0, 100],
        ['nps', '(?:nps|net promoter score)', -100, 100],
        ['ltv', '(?:ltv|(?:customer )?lifetime value)', 0, Infinity], ['cac', '(?:cac|customer acquisition cost)', 0, Infinity],
        ['mrr', '(?:mrr|monthly recurring revenue)', 0, Infinity],
        ['arr', '(?:arr|annual recurring revenue)', 0, Infinity],
        ['acv', '(?:acv|annual contract value|average contract value)', 0, Infinity],
        // Stop-the-harm S4 (22 Nov 2026): gross retention (GRR) is its own measure, so a typed GRR is scored and never
        // read as a second, conflicting value of net revenue retention.
        ['grossRetention', '(?:gross revenue retention|gross retention|grr)(?:\\s+rates?)?', 0, 100],
        ['retentionRate', retentionLabel, 0, Infinity],
        ['activationRate', 'activation(?:\\s+rates?)?', 0, 100],
    ];
    for (const [key, label, min, max] of definitions) {
        const money = ['ltv', 'cac', 'mrr', 'arr', 'acv'].includes(key);
        const unit = money ? '(?:' + currency + ')?' : '\\$?';
        const pattern = new RegExp('\\b(' + label + ')\\b\\s*(?::|=|is|of|was)?\\s*' + unit + '\\s*([+-]?\\d[\\d,]*(?:\\.\\d+)?)\\s*(?:([kmb])\\b)?\\s*(%)?' + (money ? '\\s*(?:' + currency + ')?' : ''), 'gi');
        const matches = [...raw.matchAll(pattern)];
        // Common percentage-first forms remain scoped to the named measure.
        if (!matches.length && ['churn', 'retentionRate', 'grossRetention', 'activationRate'].includes(key)) {
            const reversed = new RegExp('([+-]?\\d+(?:\\.\\d+)?)\\s*%\\s*(' + label + ')\\b', 'gi');
            for (const m of raw.matchAll(reversed)) {
                const fake = [m[0], m[2], m[1], undefined, '%'];
                fake.index = m.index ?? 0;
                matches.push(fake);
            }
        }
        for (const match of matches) {
            const index = match.index ?? 0;
            if (['ltv', 'cac'].includes(key) && ratioSpans.some(([start, end]) => index >= start && index < end))
                continue;
            const before = raw.slice(0, index).split(/[;\n]|(?<!\d)\.(?!\d)/).pop() ?? '';
            const after = raw.slice(index + match[0].length).split(/[;\n]|,(?!\d)|(?<!\d)\.(?!\d)/)[0];
            // A transport-escaped sentence stop can leave its escape after splitting.
            const sentence = (before + match[0] + after).trim().replace(/\\$/, '');
            const unobserved = /\b(?:target|goal|forecast|projected|projection|assumed|assumption|illustrative|hypothetical|expected|incorrect|invalid|withdrawn|retracted|not(?: an?| the)? (?:actual|measured|observed)|not achieved|actual is|was wrong)\b/i;
            // A directly attached correction can follow a full stop. Do not borrow a
            // qualification from a different metric or an unrelated revenue forecast.
            const following = raw.slice(index + match[0].length).match(/^[^.\n;]*\.\s*((?:(?:this|that)\s+(?:value|figure|metric|result)|the\s+(?:value|figure|metric|result)|(?:the\s+)?(?:nps|churn|ltv|cac|retention|activation)\s+(?:value|figure|metric|result))\b[^.\n;]*)/i)?.[1] || '';
            const refersToMetric = !/\b(?:nps|churn|ltv|cac|retention|activation)\b/i.test(following) || new RegExp('\\b' + label + '\\b', 'i').test(following);
            if (/\b(?:not|never|no longer|aim)\b/i.test(before.slice(-55)) || unobserved.test(before.slice(-55)) || unobserved.test(after) || (refersToMetric && unobserved.test(following))) {
                result.issues.push(`${key}: the fact was not clear; confirm the observed value. Read: "${sentence}".`);
                continue;
            }
            let value = Number(match[2].replace(/,/g, ''));
            const suffix = (match[3] ?? '').toLowerCase();
            if (suffix)
                value *= { k: 1e3, m: 1e6, b: 1e9 }[suffix];
            const net = /\bnrr\b|\bnet\b/i.test(match[1]);
            const upper = key === 'retentionRate' && !net ? 100 : max;
            if (!Number.isFinite(value) || value < min || value > upper || (key === 'cac' && value === 0)) {
                result.issues.push(`Invalid metric: ${match[1]} must be ${key === 'cac' ? 'greater than 0' : Number.isFinite(upper) ? `between ${min} and ${upper}` : `at least ${min}`}. Read: "${match[0]}".`);
                continue;
            }
            if (result.values[key] !== undefined && result.values[key] !== value) {
                result.issues.push(`${key}: conflicting values or bases; give one confirmed measure and period. Read: "${match[0]}".`);
                continue;
            }
            if (money) {
                const units = [...new Set((match[0].match(new RegExp(currency, 'gi')) || []).map(currencyName))];
                const prior = result.currencies[key];
                if (units.length > 1 || (prior && units.length && prior !== units[0])) {
                    result.issues.push(`${key}: conflicting currency units; confirm one amount and currency before comparison.`);
                    continue;
                }
                if (units[0])
                    result.currencies[key] = units[0];
            }
            if (key === 'churn' || (key === 'retentionRate' && !net)) {
                // A period belongs to one measure. In "monthly churn 3% and retention 92%"
                // the second figure has no period, even though both share a sentence.
                const periodKey = key === 'churn' ? 'churnMonths' : 'retentionMonths';
                const prefix = before.split(/,(?!\d)|%|\b(?:and|with|churn|retention)\b/i).pop() ?? '';
                const suffix = after.split(nextMeasure)[0].split(/\d+(?:\.\d+)?\s*%/)[0];
                const clause = (prefix + match[0] + suffix).trim();
                const periods = [
                    [12, /\b(?:annual(?:ly)?|yearly|per year|a year|(?:twelve|12)[ -]month|(?:over|in|during) (?:twelve|12) months)\b/i],
                    [3, /\b(?:quarterly|per quarter|(?:over|in|during) (?:three|3) months)\b/i],
                    [1, /\b(?:monthly|per month|a month|(?:over|in|during) (?:one|a|1) month)\b/i],
                ];
                const found = periods.filter(([, pattern]) => readSignal(clause, pattern).state === 'affirmed').map(([months]) => months);
                if (found.length > 1 || (result[periodKey] !== undefined && found.length && result[periodKey] !== found[0])) {
                    result.issues.push(`${key}: conflicting periods; give one confirmed measure and period.`);
                }
                if (found.length)
                    result[periodKey] = found[0];
            }
            result.values[key] = value;
            if (key === 'retentionRate') {
                const basis = net ? 'net_revenue' : /\b(?:logo|customer)\b/i.test(match[1]) ? 'logo' : /\bgross\b/i.test(match[1]) ? 'gross_revenue' : 'unspecified';
                if (result.retentionBasis && result.retentionBasis !== basis)
                    result.issues.push('retentionRate: different retention bases were supplied; choose one confirmed measure for this comparison.');
                result.retentionIsNet = net;
                result.retentionBasis = basis;
            }
            result.evidence.push(`${match[1]}: "${match[0]}"`);
        }
    }
    // Keep the general retention field available to readers when GRR is the
    // only measure. Never overwrite an explicit logo or net retention value.
    if (result.values.grossRetention !== undefined && result.values.retentionRate === undefined) {
        result.values.retentionRate = result.values.grossRetention;
        result.retentionBasis = 'gross_revenue';
    }
    if (result.values.ltv !== undefined && result.values.cac !== undefined) {
        const ltvCurrency = result.currencies.ltv, cacCurrency = result.currencies.cac;
        if (!ltvCurrency || !cacCurrency || ltvCurrency !== cacCurrency) {
            result.issues.push(`ltvCacRatio: currency units are ${ltvCurrency || 'not supplied'} for lifetime value and ${cacCurrency || 'not supplied'} for acquisition cost. Supply comparable amounts in the same stated currency and the conversion basis before calculating a ratio. No exchange rate has been assumed.`);
        }
    }
    return result;
}
//# sourceMappingURL=pmf-metrics.js.map