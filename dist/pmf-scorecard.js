import { missingInput } from './missing-input.js';
import { satisfactionEvidence } from './satisfaction-evidence.js';
import { suppliedAssessmentDate } from './supplied-date.js';
import { explainSector } from './verticals.js';
import { pmfBenchmarkNotice, frictionReading, readSignal } from './text-signals.js';
import { readPMFMetrics } from './pmf-metrics.js';
import { readCustomerCount, readCustomerCountFrom } from './customer-count.js';
import { parseMetrics, pct, scoreMetric, describeChoice, readableChoice, cap, unscoredFigures, EXAMPLE_FIGURES, SUGGESTION_FOOTER } from './utils.js';
import { readContext, sectorNotes, answerFor, splitItems, q, andList, capEcho, lcFirst } from './context.js';
import { MODEL_MEASURES } from './sector-playbooks.js';
export function generatePMFScorecard(args) {
    const benchmarkNotice = pmfBenchmarkNotice(args, text => { const r = explainSector({ seller: [text] }); return { id: r.vertical?.id, name: r.vertical?.name, source: r.source }; });
    const metrics = parseMetrics(args.current_metrics);
    const reading = readPMFMetrics(args.current_metrics);
    const scoringEvidence = reading.evidence.filter(line => !/^(?:mrr|monthly recurring revenue|arr|annual recurring revenue|acv|annual contract value|average contract value):/i.test(line));
    const metricNames = { churn: 'Churn', nps: 'NPS', ltv: 'Lifetime value', cac: 'Customer acquisition cost', mrr: 'Monthly recurring revenue', arr: 'Annual recurring revenue', acv: 'Annual contract value', grossRetention: 'Gross revenue retention', retentionRate: 'Retention', activationRate: 'Activation', ltvCacRatio: 'Lifetime value to acquisition cost ratio' };
    if (reading.issues.length)
        return benchmarkNotice + '# Cannot score these metrics\n\n' + reading.issues.map(x => '- ' + x.replace(/^([A-Za-z]+):/, (_match, key) => `${metricNames[key] || key}:`)).join('\n') + '\n\nConfirm the observed figures and their periods before a fit decision.';
    for (const key of ['churn', 'nps', 'ltv', 'cac', 'mrr', 'arr', 'acv', 'retentionRate', 'activationRate', 'ltvCacRatio'])
        delete metrics[key];
    Object.assign(metrics, reading.values);
    metrics.retentionIsNet = reading.retentionIsNet;
    // Stop-the-harm S4 (22 Nov 2026): gross retention is read on its own and scored; it is never shown as "NOT PROVIDED".
    const grossRetention = reading.values.grossRetention;
    delete metrics.grossRetention;
    if (metrics.ltv !== undefined && metrics.cac !== undefined && metrics.cac > 0)
        metrics.ltvCacRatio = metrics.ltv / metrics.cac;
    const money = (key, value) => {
        const amount = value.toLocaleString('en-US'), currency = reading.currencies[key];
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
    const activationApplies = !(ctx.model === 'services' || ctx.model === 'connectivity' || ctx.model === 'investment');
    const satisfaction = satisfactionEvidence(args.current_metrics);
    if (satisfaction.issue)
        return benchmarkNotice + "# Cannot score these metrics\n\n" + satisfaction.issue;
    // Stop-the-harm S3 (22 Nov 2026): a band, not a cliff. 35% to 45% reads "borderline", so the verdict word cannot flip
    // between 39% and 41%. The survey is one input; it cannot block or grant the verdict on its own.
    const surveyBand = satisfaction.share === undefined ? null : satisfaction.share > 45 ? 'meets' : satisfaction.share >= 35 ? 'borderline' : 'below';
    const disappointmentScore = satisfaction.share === undefined ? null : { score: surveyBand === 'meets' ? 7 : surveyBand === 'borderline' ? 5 : 3, label: surveyBand === 'meets' ? "MEETS 40% LINE" : surveyBand === 'borderline' ? "BORDERLINE" : "CRITICAL", analysis: `${satisfaction.share}% very disappointed ${surveyBand === 'meets' ? "is above" : surveyBand === 'borderline' ? "is in the borderline band (35% to 45%) around" : "is below"} the 40% comparison line. This survey signal alone does not prove or rule out fit.` };
    const dimensionCount = (activationApplies ? 5 : 4) + (disappointmentScore ? 1 : 0);
    // Score each dimension
    const months = reading.churnMonths;
    const churnLabel = months === 12 ? 'Annual Churn' : months === 3 ? 'Quarterly Churn' : months === 1 ? 'Monthly Churn' : 'Churn (period not supplied)';
    const churnRange = b.churn;
    const monthlyChurn = metrics.churn === undefined || !months ? undefined
        : months === 1 ? metrics.churn : (1 - (1 - metrics.churn / 100) ** (1 / months)) * 100;
    const monthlyShown = monthlyChurn === undefined ? '' : Number(monthlyChurn.toFixed(2)).toString();
    let churnScore = scoreMetric(monthlyChurn, churnRange, false);
    // Stop-the-harm S4 (22 Nov 2026): churn above 1.5% a month (about 16.6% of customers a year) is never labelled excellent,
    // whatever the example range for the market says.
    if (churnScore.label === 'EXCELLENT' && monthlyChurn !== undefined && monthlyChurn > 1.5) {
        churnScore = { score: 7, label: 'GOOD', analysis: `${Number(monthlyChurn.toFixed(2))}% a month is within this market's example range, but it compounds to about ${((1 - (1 - monthlyChurn / 100) ** 12) * 100).toFixed(1)}% of customers lost in a year, so it is not rated excellent.` };
    }
    const churnPeriodNote = metrics.churn !== undefined && !months
        ? 'Period not supplied. This churn figure is listed but not scored; confirm whether it is monthly, quarterly or annual.'
        : metrics.churn !== undefined && months && months > 1 ? `Your ${months === 12 ? 'annual' : 'quarterly'} churn remains ${pct(metrics.churn)}%. Monthly equivalent: (1 − (1 − ${pct(metrics.churn)} / 100)^(1/${months})) × 100 = ${monthlyShown}%. This assumes a constant monthly loss rate. The monthly equivalent is compared with the existing monthly example range: healthy up to ${pct(churnRange.medium)}%, excellent up to ${pct(churnRange.low)}%.` : '';
    const earlyNPS = metrics.nps !== undefined && satisfaction.sample !== undefined && satisfaction.sample < 30;
    const npsScore = earlyNPS ? { score: 0, label: "EARLY SIGNAL", analysis: `NPS ${metrics.nps} from ${satisfaction.sample} ${satisfaction.sampleBasis}. Below 30 responses, treat this as an early signal, not a status. It is not scored and is excluded from the fit average. Confirm the response count, cohort and collection period.` } : scoreMetric(metrics.nps, b.nps, true);
    const ltvCacScore = scoreMetric(metrics.ltvCacRatio, b.ltvCac, true, metrics.ltvCacRatio?.toFixed(1), 'x');
    // Stop-the-harm S4 (22 Nov 2026): when gross retention is given beside net revenue retention, gross is scored (it shows the
    // loss without expansion) and net is shown beside it. Net revenue retention under 100% is never rated good or excellent.
    const netRetention = metrics.retentionIsNet ? metrics.retentionRate : undefined;
    const useGross = grossRetention !== undefined && (metrics.retentionRate === undefined || metrics.retentionIsNet);
    const retentionValue = useGross ? grossRetention : metrics.retentionRate;
    const retentionLabel = useGross ? 'Gross Revenue Retention' : reading.retentionBasis === 'logo' ? 'Logo Retention' : reading.retentionBasis === 'gross_revenue' ? 'Gross Revenue Retention' : metrics.retentionIsNet ? 'Net Revenue Retention' : 'Retention Rate';
    let retentionScore = scoreMetric(retentionValue, b.retention, true, undefined, '%');
    if (!useGross && netRetention !== undefined && netRetention < 100 && retentionScore.score > 5) {
        retentionScore = { score: 5, label: 'BELOW 100%', analysis: `Net revenue retention of ${pct(netRetention)}% is under 100%: revenue from existing customers is shrinking, so it is not rated good or excellent.` };
    }
    const netRetentionNote = useGross && netRetention !== undefined
        ? `\nNet revenue retention you gave: ${pct(netRetention)}%. It is shown, not scored: gross retention is scored because it shows the loss before expansion.${netRetention < 100 ? ' Net revenue retention under 100% means revenue from existing customers is shrinking.' : ''}\n`
        : '';
    const yearlyChurn = monthlyChurn === undefined ? undefined : (1 - (1 - monthlyChurn / 100) ** 12) * 100;
    const yearlyChurnNote = months === 1 && yearlyChurn !== undefined && metrics.churn !== undefined
        ? ` A monthly churn of ${pct(metrics.churn)}% compounds to about ${yearlyChurn.toFixed(1)}% of customers lost in a year (1 − (1 − ${pct(metrics.churn)} / 100)^12).`
        : '';
    const activationScore = scoreMetric(metrics.activationRate, b.activation, true, undefined, '%');
    // Calculate overall PMF score
    const scoredDimensions = [churnScore, npsScore, ltvCacScore, retentionScore, ...(activationApplies ? [activationScore] : []), ...(disappointmentScore ? [disappointmentScore] : [])]
        .filter(s => s.label !== 'MISSING' && s.label !== 'EARLY SIGNAL');
    const overallScore = scoredDimensions.length > 0
        ? Math.round(scoredDimensions.reduce((sum, s) => sum + s.score, 0) / scoredDimensions.length * 10) / 10
        : null;
    // Determine PMF stage
    let pmfStage = 'Pre-PMF';
    let pmfAnalysis = '';
    // Host review 29 Oct 2026: a high score says the supplied figures meet the example benchmarks, never that fit is proven,
    // and it does not advise scaling while a dimension is missing.
    if (overallScore !== null && overallScore >= 8) {
        pmfStage = 'Strong PMF';
        pmfAnalysis = scoredDimensions.length < dimensionCount
            ? 'The figures you gave score strongly against the example benchmarks. Fill the missing data below before treating this as a reason to scale.'
            : 'The figures you gave score strongly against the example benchmarks. Check them against your own history and customer evidence before you scale.';
    }
    else if (overallScore !== null && overallScore >= 6) {
        pmfStage = 'Emerging PMF';
        pmfAnalysis = 'Good foundation but gaps to address before aggressive scaling.';
    }
    else if (overallScore !== null && overallScore >= 4) {
        pmfStage = 'Searching for PMF';
        pmfAnalysis = 'Significant gaps remain. Focus on product-market alignment.';
    }
    else {
        pmfAnalysis = 'Early stage: more data is needed, or a pivot if the numbers you have are weak.';
    }
    // Stop-the-harm S3 (22 Nov 2026): the survey cannot block the verdict on its own, so it is left out of the blocking rows.
    const criticalRows = [churnScore, npsScore, ltvCacScore, retentionScore, ...(activationApplies ? [activationScore] : [])].filter(s => s.label === 'CRITICAL');
    if (criticalRows.length) {
        pmfStage = 'Searching for PMF';
        pmfAnalysis = 'A CRITICAL dimension blocks a fit verdict. Resolve the priority actions before treating the average as evidence to scale.';
    }
    // Run 12 (R12-21): say how many dimensions the score rests on; with fewer than 3, the stage sentence becomes a caveat.
    // The stage name, the score and the thresholds above are unchanged.
    const basis = `Based on ${scoredDimensions.length} of ${dimensionCount} dimensions${activationApplies ? '' : ' (Activation is not applicable to this business model and is left out)'}.`;
    if (scoredDimensions.length === 0) {
        pmfAnalysis = 'Not scored yet: none of your metrics matched. Add the missing ones listed below.';
    }
    else if (scoredDimensions.length < 3) {
        pmfAnalysis = 'Too few metrics to judge fit yet: add the missing ones listed below.';
    }
    // Stop-the-harm S3 and S4 (22 Nov 2026): the verdict word. Facts that cannot both be true get no verdict; fewer than
    // three scored dimensions, or fewer than 30 customers, give "Too early to call" in the headline, never "Yes".
    const disagreements = [];
    // Customer churn and revenue retention have different denominators.
    const retentionForPair = metrics.retentionIsNet ? undefined : metrics.retentionRate;
    if (monthlyChurn !== undefined && retentionForPair !== undefined && metrics.churn !== undefined) {
        const keptInAYear = (1 - monthlyChurn / 100) ** 12 * 100;
        if (Math.abs(keptInAYear - retentionForPair) > 10) {
            disagreements.push(`${churnLabel.toLowerCase()} of ${pct(metrics.churn)}% means keeping about ${keptInAYear.toFixed(1)}% of customers over a year, but ${retentionLabel.toLowerCase()} is given as ${pct(retentionForPair)}%`);
        }
    }
    if ((args.time_in_market || '').toLowerCase() === 'pre_launch' && ((metrics.arr ?? 0) > 0 || (metrics.mrr ?? 0) > 0)) {
        disagreements.push(`the product is marked as pre-launch, but recurring revenue is given (${metrics.arr !== undefined ? 'ARR ' + money('arr', metrics.arr) : 'MRR ' + money('mrr', metrics.mrr)})`);
    }
    // PMF count fix (22 Nov 2026): the count is also read from a label before the number ("Customers: 12").
    const customerCount = readCustomerCount(args.current_metrics, args.product);
    let verdictWord = overallScore === null ? 'Not scored' : criticalRows.length ? 'No' : overallScore >= 7 ? 'Yes' : overallScore >= 5 ? 'Note' : 'No';
    if (disagreements.length) {
        pmfStage = 'These two facts disagree';
        verdictWord = 'No verdict';
        pmfAnalysis = `These two facts disagree: ${disagreements.join('; ')}. Confirm which figure is right before reading any fit score.`;
    }
    else if (!criticalRows.length && scoredDimensions.length < 3) {
        pmfStage = 'Too early to call';
        verdictWord = 'Too early to call';
    }
    else if (!criticalRows.length && customerCount !== undefined && customerCount < 30) {
        pmfStage = 'Too early to call';
        verdictWord = 'Too early to call';
        pmfAnalysis = `Too early to call: you gave ${customerCount} customers, and fewer than 30 is too few to show product-market fit. Treat the scores below as early signals.`;
    }
    // Build actionable recommendations (Run 20: each one is written from the figures and the feedback you gave, and from the business model)
    const recommendations = [];
    let suggestsCounts = false; // true when a recommendation suggests a count (needs the suggestion footer)
    const contract = ctx.model === 'services' || ctx.model === 'connectivity' || ctx.model === 'investment';
    const owns = (m) => (m === 'investment' ? 'an investment mandate' : m === 'connectivity' ? 'a connectivity contract' : 'a services contract');
    if (retentionScore.label === 'CRITICAL' || retentionScore.label === 'DEVELOPING' || retentionScore.label === 'BELOW 100%') {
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
        recommendations.push('NPS: collect at least 30 responses from the defined customer cohort before assigning a satisfaction status. Keep the current result as an early signal.');
    if (disappointmentScore)
        recommendations.push(disappointmentScore.analysis + ' Confirm the survey question, response count and cohort before acting.');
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
        const own = ctx.model && MODEL_MEASURES[ctx.model] ? MODEL_MEASURES[ctx.model] : ctx.v ? ctx.v.metrics.slice(0, 3) : [];
        recommendations.push(`ADOPTION: Activation is a software sign-up measure and does not apply to ${owns(ctx.model)}. Track how much of the contracted service the customer uses and how fast it goes live.${own.length ? ` Usual measures for this kind of business include ${andList(own.slice(0, 4))}.` : ''}`);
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
    // PMF count fix (22 Nov 2026): a customer count is read by the 30-customer rule, so it is named on its own line and not
    // listed as a figure no rule reads.
    const unscored = unscoredFigures(args.current_metrics).filter(item => (satisfaction.share === undefined || !/very\s+disappointed/i.test(item)) && readCustomerCountFrom(item) === undefined);
    const countLine = customerCount === undefined ? '' : `Customer count read: ${customerCount.toLocaleString('en-US')}. ${customerCount < 30 ? 'Fewer than 30 customers is too few to show product-market fit, so the verdict cannot be "Yes".' : 'It is 30 or more, so the 30-customer cut-off does not hold back the verdict.'} It is not scored.\n`;
    const productHead = capEcho(args.product, 120);
    const assessmentDate = suppliedAssessmentDate(args.current_metrics);
    const overallAssessment = overallScore === null
        ? missingInput('current_metrics', 'at least one observed metric, such as monthly churn, NPS, retention, activation or the ratio of lifetime value to acquisition cost')
        : `| Stage | Score | Status |
|-------|-------|--------|
| **${pmfStage}** | **${overallScore}/10** | ${verdictWord} |`;
    const dataGaps = [
        metrics.churn === undefined
            ? missingInput('churn rate', 'observed churn and whether it is monthly, quarterly or annual')
            : !months ? missingInput('churn measurement period', 'whether the observed churn is monthly, quarterly or annual') : '',
        metrics.nps === undefined ? missingInput('NPS', 'the observed net promoter score and survey sample') : '',
        ltvCacScore.label === 'MISSING' ? missingInput('lifetime value to acquisition cost ratio', 'both observed costs in the same currency, or their measured ratio') : '',
        retentionValue === undefined ? missingInput('retention rate', 'the observed retention rate, its period and whether it counts customers or revenue') : '',
        activationApplies && metrics.activationRate === undefined ? missingInput('activation rate', 'the observed share of eligible users who reached the first action that shows value') : '',
    ].filter(Boolean);
    // Keep the established data checklist for complete scoring evidence with a directly supplied ratio.
    const ratioDetails = [
        metrics.ltv === undefined ? '- [ ] Customer LTV calculation' : '',
        metrics.cac === undefined ? '- [ ] Customer Acquisition Cost' : '',
    ].filter(Boolean);
    // Every benchmark below is an example figure: the column header carries the block label.
    // Buyer fault fix (25 Nov 2026): a dimension with no figure behind it shows "Not scored", never 0/10, and its status is
    // written in words ("Not given", or "Not scored: period needed" when a churn figure has no period). The internal label,
    // the average and the verdict rules are unchanged; only what the buyer reads changes.
    const shownScore = (row) => row.label === 'MISSING' ? 'Not scored' : row.score + '/10';
    const shownStatus = (row, given) => row.label === 'MISSING' ? (given ? 'Not scored: period needed' : 'Not given') : row.label;
    const dimensionHeader = `| Metric | Your Value | Score | Benchmark (${EXAMPLE_FIGURES.replace(/\.$/, '')}) | Status |`;
    return benchmarkNotice + `# Product-Market Fit Scorecard
## ${productHead.short}

${productHead.capped ? `**Product (as you wrote it):** ${args.product.trim()}\n\n` : ''}**Market Segment:** ${cap(readableChoice(marketType))}
${args.time_in_market ? `**Time in Market:** ${describeChoice(args.time_in_market, args.time_in_market)}` : missingInput('time_in_market', 'how long your product has been in market')}
${assessmentDate ? `**Analysis Date:** ${assessmentDate.toISOString().slice(0, 10)}` : missingInput('analysis date', 'the date the metrics were measured')}

${ctx.line}

---

## Overall PMF Assessment

${overallAssessment}

${basis}
${pmfAnalysis}
${overallScore === null ? '' : `The score is the average of the dimensions scored below (missing data is left out), each judged against an example benchmark.
It is a rule score from the figures you supplied, not proof of product-market fit.`}

**Figures read for the scores:** ${scoringEvidence.length ? scoringEvidence.join('; ') + '.' : 'No confirmed values were read for the scoring dimensions.'}

---

## Dimension Scores

Each score and status compares your value with an example benchmark. ${rangeNote}

### 1. Customer Retention (Churn)
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| ${churnLabel} | ${metrics.churn !== undefined ? pct(metrics.churn) + '%' + (months && months > 1 ? ` (${monthlyShown}% monthly equivalent)` : months === 1 && yearlyChurn !== undefined ? ` (about ${yearlyChurn.toFixed(1)}% a year)` : '') : 'NOT PROVIDED'} | ${shownScore(churnScore)} | ${months ? `Monthly example: healthy up to ${pct(churnRange.medium)}%, excellent up to ${pct(churnRange.low)}%` : 'Period needed before comparison'} | ${shownStatus(churnScore, metrics.churn !== undefined)} |

**Analysis:** ${churnPeriodNote || churnScore.analysis}${yearlyChurnNote}

---

### 2. Customer Satisfaction (NPS)
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| NPS Score | ${metrics.nps !== undefined ? metrics.nps : 'NOT PROVIDED'} | ${earlyNPS ? 'Not scored' : shownScore(npsScore)} | ${earlyNPS ? 'At least 30 responses needed before a status' : `healthy from ${b.nps.medium}, excellent from ${b.nps.high}`} | ${shownStatus(npsScore, metrics.nps !== undefined)} |

**Analysis:** ${npsScore.analysis}
${disappointmentScore ? `
### Very disappointed survey

| Share | Comparison line | Score | Reading |
| :--- | :--- | :--- | :--- |
| ${satisfaction.share}% | 40% | ${disappointmentScore.score}/10 | ${disappointmentScore.label} |

${disappointmentScore.analysis}
The 40% line is a survey heuristic, not a fit verdict. Confirm the sample and survey wording.
` : ""}

---

### 3. Unit Economics (LTV:CAC)
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| LTV | ${metrics.ltv !== undefined ? money('ltv', metrics.ltv) : 'NOT PROVIDED'} | - | - | - |
| CAC | ${metrics.cac !== undefined ? money('cac', metrics.cac) : 'NOT PROVIDED'} | - | - | - |
| LTV:CAC Ratio | ${metrics.ltvCacRatio !== undefined ? metrics.ltvCacRatio.toFixed(1) + 'x' : 'NOT PROVIDED'} | ${shownScore(ltvCacScore)} | healthy from ${b.ltvCac.medium}x, excellent from ${b.ltvCac.high}x | ${shownStatus(ltvCacScore, metrics.ltvCacRatio !== undefined)} |

**Analysis:** ${ltvCacScore.analysis}

---

### 4. ${retentionLabel}
${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| ${retentionLabel} | ${retentionValue !== undefined ? pct(retentionValue) + '%' : 'NOT PROVIDED'} | ${shownScore(retentionScore)} | healthy from ${b.retention.medium}%, excellent from ${b.retention.high}% | ${shownStatus(retentionScore, retentionValue !== undefined)} |

**Analysis:** ${retentionScore.analysis}
${netRetentionNote}
This comparison uses the selected market's example retention ranges. Confirm a matching cohort, measurement period and ${useGross ? 'gross revenue' : reading.retentionBasis === 'logo' ? 'logo' : reading.retentionBasis === 'gross_revenue' ? 'gross revenue' : reading.retentionBasis === 'net_revenue' ? 'net revenue' : 'retention'} basis before treating the comparison as decision evidence.

---

### 5. Activation
${activationApplies ? `${dimensionHeader}
|--------|-----------|-------|-----------|--------|
| Activation Rate | ${metrics.activationRate !== undefined ? pct(metrics.activationRate) + '%' : 'NOT PROVIDED'} | ${shownScore(activationScore)} | healthy from ${b.activation.medium}%, excellent from ${b.activation.high}% | ${shownStatus(activationScore, metrics.activationRate !== undefined)} |

**Analysis:** ${activationScore.analysis}` : `**Not applicable to this business model.** Activation measures how soon a new software customer reaches first value. It is not scored here and is left out of the average.${metrics.activationRate !== undefined ? ` You gave an activation figure of ${pct(metrics.activationRate)}%: it is shown but not scored.` : ''}`}

---

## Additional Metrics Detected

${(() => { const rows = `${metrics.mrr !== undefined ? `| MRR | ${money('mrr', metrics.mrr)} | Monthly Recurring Revenue |\n` : ''}${metrics.arr !== undefined ? `| ARR | ${money('arr', metrics.arr)} | Annual Recurring Revenue |\n` : ''}${metrics.acv !== undefined ? `| ACV | ${money('acv', metrics.acv)} | Annual contract value (your figure; not scored, shown for reference) |\n` : ''}${metrics.dau !== undefined ? `| DAU | ${metrics.dau.toLocaleString('en-US')} | Daily Active Users |\n` : ''}${metrics.mau !== undefined ? `| MAU | ${metrics.mau.toLocaleString('en-US')} | Monthly Active Users |\n` : ''}${metrics.dauMauRatio !== undefined ? `| DAU/MAU | ${pct(metrics.dauMauRatio * 100)}% | Stickiness ratio |\n` : ''}${metrics.trialConversion !== undefined ? `| Trial Conversion | ${pct(metrics.trialConversion)}% | Trial to paid rate |\n` : ''}${metrics.revenueGrowth !== undefined ? `| Revenue Growth | ${pct(metrics.revenueGrowth)}% | MoM or YoY growth |\n` : ''}`; return rows.trim() ? `| Metric | Value | Notes |\n|--------|-------|-------|\n${rows}` : 'None found in your text (MRR, ARR, ACV, DAU, MAU, trial conversion or revenue growth).\n'; })()}

${countLine}${unscored.length ? `Not scored (no rule reads these figures): ${unscored.map((x) => q(x)).join('; ')}. This scorecard scores ${andList(['churn', 'NPS', 'LTV:CAC', 'retention', ...(activationApplies ? ['activation'] : []), ...(disappointmentScore ? ['very disappointed survey'] : [])])} only: compare these figures with your own targets.\n` : ''}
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