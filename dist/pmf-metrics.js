import { readCustomerCountFrom } from './customer-count.js';
import { readSignal } from './text-signals.js';
import { PMF_RULES, yearlyLoss } from './pmf-rules.js';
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
    s = normalizeDecimalCommas(s);
    s = s.replace(/\b(zero|one|two|three|four|five|six|seven|eight|nine|ten)\s+point\s+(zero|one|two|three|four|five|six|seven|eight|nine)\s+percent\b/gi, (_, a, b) => `${WORD_NUM[a.toLowerCase()] ?? 0}.${WORD_NUM[b.toLowerCase()] ?? 0}%`);
    s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\s+percent\b/gi, (_, tens, ones) => `${(WORD_NUM[tens.toLowerCase()] ?? 0) + (ones ? (WORD_NUM[ones.toLowerCase()] ?? 0) : 0)}%`);
    s = s.replace(/\b(net promoter score|nps)\s+is\s+(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\b/gi, (_, lbl, tens, ones) => `${lbl} is ${(WORD_NUM[tens.toLowerCase()] ?? 0) + (ones ? (WORD_NUM[ones.toLowerCase()] ?? 0) : 0)}`);
    if (!/\bretention\b|\bnrr\b/i.test(s)) {
        s = s.replace(/\b(twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)(?:[-\s]+(one|two|three|four|five|six|seven|eight|nine))?\s+out\s+of\s+(?:a\s+|one\s+|100\s+)?hundred\s+(?:accounts?|customers?)\s+renew/gi, (_, tens, ones) => `logo retention is ${(WORD_NUM[tens.toLowerCase()] ?? 0) + (ones ? (WORD_NUM[ones.toLowerCase()] ?? 0) : 0)}%`);
    }
    return s
        .replace(/(\d+(?:\.\d+)?\s*%\s+a month)\s+(?=with\s+\d+(?:\.\d+)?%\s+(?:annual|yearly)\s+(?:logo\s+)?retention)/gi, 'monthly churn $1, ')
        .replace(/(\btelecom\s*,\s*)(\d+(?:\.\d+)?\s*%\s+a month)/gi, '$1monthly churn $2')
        .replace(/(\b\d+(?:\.\d+)?\s*%\s*)yearly retention\b/gi, '$1annual retention');
}
const MAGNITUDES = {
    k: 1e3, thousand: 1e3, l: 1e5, lakh: 1e5, lac: 1e5, m: 1e6, million: 1e6,
    cr: 1e7, crore: 1e7, b: 1e9, billion: 1e9,
};
const MONEY_SUFFIX = 'k|thousand|l|lakhs?|lacs?|m|million|cr|crores?|b|billion';
const RATIO_LABEL = '(?:ltv|(?:customer )?lifetime value)\\s*(?::|/|to|-to-)\\s*(?:cac|(?:customer )?acquisition cost)';
const SCALAR = '[+-]?\\d[\\d,]*(?:\\.\\d+)?';
const NON_FACT = /\b(?:target|goal|forecast|projected|projection|assumed|assumption|illustrative|hypothetical|expected|incorrect|invalid|withdrawn|retracted|not(?: an?| the)? (?:actual|measured|observed)|not achieved|actual is|was wrong)\b/i;
const currencies = '(?:\\b(?:USD|INR|SGD|EUR|GBP|AED|SAR|CAD|AUD|NZD|HKD|JPY|CNY|CHF|ZAR|BRL|MXN|KRW|SEK|NOK|DKK|PLN|TRY|IDR|MYR|THB|PHP|VND|Rs|rupees?)\\b|US\\$|HK\\$|NZ\\$|S\\$|A\\$|C\\$|₹|€|£|¥|\\$)';
const definitions = [
    ['churn', '(?:(?:monthly|annual|yearly|quarterly)\\s+)?(?:logo\\s+)?churn(?:\\s+rates?)?', 0, 100],
    ['nps', '(?:nps|net promoter score)', -100, 100],
    ['ltv', '(?:ltv|(?:customer )?lifetime value)', 0, Infinity], ['cac', '(?:cac|customer acquisition cost)', 0, Infinity],
    ['mrr', '(?:mrr|monthly recurring revenue)', 0, Infinity],
    ['arr', '(?:arr|annual recurring revenue)', 0, Infinity],
    ['acv', '(?:acv|annual contract value|average contract value)', 0, Infinity],
    ['nrr', '(?:nrr|net(?: revenue)? retention)(?:\\s+rates?)?', 0, Infinity],
    ['grr', '(?:grr|gross(?: revenue)? retention)(?:\\s+rates?)?', 0, 100],
    ['retentionRate', '(?:(?:monthly|quarterly|annual|annually|yearly)\\s+)?(?:(?:customer|logo)\\s+)?retention(?:\\s+rates?)?', 0, 100],
    ['activationRate', 'activation(?:\\s+rates?)?', 0, 100],
    ['payback', '(?:cac|customer acquisition cost)\\s+payback(?:\\s+period)?|payback(?:\\s+period)?', 0, Infinity],
];
const isMoney = (key) => ['ltv', 'cac', 'mrr', 'arr', 'acv'].includes(key);
const moneyLabels = definitions.filter(([key]) => isMoney(key)).map(([, label]) => label).join('|');
const amountBefore = new RegExp(String.raw `\b(?:${moneyLabels})\b\s*(?::|=|is|of|was)?\s*(?:${currencies})?\s*[+-]?$`, 'i');
const amountAfter = new RegExp(String.raw `^(?:\s*(?:${MONEY_SUFFIX})\b)?\s*(?:${currencies})?\s+(?:in\s+)?(?:${moneyLabels})\b`, 'i');
const ratioBefore = new RegExp(String.raw `\b${RATIO_LABEL}\s*(?:ratio\s*)?(?::|=|is|of|was)?\s*[+-]?$`, 'i');
const scalarLabels = definitions.filter(([key]) => !isMoney(key)).map(([, label]) => label).join('|');
const scalarBefore = new RegExp(String.raw `\b(?:${scalarLabels}|(?:revenue\s*)?growth|referral(?:\s+rates?)?|trial\s*(?:conversion|to\s*paid)|expansion)\b\s*(?::|=|is|of|was)?\s*\$?\s*[+−-]?\s*$`, 'i');
const ratioAfter = new RegExp(String.raw `^\s*(?:x|times)?\s+${RATIO_LABEL}\b`, 'i');
const wholeLabel = /\b(nps|customers|clients|accounts|logos|seats|users|days|cycle|team(?:\s+of)?|survey\s+of|n)\s*(?::|=|is|of|was)?\s*[+-]?$/i;
const percentMeasure = /^\s*(?:%|percent\b|per cent\b)\s*(?:monthly|quarterly|annually|annual|yearly|churn|retention|logo|customer|gross|net|grr|nrr|activation|growth|revenue|trial|paid|very disappointed)\b/i;
// Match a complete number so a group or the tail of a mixed separator amount
// cannot become a decimal. A comma between facts is outside the number.
export function normalizeDecimalCommas(text) {
    return text.replace(/(?<![\p{L}\p{N}.]|\d,)(\d+),(\d{1,2})(?!\d|[.,]\d)/gu, (token, whole, part, index) => {
        const before = text.slice(0, index);
        const after = text.slice(index + token.length);
        const label = percentMeasure.test(after) && wholeLabel.exec(before);
        if (label) {
            // NPS also accepts grouped digits. Separate the next fact so its
            // percentage cannot be consumed as part of the score.
            return /^nps$/i.test(label[1]) ? whole + ', ' + part : token;
        }
        const percentage = /^\s*(?:%|percent\b|per cent\b)/i.test(after);
        const scalar = percentage || scalarBefore.test(before) || ratioBefore.test(before) || ratioAfter.test(after);
        // LTV and CAC in a ratio are not money labels.
        const decimal = scalar ? whole.length <= 3 : amountBefore.test(before) || amountAfter.test(after);
        return decimal ? whole + '.' + part : token;
    });
}
function segmentGrr(raw, result) {
    // One retention observation per named cohort. A second cohort may inherit the explicitly named GRR measure.
    const name = '(?!(?:grr|nrr|annual|yearly|monthly|gross|net|logo|customer|total|overall|blended|target|goal)\\b)[a-z][a-z0-9]*(?:[- ][a-z][a-z0-9]*){0,4}?';
    const label = '(?:grr|gross(?: revenue)? retention)';
    const pattern = new RegExp(`(^|[;\\n]|,(?!\\d)|\\b(?:vs\\.?|versus|and)\\s+)(?:\\s*(?:segment split|segments)\\s*:\\s*)?\\s*(${name})\\s*:?\\s*(?:(${label})\\s*(?::|=|is|of)?\\s*)?(\\d+(?:\\.\\d+)?)\\s*%(?!\\s*(?:nrr|churn|growth|activation|paid|very|retention))`, 'gim');
    const rows = [...raw.matchAll(pattern)];
    if (!rows.some(row => row[3]))
        return raw;
    const firstExplicit = rows.findIndex(row => !!row[3]);
    const segments = rows.filter((row, i) => row[3] || i > firstExplicit && !/\b(?:arr|nrr|retention|churn|nps|activation|payback|growth|share|survey|disappointed)\b/i.test(row[2]));
    if (segments.length < 2)
        return raw;
    let remainder = raw;
    for (const row of segments.reverse()) {
        const name = row[2].trim();
        const grr = Number(row[4]);
        const previous = result.segments.find(s => s.name.toLowerCase() === name.toLowerCase());
        if (grr > 100)
            result.unread.push(row[0].trim());
        else if (previous && previous.grr !== grr)
            result.issues.push(`Gross revenue retention for ${name} is given as both ${grr}% and ${previous.grr}%.`);
        else if (!previous)
            result.segments.push({ name, grr });
        const i = row.index + row[1].length;
        remainder = remainder.slice(0, i) + ' '.repeat(row[0].length - row[1].length) + remainder.slice(row.index + row[0].length);
    }
    result.segments.sort((a, b) => b.grr - a.grr || a.name.localeCompare(b.name, 'en'));
    return remainder;
}
// Keep the live reader for labels, count words, grouped digits, targets and periods.
// A total customer count remains visible but only an explicit paid cohort can justify scaling.
function readCohort(text, result) {
    for (const clause of text.split(/[;\n]|,(?!\d)|\.(?=\s|$)(?<!\bno\.)|\band\b/i)) {
        if (NON_FACT.test(clause) || /\b(?:free|trials?|unpaid|potential|pipeline|prospective|surveyed|interviewed|respondents?|not|never|including|of whom|of which|responses? from)\b/i.test(clause))
            continue;
        const normalized = clause.replace(/\baccounts?\b/gi, 'customers')
            .replace(/\b(customers?|clients?|logos?)(\s+count)?\s+(?:is|are)\s+/gi, '$1$2: ');
        if (/\b\d+\.\d+\s+(?:(?:paid|paying)\s+)?(?:customers?|clients?|logos?)\b|-\d+\s+(?:paying|paid)\b/i.test(normalized))
            continue;
        const observed = readCustomerCountFrom(normalized);
        if (!Number.isSafeInteger(observed))
            continue;
        const paid = /\b(?:paying|paid)\s+(?:(?:enterprise|smb|active|cybersecurity|fintech)\s+)?(?:customers?|clients?|logos?)\b/i.test(normalized)
            && normalized.match(/\b(?:customers?|clients?|logos?)\b/gi)?.length === 1;
        if (paid && result.paidCustomerCount !== undefined && result.paidCustomerCount !== observed)
            result.issues.push('Paying customer count is given as both ' + result.paidCustomerCount + ' and ' + observed + '.');
        else if (paid)
            result.paidCustomerCount = observed;
        result.customerCount ??= observed;
    }
}
export function readPMFMetrics(rawInput, product = '') {
    const result = { values: {}, currencies: {}, evidence: [], issues: [], unread: [], segments: [] };
    let raw = segmentGrr(normalizePMFText(rawInput), result);
    const currencyName = (value) => ({ '₹': 'INR', 'RS': 'INR', 'RUPEES': 'INR', 'RUPEE': 'INR', '€': 'EUR', '£': 'GBP', 'US$': 'USD', 'S$': 'SGD', 'A$': 'AUD', 'C$': 'CAD', 'HK$': 'HKD', 'NZ$': 'NZD' }[value.toUpperCase()] || value.toUpperCase());
    readCohort(raw, result);
    if (result.customerCount === undefined)
        readCohort(product, result);
    if (result.paidCustomerCount !== undefined && result.customerCount !== undefined && result.paidCustomerCount > result.customerCount)
        result.issues.push('Paying customer count exceeds the total customer count. Confirm the two conflicting figures.');
    const ratio = new RegExp(`\\b${RATIO_LABEL}\\s*(?:ratio\\s*)?(?::|=|is|of|was)?\\s*(${SCALAR})\\s*(?:x|times)?(?![\\w./])|(?<![\\w./])(${SCALAR})\\s*(?:x|times)?\\s+${RATIO_LABEL}\\b`, 'gi');
    raw = raw.replace(ratio, (token, forward, reverse, index) => {
        const prefix = raw.slice(0, index).split(/[;\n]|,(?!\d)/).pop() || '';
        const value = Number((forward || reverse).replace(/,/g, ''));
        if (NON_FACT.test(prefix) || /\b(?:not|never)\b/i.test(prefix) || value < 0 || !Number.isFinite(value))
            result.unread.push(token);
        else if (result.values.ltvCacRatio !== undefined && result.values.ltvCacRatio !== value)
            result.issues.push(`Lifetime value to acquisition cost ratio has conflicting values. Read: "${token}".`);
        else {
            result.values.ltvCacRatio = value;
            result.evidence.push(`LTV:CAC: "${token}"`);
        }
        return ' '.repeat(token.length);
    });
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
    const unsupported = /\d[\d,]*(?:\.\d+)?\s*(?:basis\s+points?|bps)\b|\d(?:\.\d+)?e[+-]?\d+\b|\d[\d,]*(?:\.\d+)?\s*(?:[kmb]\b)?\s*%?\s*(?:to|[-–—])\s*(?:(?:USD|INR|GBP|EUR|CAD|SGD)\s*|[$£€₹]\s*)?[+-]?\d|\bas\s+a\s+fraction\b/i.exec(numericText);
    if (unsupported) {
        result.issues.push('Unsupported numeric unit or interval: "' + unsupported[0] + '". Supply one confirmed scalar in ordinary currency units or percent, with its measurement period. No numeric prefix has been scored.');
        return result;
    }
    const nextMeasure = new RegExp('\\b(?:' + definitions.map(([, label]) => label).join('|') + ')\\b', 'i');
    for (const [key, label, min, max] of definitions) {
        const money = isMoney(key);
        // Read the complete monetary amount before interpreting currency specific separators.
        const number = money ? '[+-]?\\d+(?:[.,]\\d+)*' : SCALAR;
        const unit = money ? '(?:' + currencies + ')?' : '\\$?';
        const suffix = money ? `(?:\\s*(${MONEY_SUFFIX})\\b)?` : '()';
        const pattern = new RegExp('\\b(' + label + ')\\b\\s*(?::|=|is|of|was)?\\s*' + unit + '\\s*(' + number + ')' + suffix + '\\s*(%)?' + (money ? '\\s*(?:' + currencies + ')?' : key === 'payback' ? '\\s*(?:months?|mos?\\.?|years?)\\b' : ''), 'gi');
        const matches = [...raw.matchAll(pattern)];
        if (money) {
            const reversed = new RegExp(`(?<![\\w./])((?:${currencies})?\\s*${number}(?:\\s*(?:${MONEY_SUFFIX})\\b)?\\s*(?:${currencies})?)\\s+(?:in\\s+)?(${label})\\b(?!\\s*[:=]|\\s+(?:is|was|of)\\b)`, 'gi');
            for (const m of raw.matchAll(reversed)) {
                // A comma at the end belongs to the preceding amount, not the next metric.
                // Keep grouping commas inside numbers such as 1,500,000.
                if (m[1].trimEnd().endsWith(','))
                    continue;
                const amount = new RegExp(`(${number})(?:\\s*(${MONEY_SUFFIX})\\b)?`, 'i').exec(m[1]);
                if (!amount)
                    continue;
                const fake = Object.assign([m[0], m[2], amount[1], amount[2]], { index: m.index });
                if (!matches.some(prior => prior.index <= m.index && prior.index + prior[0].length > m.index))
                    matches.push(fake);
            }
        }
        // Common percentage-first forms remain scoped to the named measure.
        if (!matches.length && ['churn', 'retentionRate', 'activationRate', 'nrr', 'grr'].includes(key)) {
            const reversed = new RegExp('([+-]?\\d+(?:\\.\\d+)?)\\s*%\\s*(' + label + ')\\b', 'gi');
            for (const m of raw.matchAll(reversed)) {
                const fake = Object.assign([m[0], m[2], m[1], '', '%'], { index: m.index });
                matches.push(fake);
            }
        }
        for (const match of matches) {
            const index = match.index ?? 0;
            if (key === 'retentionRate' && /\b(?:net|gross)(?:\s+revenue)?\s+$/i.test(raw.slice(0, index)))
                continue;
            const before = raw.slice(0, index).split(/[;\n]|,(?!\d)|(?<!\d)\.(?!\d)/).pop() ?? '';
            const after = raw.slice(index + match[0].length).split(/[;\n]|,(?!\d)|(?<!\d)\.(?!\d)/)[0];
            // A transport-escaped sentence stop can leave its escape after splitting.
            const sentence = (before + match[0] + after).trim().replace(/\\$/, '');
            const unobserved = NON_FACT;
            // A directly attached correction can follow a full stop. Do not borrow a
            // qualification from a different metric or an unrelated revenue forecast.
            const following = raw.slice(index + match[0].length).match(/^[^.\n;]*\.\s*((?:(?:this|that)\s+(?:value|figure|metric|result)|the\s+(?:value|figure|metric|result)|(?:the\s+)?(?:nps|churn|ltv|cac|retention|activation)\s+(?:value|figure|metric|result))\b[^.\n;]*)/i)?.[1] || '';
            const refersToMetric = !/\b(?:nps|churn|ltv|cac|retention|activation)\b/i.test(following) || new RegExp('\\b' + label + '\\b', 'i').test(following);
            if (/\b(?:not|never|no longer|aim)\b/i.test(before.slice(-55)) || unobserved.test(before.slice(-55)) || unobserved.test(after) || (refersToMetric && unobserved.test(following))) {
                result.issues.push(`${key}: the fact was not clear; confirm the observed value. Read: "${sentence}".`);
                continue;
            }
            const units = money ? [...new Set((match[0].match(new RegExp(currencies, 'gi')) || []).map(currencyName))] : [];
            const amount = match[2];
            const euroGrouping = units[0] === 'EUR' && /^[+-]?\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?$/.test(amount);
            let value = Number(euroGrouping ? amount.replaceAll('.', '').replace(',', '.') : amount.replaceAll(',', ''));
            const multiplier = (match[3] ?? '').toLowerCase().replace(/s$/, '');
            if (multiplier)
                value *= MAGNITUDES[multiplier];
            if (key === 'payback' && /years?\b/i.test(match[0]))
                value *= 12;
            if (money && (match[4] || /^\s*(?:[a-z]+units?|[a-z]+illions?|\d)\b/i.test(after))) {
                result.unread.push(sentence);
                continue;
            }
            if (!Number.isFinite(value) || value < min || value > max || (key === 'cac' && value === 0)) {
                result.issues.push(`Invalid metric: ${match[1]} must be ${key === 'cac' ? 'greater than 0' : Number.isFinite(max) ? `between ${min} and ${max}` : `at least ${min}`}. Read: "${match[0]}".`);
                continue;
            }
            if (result.values[key] !== undefined && result.values[key] !== value) {
                result.issues.push(`${key}: conflicting values or bases; give one confirmed measure and period. Read: "${match[0]}".`);
                continue;
            }
            if (money) {
                const prior = result.currencies[key];
                if (units.length > 1 || (prior && units.length && prior !== units[0])) {
                    result.issues.push(`${key}: conflicting currency units; confirm one amount and currency before comparison.`);
                    continue;
                }
                if (units[0])
                    result.currencies[key] = units[0];
            }
            if (key === 'churn' || key === 'retentionRate') {
                // Read the period only in this metric's clause, never from a neighbouring measure.
                const prefix = before.split(/,(?!\d)|%|\b(?:and|with|churn|retention)\b/i).pop() ?? '';
                const suffix = after.split(nextMeasure)[0].split(/\d+(?:\.\d+)?\s*%/)[0];
                const clause = (prefix + match[0] + suffix).trim();
                const periods = [
                    [12, /\b(?:annual(?:ly)?|yearly|per year|a year|(?:twelve|12)[ -]month|(?:over|in|during) (?:twelve|12) months)\b/i],
                    [3, /\b(?:quarterly|per quarter|(?:over|in|during) (?:three|3) months)\b/i],
                    [1, /\b(?:monthly|per month|a month|(?:over|in|during) (?:one|a|1) month)\b/i],
                ];
                const found = periods.filter(([, pattern]) => readSignal(clause, pattern).state === 'affirmed').map(([months]) => months);
                const periodKey = key === 'churn' ? 'churnMonths' : 'retentionMonths';
                if (found.length > 1 || (result[periodKey] !== undefined && found.length && result[periodKey] !== found[0])) {
                    result.issues.push(`${key}: conflicting periods; give one confirmed measure and period.`);
                }
                result[periodKey] ??= found[0];
            }
            result.values[key] = value;
            result.evidence.push(`${match[1]}: "${match[0]}"`);
        }
    }
    if (result.values.ltv !== undefined && result.values.cac !== undefined) {
        const ltvCurrency = result.currencies.ltv, cacCurrency = result.currencies.cac;
        const bothCompact = ['ltv', 'cac'].every(k => result.evidence.some(e => new RegExp(`^(?:${k}|.*${k === 'ltv' ? 'lifetime value' : 'acquisition cost'}):.*\\d\\s*(?:${MONEY_SUFFIX})\\b`, 'i').test(e)));
        if (ltvCurrency !== cacCurrency || !ltvCurrency && !bothCompact) {
            result.issues.push(`ltvCacRatio: currency units are ${ltvCurrency || 'not supplied'} for lifetime value and ${cacCurrency || 'not supplied'} for acquisition cost. Supply comparable amounts in the same stated currency and the conversion basis before calculating a ratio. No exchange rate has been assumed.`);
        }
        else if (result.values.ltvCacRatio === undefined) {
            result.values.ltvCacRatio = result.values.ltv / result.values.cac;
        }
    }
    if (result.values.payback === undefined && /\bpayback(?:\s+period)?\s*(?:[:=]|is|of|was)?\s*\d/i.test(raw)) {
        result.issues.push('Supply CAC payback with its unit in months or years.');
    }
    const paid = /\b(?:([\d.]+)\s*%\s+of\s+(?:new|net new)\s+(?:arr|annual recurring revenue)\s+(?:(?:came|comes?|is|was)\s+)?from\s+paid\b|paid(?:[ -]channel(?:s)?| search| marketing| acquisition)?\s+share\s*(?:of (?:new|net new) (?:arr|annual recurring revenue))?\s*(?::|=|is|was)?\s*([\d.]+)\s*%)/gi;
    for (const m of raw.matchAll(paid)) {
        const share = Number(m[1] ?? m[2]);
        const prefix = raw.slice(0, m.index).split(/[;\n]|,(?!\d)|(?<!\d)\.(?!\d)/).pop() || '';
        if (!Number.isFinite(share) || share > 100 || NON_FACT.test(prefix) || /\bnot\b/i.test(prefix))
            result.unread.push(m[0]);
        else if (result.values.paidShare !== undefined && result.values.paidShare !== share)
            result.issues.push('Paid channel share of new ARR has conflicting values.');
        else
            result.values.paidShare = share;
    }
    const includesFigure = (clause, key, label) => result.values[key] === undefined && new RegExp(`\\b(?:${label})\\b`, 'i').test(clause);
    for (const clause of raw.split(/[;\n]|,(?!\d)/).map(line => line.trim())) {
        if (!/\d/.test(clause) || result.evidence.some(line => line.includes(clause))
            || result.values.paidShare !== undefined && /\bpaid\b/i.test(clause)
            || result.values.payback !== undefined && /\bpayback\b/i.test(clause))
            continue;
        const definition = definitions.find(([key, label]) => (key !== 'retentionRate' || !/\b(?:net|gross)(?:\s+revenue)?\s+retention\b/i.test(clause))
            && includesFigure(clause, key, label));
        const risk = result.values.paidShare === undefined && /\b(?:paid\s+(?:search|channels?)|paid-channel)\b/i.test(clause);
        if ((definition || risk) && !result.unread.includes(clause))
            result.unread.push(clause);
    }
    return result;
}
export function retentionConflict(reading, preLaunch) {
    const { churn, retentionRate, arr, mrr, nrr, grr } = reading.values;
    // Compare customer retention only over its stated period. Revenue can change independently.
    const months = reading.retentionMonths;
    if (reading.churnMonths && months && churn !== undefined && retentionRate !== undefined) {
        const retention = months === 12 ? 100 - yearlyLoss(churn, reading.churnMonths)
            : 100 * (1 - churn / 100) ** (months / reading.churnMonths);
        const period = months === 12 ? 'yearly' : months === 3 ? 'quarterly' : 'monthly';
        const gap = months === 12 ? PMF_RULES.retentionRoundingPoints : PMF_RULES.shortTermRetentionGap;
        if (Math.abs(retentionRate - retention) > gap) {
            return `The churn you gave implies about ${Number(retention.toFixed(1))}% ${period} customer retention, but you gave ${retentionRate}%. The gap is greater than ${gap} percentage point${gap === 1 ? '' : 's'}. Confirm that the two numbers use the same customers and period.`;
        }
    }
    if (preLaunch && ((arr ?? 0) > 0 || (mrr ?? 0) > 0))
        return 'You said the product is before launch and supplied positive recurring revenue. Confirm the launch status and the revenue period.';
    if (grr !== undefined && nrr !== undefined && grr > nrr)
        return `Gross revenue retention is ${grr}% but net revenue retention is ${nrr}%. Net retention includes expansion and cannot be lower for the same cohort and period.`;
    return undefined;
}
//# sourceMappingURL=pmf-metrics.js.map