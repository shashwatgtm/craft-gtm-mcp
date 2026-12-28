import { counted } from "./utils.js";
import { readCustomerCountFrom } from './customer-count.js';
import { missingInput } from './missing-input.js';
import { satisfactionEvidence } from './satisfaction-evidence.js';
import { readAssessmentDate } from './supplied-date.js';
import { explainSector } from './verticals.js';
import { pmfBenchmarkNotice, frictionReading, readSignal } from './text-signals.js';
import { exampleDefaults, PMF_RULES, pmfCall, surveyIsBorderline, yearlyLoss } from './pmf-rules.js';
import { normalizeDecimalCommas, readPMFMetrics, retentionConflict } from './pmf-metrics.js';
import { parseMetrics, pct, scoreMetric, describeChoice, readableChoice, cap, unscoredFigures, EXAMPLE_FIGURES, SUGGESTION_FOOTER } from './utils.js';
import { readContext, sectorNotes, answerFor, splitItems, q, andList, capEcho, lcFirst } from './context.js';
import { MODEL_MEASURES } from './sector-playbooks.js';
export function generatePMFScorecard(args) {
    const benchmarkNotice = pmfBenchmarkNotice(args, text => { const r = explainSector({ seller: [text] }); return { id: r.vertical?.id, name: r.vertical?.name, source: r.source }; });
    const assessment = readAssessmentDate(args.current_metrics);
    const metricText = normalizeDecimalCommas(args.current_metrics);
    const metrics = parseMetrics(metricText);
    const reading = readPMFMetrics(args.current_metrics, args.product);
    const scoringEvidence = reading.evidence.filter(line => !/^(?:mrr|monthly recurring revenue|arr|annual recurring revenue|acv|annual contract value|average contract value):/i.test(line));
    const metricNames = {
        churn: 'Churn', nps: 'NPS', ltv: 'Lifetime value', cac: 'Customer acquisition cost',
        mrr: 'Monthly recurring revenue', arr: 'Annual recurring revenue', acv: 'Annual contract value',
        retentionRate: 'Retention', grr: 'Gross revenue retention', nrr: 'Net revenue retention',
        activationRate: 'Activation', ltvCacRatio: 'Lifetime value to acquisition cost ratio',
    };
    for (const key of ['churn', 'nps', 'ltv', 'cac', 'mrr', 'arr', 'acv', 'retentionRate', 'activationRate', 'ltvCacRatio'])
        delete metrics[key];
    Object.assign(metrics, reading.values);
    const { grr, nrr, paidShare } = reading.values;
    const { paidCustomerCount } = reading;
    let calculatedPayback;
    if (reading.values.payback === undefined && paidCustomerCount !== undefined && paidCustomerCount > 0
        && metrics.cac !== undefined && metrics.arr !== undefined && metrics.arr > 0) {
        if (reading.currencies.cac && reading.currencies.cac === reading.currencies.arr) {
            calculatedPayback = metrics.cac / (metrics.arr / paidCustomerCount) * 12;
        }
        else {
            reading.issues.push('Supply CAC and ARR in the same stated currency before calculating payback.');
        }
    }
    const payback = reading.values.payback ?? calculatedPayback;
    const r = PMF_RULES;
    const riskLine = [
        `CAC payback ${payback === undefined ? 'not given' : counted(pct(payback), 'month')}${reading.values.payback === undefined && calculatedPayback !== undefined ? ' (CAC divided by monthly recurring revenue per paying customer)' : ''}${payback !== undefined && payback > r.paybackRisk ? ` (risk above ${r.paybackRisk} months)` : ''}`,
        `Growth ${metrics.revenueGrowth === undefined ? 'not given' : pct(metrics.revenueGrowth) + '%'}`,
        `Paid channel share of new ARR ${paidShare === undefined ? 'not given' : pct(paidShare) + '%'}${paidShare !== undefined && paidShare > r.paidShareRisk ? ` (risk above ${r.paidShareRisk}%)` : ''}`,
    ].join('. ') + '.';
    const money = (key, value) => {
        const currency = reading.currencies[key];
        const amount = value.toLocaleString('en-US', { minimumFractionDigits: currency === 'EUR' && !Number.isInteger(value) ? 2 : 0 });
        return currency === '$' ? '$' + amount : currency ? currency + ' ' + amount : amount + ' (currency not supplied)';
    };
    const marketType = args.target_market || 'other';
    // Define benchmarks by market type
    const benchmarks = {
        enterprise_saas: {
            churn: { low: 1, medium: 3, high: 5 },
            nps: { low: 30, medium: 50, high: 70 },
            ltvCac: { low: 2, medium: 3, high: 5 },
            retention: { low: 85, medium: 90, high: 95 },
            activation: { low: 40, medium: 60, high: 80 }
        },
        smb_saas: {
            churn: { low: 3, medium: 5, high: 8 },
            nps: { low: 25, medium: 40, high: 60 },
            ltvCac: { low: 2, medium: 3, high: 4 },
            retention: { low: 75, medium: 85, high: 92 },
            activation: { low: 30, medium: 50, high: 70 }
        },
        consumer: {
            churn: { low: 5, medium: 8, high: 12 },
            nps: { low: 20, medium: 35, high: 55 },
            ltvCac: { low: 1.5, medium: 2.5, high: 4 },
            retention: { low: 60, medium: 75, high: 85 },
            activation: { low: 20, medium: 40, high: 60 }
        },
        marketplace: {
            churn: { low: 4, medium: 7, high: 10 },
            nps: { low: 25, medium: 40, high: 55 },
            ltvCac: { low: 2, medium: 3, high: 5 },
            retention: { low: 65, medium: 80, high: 90 },
            activation: { low: 25, medium: 45, high: 65 }
        },
        fintech: {
            churn: { low: 2, medium: 4, high: 6 },
            nps: { low: 35, medium: 50, high: 70 },
            ltvCac: { low: 2.5, medium: 4, high: 6 },
            retention: { low: 80, medium: 90, high: 95 },
            activation: { low: 35, medium: 55, high: 75 }
        },
        other: {
            churn: { low: 3, medium: 5, high: 8 },
            nps: { low: 25, medium: 40, high: 60 },
            ltvCac: { low: 2, medium: 3, high: 4 },
            retention: { low: 70, medium: 82, high: 90 },
            activation: { low: 30, medium: 50, high: 70 }
        }
    };
    // Run 19 (D80, rule B82): a market choice with no example range of its own reuses an existing labelled range; no new benchmark
    // number is added. The answer says which range was used.
    const RANGE_FOR = { logistics_tech: 'enterprise_saas', vertical_saas: 'enterprise_saas', ai_native: 'enterprise_saas', software: 'enterprise_saas', cybersecurity: 'enterprise_saas', ites: 'other', telecom: 'other' };
    const rangeKey = benchmarks[marketType] ? marketType : (RANGE_FOR[marketType] || 'other');
    const b = benchmarks[rangeKey];
    const rangeNote = rangeKey === marketType
        ? `Benchmark ranges: the example ranges for the ${readableChoice(marketType)} market segment.`
        : `Benchmark ranges: the tool has no example ranges of its own for ${readableChoice(marketType)}, so it uses its ${rangeKey === 'other' ? 'generic (other)' : readableChoice(rangeKey)} example ranges. Replace them with your own.`;
    // The business model and the sector, read from the inputs (the hint from the market choice comes after business_model).
    const HINT = { enterprise_saas: 'saas', smb_saas: 'saas', marketplace: 'marketplace', ites: 'services', telecom: 'connectivity' };
    const hint = HINT[marketType] ?? (/\bmrr\b/i.test(args.current_metrics) ? 'saas' : null);
    const ctx = readContext({ model: args.business_model, hintModel: hint, vertical: marketType, sector: args.your_sector }, { seller: [args.product], context: [args.current_metrics, args.customer_feedback] });
    // Activation measures the first use of a software subscription: it is not scored for services, connectivity or investment.
    const activationModel = !args.business_model && (marketType === 'ites' || marketType === 'telecom') ? hint : ctx.model;
    const activationApplies = !(activationModel === 'services' || activationModel === 'connectivity' || activationModel === 'investment');
    const satisfaction = satisfactionEvidence(metricText);
    const conflict = retentionConflict(reading, args.time_in_market === 'pre_launch' || readSignal(args.current_metrics, /\bpre[ -]?launch\b/i).state === 'affirmed');
    const readerIssues = [...reading.issues, ...(satisfaction.issue ? [satisfaction.issue] : [])];
    if (readerIssues.length && !conflict) {
        const disagreement = readerIssues.find(issue => /conflicting|different retention bases|given as both/i.test(issue));
        const verdict = disagreement ? 'These two facts disagree' : 'Too early to call';
        const issues = readerIssues.map(issue => '- ' + issue.replace(/^([A-Za-z]+):/, (_match, key) => `${metricNames[key] || key}:`)).join('\n');
        const heading = disagreement ? '# Product Market Fit Scorecard\n\n## ' : '# ';
        const dateNotice = assessment.correction ? assessment.correction + '\n\n' : '';
        return dateNotice + `${heading}${verdict}\n\n**Rule that fired:** ${disagreement ? 'Some of the supplied facts conflict. Confirm the value, unit and period.' : 'Confirm the unread figures before using them to make a decision.'}\n\n${exampleDefaults}\n\n**Risk line:** ${riskLine}\n\n### Cannot score these metrics\n\n**Unread inputs**\n\n${issues}`;
    }
    const survey = satisfaction.issue ? undefined : satisfaction.share;
    const borderlineSurvey = survey !== undefined && surveyIsBorderline(survey);
    const surveyComparison = survey !== undefined && survey >= r.surveyLine ? 'meets' : 'is below';
    // Score each dimension
    const months = reading.churnMonths;
    const churnLabel = months === 12 ? 'Annual Churn' : months === 3 ? 'Quarterly Churn' : months === 1 ? 'Monthly Churn' : 'Churn (period not supplied)';
    const churnRange = b.churn;
    const excellentChurn = Math.min(churnRange.low, 1.5);
    // Read the bands in order. The first matching bound wins, just as in scoreMetric.
    const bands = ({ low, medium, high }, unit = '%') => `9 from ${high}${unit}, 7 from ${medium}${unit}, 5 from ${low}${unit}, 3 below ${low}${unit}`;
    const monthlyBands = `Monthly example: 9 up to ${excellentChurn}%, 7 up to ${churnRange.medium}%, 5 up to ${churnRange.high}%, 3 above ${churnRange.high}%`;
    const netBands = `9 from ${r.minNrr}%, 5 from ${b.retention.low}% to below ${r.minNrr}%, 3 below ${b.retention.low}%`;
    const monthlyChurn = metrics.churn === undefined || !months ? undefined
        : months === 1 ? metrics.churn : (1 - (1 - metrics.churn / 100) ** (1 / months)) * 100;
    const monthlyShown = monthlyChurn === undefined ? '' : Number(monthlyChurn.toFixed(2)).toString();
    const annualChurn = metrics.churn !== undefined && months ? yearlyLoss(metrics.churn, months) : undefined;
    const churnScore = scoreMetric(monthlyChurn, churnRange, false);
    if (monthlyChurn !== undefined && monthlyChurn <= excellentChurn && excellentChurn !== churnRange.low)
        churnScore.analysis = scoreMetric(monthlyChurn, { ...churnRange, low: excellentChurn }, false).analysis;
    if (monthlyChurn !== undefined && monthlyChurn > excellentChurn && churnScore.label === 'EXCELLENT') {
        churnScore.label = 'GOOD';
        churnScore.score = 7;
        churnScore.analysis = `Monthly churn is above ${excellentChurn}%, so the score is capped at Good.`;
    }
    const yearlyWorking = annualChurn !== undefined && months === 1 && metrics.churn !== undefined
        ? ` A monthly churn of ${pct(metrics.churn)}% compounds to about ${annualChurn.toFixed(1)}% of customers lost in a year (1 − (1 − ${pct(metrics.churn)} / 100)^12).`
        : annualChurn !== undefined && months && months < 12 && metrics.churn !== undefined
            ? ` ${pct(metrics.churn)}% ${months === 1 ? 'monthly' : 'quarterly'} churn gives about ${pct(annualChurn)}% lost in a year, or ${pct(100 - annualChurn)}% retained. Working in percent: (1 minus (1 minus ${pct(metrics.churn)} / 100)^${12 / months}) × 100 = ${pct(annualChurn)}%.`
            : '';
    const churnPeriodNote = metrics.churn !== undefined && !months
        ? 'Period not supplied. This churn figure is listed but not scored; confirm whether it is monthly, quarterly or annual.'
        : metrics.churn !== undefined && months && months > 1 ? `Your ${months === 12 ? 'annual' : 'quarterly'} churn remains ${pct(metrics.churn)}%. Monthly equivalent: (1 − (1 − ${pct(metrics.churn)} / 100)^(1/${months})) × 100 = ${monthlyShown}%. This assumes a constant monthly loss rate. The monthly equivalent is compared with the existing monthly example range: healthy up to ${pct(churnRange.medium)}%, excellent up to ${pct(excellentChurn)}%.` : '';
    const earlyNPS = metrics.nps !== undefined && satisfaction.sample !== undefined && satisfaction.sample < r.minNpsResponses;
    const npsScore = earlyNPS ? { score: 0, label: "EARLY SIGNAL", analysis: `NPS ${metrics.nps} from ${satisfaction.sample} ${satisfaction.sampleBasis}. Below ${r.minNpsResponses} responses, treat this as an early signal, not a status. It is not scored and is excluded from the fit average. Confirm the response count, cohort and collection period.` } : scoreMetric(metrics.nps, b.nps, true);
    const ltvCacScore = scoreMetric(metrics.ltvCacRatio, b.ltvCac, true, metrics.ltvCacRatio?.toFixed(1), 'x');
    const generalRetention = metrics.retentionRate;
    const logoLabel = reading.evidence.some(line => /^(?:annual\s+|yearly\s+)?(?:logo|customer) retention/i.test(line)) ? 'Logo Retention' : 'Retention Rate';
    const scoreRetention = (label, value) => {
        if (label === 'Net Revenue Retention' && value !== undefined && value < r.minNrr) {
            return { score: Math.min(5, scoreMetric(value, b.retention, true).score), label: `BELOW ${r.minNrr}%`, analysis: `Net revenue retention of ${pct(value)}% is below ${r.minNrr}%. Existing customer revenue is shrinking.` };
        }
        const range = label === 'Net Revenue Retention' ? { ...b.retention, high: r.minNrr } : b.retention;
        return scoreMetric(value, range, true, undefined, '%');
    };
    const retentionRows = [
        { label: 'Gross Revenue Retention', value: grr },
        { label: 'Net Revenue Retention', value: nrr },
        { label: logoLabel, value: generalRetention },
    ].filter((row) => row.value !== undefined).map(row => ({ ...row, rating: scoreRetention(row.label, row.value) }));
    const retentionLabel = retentionRows[0]?.label || 'Retention Rate';
    const retentionScore = retentionRows[0]?.rating || scoreRetention(retentionLabel, undefined);
    const activationScore = scoreMetric(metrics.activationRate, b.activation, true, undefined, '%');
    const scoredDimensions = [churnScore, npsScore, ltvCacScore, ...retentionRows.map(row => row.rating), ...(activationApplies ? [activationScore] : [])]
        .filter(score => score.label !== 'MISSING' && score.label !== 'EARLY SIGNAL');
    const overallScore = scoredDimensions.length
        ? Math.round(scoredDimensions.reduce((sum, row) => sum + row.score, 0) / scoredDimensions.length * 10) / 10
        : 0;
    const call = pmfCall({
        dimensions: scoredDimensions.length + Number(reading.segments.length > 0 && grr === undefined),
        critical: scoredDimensions.some(row => row.label === 'CRITICAL'),
        customers: paidCustomerCount, conflict, segments: reading.segments, grr, nrr, churn: annualChurn, payback, survey,
    });
    const dimensionCount = (activationApplies ? 4 : 3) + Math.max(1, retentionRows.length);
    const basis = `Based on ${scoredDimensions.length} of ${dimensionCount} dimensions${activationApplies ? '' : ' (Activation is not applicable to this business model and is left out)'}.`;
    const segmentRows = reading.segments.map(({ name, grr: rate }) => {
        const score = scoreRetention('Gross Revenue Retention', rate);
        return `| ${name} | ${pct(rate)}% | ${score.score}/10 | ${score.label} |`;
    });
    // Build actionable recommendations (Run 20: each one is written from the figures and the feedback you gave, and from the business model)
    const recommendations = [];
    if (call.verdict === 'Do not scale yet') {
        if (payback !== undefined && payback > r.maxScalePayback) {
            recommendations.push('PAYBACK: Review acquisition cost and margin. Test a smaller campaign and check payback again before increasing spend.');
        }
        if (survey !== undefined && survey < r.surveyBorderlineLow) {
            recommendations.push('SURVEY: Ask customers what they would miss. Address the biggest gap and repeat the survey before scaling.');
        }
    }
    let suggestsCounts = false; // true when a recommendation suggests a count (needs the suggestion footer)
    const contract = ctx.model === 'services' || ctx.model === 'connectivity' || ctx.model === 'investment';
    const owns = (m) => (m === 'investment' ? 'an investment mandate' : m === 'connectivity' ? 'a connectivity contract' : 'a services contract');
    if (call.verdict === 'Fix retention first' || retentionRows.some(row => (row.label === 'Gross Revenue Retention' ? row.value < r.minGrr : ['CRITICAL', 'DEVELOPING', `BELOW ${r.minNrr}%`].includes(row.rating.label)))) {
        recommendations.push('RETENTION: Check the cohort and period, investigate lost customers or revenue, and assign an owner to the recovery plan. Confirm renewal evidence before scaling.');
    }
    // Host review 29 Oct 2026 (W6 eval): a missing churn or retention figure is a priority action, so the list never says "focus on scaling" without them.
    if (churnScore.label === 'MISSING') {
        recommendations.push(`CHURN: ${metrics.churn !== undefined ? 'period not supplied, so the figure is not scored. Confirm the measurement period.' : 'not given, so it is not scored.'} ${contract ? 'Count the contracts not renewed in the period, divided by the contracts up for renewal' : 'Read it from your billing records: customers lost in a month divided by customers at the start of that month'}.`);
    }
    else if (churnScore.label === 'CRITICAL' || churnScore.label === 'DEVELOPING') {
        recommendations.push(contract
            ? 'CHURN: Interview the buyers of recent non-renewals, check service-level misses before each renewal, and name the owner of every at-risk contract'
            : 'CHURN: Interview the customers who left in the period, group their reasons, and fix the biggest reason first before building anything predictive');
    }
    if (earlyNPS)
        recommendations.push(`NPS: collect at least ${r.minNpsResponses} responses from the defined customer cohort before assigning a satisfaction status. Keep the current result as an early signal.`);
    if (npsScore.label === 'MISSING') {
        recommendations.push(`NPS: not given, so it is not scored. ${contract ? 'Ask the sponsor and the day-to-day contact of each account the same two questions (how likely to recommend, and why) after each service review' : 'Survey the people who use the product with the same two questions (how likely to recommend, and why)'}.`);
    }
    else if (!earlyNPS && npsScore.score < 6) {
        recommendations.push('NPS: Read the detractors\' comments, group them, and fix the biggest reason first; then ask the same people again');
    }
    if (retentionScore.label === 'MISSING') {
        recommendations.push(`RETENTION: not given, so it is not scored. ${contract ? 'Give the share of contract value renewed over the last twelve months' : 'Give the share of customers (or of revenue) still with you after twelve months, and say which one it is'}.`);
    }
    const acvNote = metrics.acv !== undefined ? ` You gave an annual contract value of ${money('acv', metrics.acv)}: LTV is that value times your gross margin times the years a contract lasts, and CAC is your sales and marketing cost divided by the contracts won in the same period.` : '';
    if (ltvCacScore.label === 'MISSING') {
        recommendations.push(`LTV:CAC: not scored, because ${metrics.ltv === undefined && metrics.cac === undefined ? 'neither LTV nor CAC was given' : metrics.ltv === undefined ? 'LTV was not given' : 'CAC was not given'}.${acvNote || ' Work out both from your own sales and renewal records.'}`);
    }
    else if (ltvCacScore.score < 6) {
        recommendations.push(contract
            ? 'UNIT ECONOMICS: Either reduce the cost of winning a contract (shorter cycles, better qualification) or raise the value per contract (scope, renewals)'
            : 'UNIT ECONOMICS: Either reduce CAC (improve conversion) or increase LTV (upsell/retention)');
    }
    if (!activationApplies) {
        const own = (ctx.model && MODEL_MEASURES[ctx.model]) ?? ctx.v?.metrics.slice(0, 3) ?? [];
        recommendations.push(`ADOPTION: Activation is a software sign-up measure and does not apply to ${owns(activationModel)}. Track how much of the contracted service the customer uses and how fast it goes live.${own.length ? ` Usual measures for this kind of business include ${andList(own.slice(0, 4))}.` : ''}`);
    }
    else if (activationScore.label === 'MISSING') {
        recommendations.push('ACTIVATION: Define and track the first action that shows a customer got value (your activation event)');
    }
    else if (activationScore.score < 6) {
        recommendations.push('ACTIVATION: Improve time-to-value, simplify onboarding, remove friction');
    }
    // Run 19 (D80, problem 3): every feedback theme you give is quoted and answered; none is only scanned for keywords.
    const feedbackItems = splitItems(args.customer_feedback);
    const POSITIVE = /\b(love|loves|loved|like|likes|liked|great|essential|happy|praise|trust|reliable|fast)\b/i;
    // A customer result or an award (a figure with a saving, a rise, a volume, or a recognition) is a proof claim, not a theme to answer.
    const RESULT = /(?:\d[\d,.]*\s*(?:%|x\b|billion|million|[kmb]\b)|\$\s*\d|\b(?:cuts?|cut|saved?|savings?|reduc\w+|increas\w+|faster|fewer|deployed|powered|named|recogni[sz]ed|award\w*|leader|contender|innovator|thanks?)\b)/i;
    // What kind of proof an item is, so the next step fits it (a story is turned into a case study, a listing is cited, a count is checked).
    const kindOfProof = (item) => {
        if (/\b(success stor\w*|case stud\w*|customer stor\w*|story title|averted|secured)\b/i.test(item))
            return 'story';
        if (/\b(featured|listed|ranked|radar|quadrant|wave|award\w*|named|recogni\w+|leader|contender|innovator|analyst|consecutive)\b/i.test(item))
            return 'recognition';
        if (/\b(?:use|used by|trusted by|serves?|deployed (?:at|by))\b/i.test(item) && /\d/.test(item))
            return 'usage';
        if (/\d/.test(item) && /\b(grew|grow\w*|growth|doubled|tripled)\b/i.test(item))
            return 'claim';
        if (RESULT.test(item))
            return 'result';
        if (/\d/.test(item) && /\b(grew|grow\w*|growth|doubled|tripled|customers?|users?|revenue|market)\b/i.test(item))
            return 'claim';
        return null;
    };
    const feedbackRows = feedbackItems.map((item) => {
        const fr = frictionReading(item);
        const pos = readSignal(item, POSITIVE).state === 'affirmed';
        const neg = fr.state === 'affirmed';
        const pk = neg ? null : kindOfProof(item);
        const proof = pk === 'result';
        const quote = !pk && !neg && /\bquote\b|\bsays?\b|\bthanks?\b|\btold us\b/i.test(item);
        const signal = pk === 'story' ? 'Customer story' : pk === 'recognition' ? 'Recognition' : pk === 'claim' ? 'Company claim' : pk === 'usage' ? 'Usage claim' : proof ? 'Result' : quote ? 'Customer quote' : pos && neg ? 'Mixed' : neg ? 'Friction' : pos ? 'Positive' : 'Note';
        const proofLine = ctx.v ? ` A proof point that lands here: ${lcFirst(ctx.v.proofShape)}` : '';
        const next = pk === 'story'
            ? 'Turn it into a case study: ask the customer to approve it, and add the before and after figure and the date.'
            : pk === 'recognition'
                ? 'Use it as third-party validation: cite the source and the year, link the original, and place it beside the claim it supports. It does not show product-market fit by itself.'
                : pk === 'claim'
                    ? 'Cite it as a company claim: give the source and the date, and do not present it as a measured result of this scorecard.'
                    : pk === 'usage'
                        ? 'Check the count, its date and its source, and say what "use" means (accounts, active teams or trials) before you quote it.'
                        : quote
                            ? 'Use it as a reference quote: confirm the person agrees to be quoted, and keep their role and the date with it.'
                            : proof
                                ? `Use it as proof: keep the wording, name the source and date, and check that it is yours to quote.${proofLine}`
                                : fr.state === 'negated'
                                    ? 'No current friction is stated in this feedback. Keep the wording and confirm whether any separate difficulty remains.'
                                    : fr.state === 'unclear'
                                        ? 'The feedback does not establish a current difficulty. Ask which part is difficult now before proposing a remedy.'
                                        : signal === 'Positive'
                                            ? `Turn it into proof: ask for a number or a reference.${proofLine}`
                                            : answerFor(item, ctx.v);
        return `| ${q(item)} | ${signal} | ${next} |`;
    });
    const feedbackAnalysis = feedbackRows.length
        ? `| Feedback (as you wrote it) | Signal | Next step |\n|---|---|---|\n${feedbackRows.join('\n')}`
        : '';
    const frictionItems = feedbackItems.filter((it) => frictionReading(it).state === 'affirmed' && readSignal(it, POSITIVE).state !== 'affirmed');
    const proofItems = feedbackItems.filter((it) => frictionReading(it).state !== 'affirmed' && kindOfProof(it) !== null);
    if (frictionItems.length)
        recommendations.push(`FEEDBACK: fix the friction you named first: ${q(capEcho(frictionItems[0], 140).short)}`);
    if (proofItems.length)
        recommendations.push(`PROOF: you gave ${proofItems.length === 1 ? 'one customer result' : proofItems.length + ' customer results or recognitions'}. Check each is yours to quote and put the strongest in your sales story${ctx.v ? `; the form of proof that lands in ${ctx.v.name} is ${lcFirst(ctx.v.proofShape)}` : ''}`);
    const unscored = [...new Set([...reading.unread, ...unscoredFigures(metricText).filter(item => !/very\s+disappointed|payback|paid(?:[ -]channel| search)|\b(?:n|customers?)\s*=|\b(?:customers?|accounts?)\b|\bgrr\b/i.test(item)
                && !(reading.values.churn !== undefined && /^\d[\d.]*%\s+a month/i.test(item))
                && !/\bassessment date\b/i.test(item) && readCustomerCountFrom(item) === undefined
                && !reading.segments.some(segment => item.toLowerCase().includes(segment.name.toLowerCase())))])];
    const productHead = capEcho(args.product, 120);
    const suppressOverall = call.verdict === 'Too early to call' || call.verdict === 'These two facts disagree';
    const shownScore = (row) => row.label === 'MISSING' ? 'Not scored' : row.score + '/10';
    const shownStatus = (row, given) => row.label === 'MISSING' ? (given ? 'Not scored: period needed' : 'Not given') : row.label;
    const dataGaps = [
        metrics.churn === undefined
            ? missingInput('churn rate', 'observed churn and whether it is monthly, quarterly or annual')
            : !months ? missingInput('churn measurement period', 'whether the observed churn is monthly, quarterly or annual') : '',
        metrics.nps === undefined ? missingInput('NPS', 'the observed net promoter score and survey sample') : '',
        ltvCacScore.label === 'MISSING' ? missingInput('lifetime value to acquisition cost ratio', 'both observed costs in the same currency, or their measured ratio') : '',
        !retentionRows.length ? missingInput('retention rate', 'the observed retention rate, its period and whether it counts customers or revenue') : '',
        activationApplies && metrics.activationRate === undefined ? missingInput('activation rate', 'the observed share of eligible users who reached the first action that shows value') : '',
    ].filter(Boolean);
    // Keep the established data checklist for complete scoring evidence with a directly supplied ratio.
    const ratioDetails = [
        metrics.ltv === undefined ? '- [ ] Customer LTV calculation' : '',
        metrics.cac === undefined ? '- [ ] Customer Acquisition Cost' : '',
    ].filter(Boolean);
    // Every benchmark below is an example figure: the column header carries the block label.
    const dimensionHeader = `| Metric | Your Value | Score | Benchmark (${EXAMPLE_FIGURES.replace(/\.$/, '')}) | Status |`;
    return `# Product Market Fit Scorecard

## ${call.verdict}

**Rule that fired:** ${call.rule}

${exampleDefaults}

**Risk line:** ${riskLine}

${benchmarkNotice}## ${productHead.short}

${productHead.capped ? `**Product (as you wrote it):** ${args.product.trim()}\n\n` : ''}**Market Segment:** ${cap(readableChoice(marketType))}
${args.time_in_market ? `**Time in Market:** ${describeChoice(args.time_in_market, args.time_in_market)}` : missingInput('time_in_market', 'how long your product has been in market')}
${assessment.date ? `**Analysis Date:** ${assessment.date.toISOString().slice(0, 10)}` : assessment.correction || missingInput('analysis date', 'the date the metrics were measured')}
${reading.customerCount === undefined ? '' : 'Customer count read: ' + reading.customerCount.toLocaleString('en-US') + '. It is not scored.'}

${ctx.line}

---

## Overall PMF Assessment

| Benchmark comparison | Score |
|----------------------|-------|
| Supplied figures | ${suppressOverall || !scoredDimensions.length ? 'Withheld' : `**${overallScore}/10**`} |

${basis}
${!scoredDimensions.length ? missingInput('current_metrics', 'at least one observed metric with its period') : ''}
${suppressOverall ? 'The overall score is withheld until the evidence supports a decision. Individual scores compare measured dimensions with examples and cannot establish fit on their own.' : ''}
The score is the average of the dimensions scored below (missing data is left out), each judged against an example benchmark.
It is a rule score from the figures you supplied, not proof of product market fit.
${!suppressOverall && scoredDimensions.length && (call.verdict === 'Fix retention first' || overallScore < 4) ? 'Scale supported by the supplied figures: No.\n' : ''}
**Figures read for the scores:** ${scoringEvidence.length ? scoringEvidence.join('; ') + '.' : 'No confirmed values were read for the scoring dimensions.'}

---

## Dimension Scores

Each score and status compares your value with an example benchmark. ${rangeNote}

### 1. Customer Retention (Churn)
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| ${churnLabel} | ${metrics.churn !== undefined ? pct(metrics.churn) + '%' + (months && months > 1 ? ` (${monthlyShown}% monthly equivalent)` : annualChurn !== undefined ? ` (about ${pct(annualChurn)}% a year)` : '') : 'NOT PROVIDED'} | ${shownScore(churnScore)} | ${months ? monthlyBands : 'Period needed before comparison'} | ${shownStatus(churnScore, metrics.churn !== undefined)} |

**Analysis:** ${churnPeriodNote || churnScore.analysis}${yearlyWorking}

---

### 2. Customer Satisfaction (NPS)
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| NPS Score | ${metrics.nps !== undefined ? metrics.nps : 'NOT PROVIDED'} | ${earlyNPS ? 'Not scored' : shownScore(npsScore)} | ${bands(b.nps, '')}. A known sample below ${r.minNpsResponses} responses is not scored | ${shownStatus(npsScore, metrics.nps !== undefined)} |

**Analysis:** ${npsScore.analysis}
${survey !== undefined ? `
### Very disappointed survey

${pct(survey)}% very disappointed ${surveyComparison} the ${r.surveyLine}% comparison line.${borderlineSurvey ? ` The result stays in the borderline band (${r.surveyBorderlineLow}% to ${r.surveyBorderlineHigh}%).` : ''} Confirm the sample and survey wording. The survey alone does not establish fit.
` : ""}
---

### 3. Unit Economics (LTV:CAC)
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| LTV | ${metrics.ltv !== undefined ? money('ltv', metrics.ltv) : 'NOT PROVIDED'} | not scored | not scored | not scored |
| CAC | ${metrics.cac !== undefined ? money('cac', metrics.cac) : 'NOT PROVIDED'} | not scored | not scored | not scored |
| LTV:CAC Ratio | ${metrics.ltvCacRatio !== undefined ? metrics.ltvCacRatio.toFixed(1) + 'x' : 'NOT PROVIDED'} | ${shownScore(ltvCacScore)} | ${bands(b.ltvCac, 'x')} | ${shownStatus(ltvCacScore, metrics.ltvCacRatio !== undefined)} |

**Analysis:** ${ltvCacScore.analysis}

---

### 4. ${retentionLabel}
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
${retentionRows.length ? retentionRows.map(row => `| ${row.label} | ${pct(row.value)}% | ${row.rating.score}/10 | ${row.label === 'Net Revenue Retention' ? netBands : bands(b.retention)} | ${row.rating.label} |`).join('\n')
        : '| Retention Rate | NOT PROVIDED | Not scored | Confirm the period and basis | Not given |'}

**Analysis:** ${retentionRows.map(row => row.rating.analysis).join(' ') || retentionScore.analysis}

${generalRetention !== undefined && months && !reading.retentionMonths ? 'Confirm the retention period before comparing this figure with churn. ' : ''}Confirm a matching cohort, measurement period and retention basis before treating the comparison as decision evidence.

${segmentRows.length ? `### Retention by segment

| Segment | Gross revenue retention | Score | Status |
|---------|-------------------------|-------|--------|
${segmentRows.join('\n')}
` : ''}

---

### 5. Activation
${activationApplies ? `${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| Activation Rate | ${metrics.activationRate !== undefined ? pct(metrics.activationRate) + '%' : 'NOT PROVIDED'} | ${shownScore(activationScore)} | ${bands(b.activation)} | ${shownStatus(activationScore, metrics.activationRate !== undefined)} |

**Analysis:** ${activationScore.analysis}` : `**Not applicable to this business model.** Activation measures how soon a new software customer reaches first value. It is not scored here and is left out of the average.${metrics.activationRate !== undefined ? ` You gave an activation figure of ${pct(metrics.activationRate)}%: it is shown but not scored.` : ''}`}

---

## Additional Metrics Detected

${(() => { const rows = `${metrics.mrr !== undefined ? `| MRR | ${money('mrr', metrics.mrr)} | Monthly Recurring Revenue |\n` : ''}${metrics.arr !== undefined ? `| ARR | ${money('arr', metrics.arr)} | Annual Recurring Revenue |\n` : ''}${metrics.acv !== undefined ? `| ACV | ${money('acv', metrics.acv)} | Annual contract value (your figure; not scored, shown for reference) |\n` : ''}${metrics.dau !== undefined ? `| DAU | ${metrics.dau.toLocaleString('en-US')} | Daily Active Users |\n` : ''}${metrics.mau !== undefined ? `| MAU | ${metrics.mau.toLocaleString('en-US')} | Monthly Active Users |\n` : ''}${metrics.dauMauRatio !== undefined ? `| DAU/MAU | ${pct(metrics.dauMauRatio * 100)}% | Stickiness ratio |\n` : ''}${metrics.trialConversion !== undefined ? `| Trial Conversion | ${pct(metrics.trialConversion)}% | Trial to paid rate |\n` : ''}${metrics.revenueGrowth !== undefined ? `| Revenue Growth | ${pct(metrics.revenueGrowth)}% | MoM or YoY growth |\n` : ''}`; return rows.trim() ? `| Metric | Value | Notes |\n|--------|-------|-------|\n${rows}` : 'None found in your text (MRR, ARR, ACV, DAU, MAU, trial conversion or revenue growth).\n'; })()}

${unscored.length ? `Unread figures (not scored): ${unscored.map((x) => q(x)).join('. ')}. Check each figure, its unit and its period.\n` : ''}
${feedbackAnalysis ? `---\n\n## Customer Feedback You Gave\n\n${feedbackAnalysis}\n` : ''}
---

## Priority Actions

${recommendations.length > 0 ? recommendations.map((r, i) => `${i + 1}. ${r}`).join('\n\n') : 'No priority action was triggered by the supplied figures. Check each dimension, its period and customer evidence before deciding whether to scale.'}

---

${ctx.v ? `## Sector Reading\n\n${sectorNotes(ctx.v, 'metrics')}\n\n---\n\n` : ''}## Data Gaps to Fill

${dataGaps.length ? dataGaps.join('\n\n') : ratioDetails.join('\n') || 'All scored metrics were provided. Their source and periods still need confirmation.'}

---

*Scorecard generated using the CRAFT GTM framework*
*${rangeNote} Time in market${args.time_in_market ? ` (${readableChoice(args.time_in_market)})` : ''} does not change the benchmarks or scores.*${suggestsCounts ? `\n\n${SUGGESTION_FOOTER}` : ''}`;
}
//# sourceMappingURL=pmf-scorecard.js.map