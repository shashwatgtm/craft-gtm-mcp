import { readSignal } from './text-signals.js';
import { escapePiece } from './escape-inputs.js';
import { describeChoice, hasListContent, readableChoice, SUGGESTION_FOOTER } from './utils.js';
import { BILLING_TERMS, readContext, receivablesOnly, splitItems, q, andList, shortName, capEcho } from './context.js';
import { BILLING_PLAYBOOK, PAYABLES_PLAYBOOK, playbookFor, MODEL_LANGUAGE, kindsNote } from './sector-playbooks.js';
// Run 20 (quality round 1): questions for the person you interview, by the kind of role. A role is read from its title; the questions
// are about that person's own work and measures (no figure, no claim about their company).
const ROLE_FOCUS = [
    { re: /\b(portfolio manager|chief investment|investment (?:officer|director|committee)|asset (?:allocator|manager)|quant|head of investments?|\bcio\b.*invest)\b/i, label: 'investment decision maker', questions: [
            'Walk me through how an investment idea or a signal gets from first look to a decision. Who has to agree, and what do they ask for?',
            'What would you need to see about a model or a data source before you trusted it: its history, its explanation, or both?',
            'How do you explain a decision to your committee, your board or your clients afterwards, and what is missing from that explanation today?',
            'What did the last tool or data source you adopted have to pass, and who reviewed it?'
        ] },
    { re: /\b(cfo|finance|controller|treasur\w*|accounts? (?:payable|receivable)|accounting|audit)\b/i, label: 'finance leader', questions: [
            'Walk me through the last month-end close: which steps took longest, and which were done by hand?',
            'Where do policy breaches or errors in spend, claims or invoices show up first, and who finds them?',
            'What did your last audit ask for, how long did it take to produce, and which records show that?',
            'Which systems must anything new post into, and who owns that integration?'
        ] },
    { re: /\b(ciso|security|soc\b|risk and compliance|compliance)\b/i, label: 'security role', questions: [
            'Walk me through last week: how many alerts or findings reached the team, and which ones were worked on?',
            'Which findings keep coming back, and what stops the team from closing them?',
            'What did the last audit or incident show that your tools did not?',
            'How would you know a new tool had paid off after three months: fewer alerts, faster fixes, or better audit evidence?'
        ] },
    { re: /\b(cio|cto\b|chief (?:information|technology)|head of (?:it|technology|infrastructure)|it (?:head|director|manager|operations)|infrastructure|network (?:head|manager|lead|engineer)|vp it)\b/i, label: 'IT and infrastructure leader', questions: [
            'Which parts of your estate cause the most calls to your team: sites, links, applications or vendors?',
            'How many providers or vendors do you manage for this today, and who is called first when something fails?',
            'Which contracts end in the next year, and what would make you move one early?',
            'What does a change or a migration need from your team, and when are the windows you can use?'
        ] },
    { re: /\b(coo|operations|last-?mile|supply chain|logistics|fleet|dispatch|transport|warehouse|hub)\b/i, label: 'operations leader', questions: [
            'Walk me through a normal day and a day when volumes or plans changed. What, if anything, became harder or stopped working?',
            'Which numbers do you look at every morning, and who produces them?',
            'Where, if anywhere, is work repeated or done by hand? What caused that in the last example?',
            'What would your team need to change or learn to use a new tool, if anything? What would make the change worthwhile or unacceptable?'
        ] },
    { re: /\b(sales|revenue|cro|commercial|distribution|trade marketing|go-to-market)\b/i, label: 'sales and revenue leader', questions: [
            'Walk me through how an order or an opportunity moves from the field or the first call to the system, and where it gets stuck.',
            'Which numbers do you review weekly, when do they arrive, and how do you check them?',
            'What happened after the last tool was introduced? Did people keep using it, change how they used it, or stop, and why?',
            'Who else must agree before you change how the team sells?'
        ] },
    { re: /\b(engineer\w*|developer|platform|devops|qa\b|architect|product (?:manager|head|lead)|head of product|vp product)\b/i, label: 'engineering or product leader', questions: [
            'Walk me through how a change goes from an idea to production, and where it waits.',
            'Which tools does the team maintain itself, and how much time does that take?',
            'What would a trial need to prove on one real project before you took it further?',
            'Who else has a say: security, procurement, or other teams that depend on the same tools?'
        ] },
    { re: /\b(procurement|vendor|sourcing|purchasing)\b/i, label: 'procurement and vendor management', questions: [
            'Walk me through how a new supplier is assessed here, from request to contract.',
            'How are offers compared: rate card, total cost of the outcome, or something else?',
            'What would make you stop a supplier selection late in the process?',
            'Which references or evidence do you ask suppliers for?'
        ] },
    { re: /\b(customer (?:experience|service|support)|cx\b|contact cent\w*|service desk|support (?:head|manager|lead))\b/i, label: 'customer experience leader', questions: [
            'Walk me through how a customer request is handled from the first contact to the close, and where it waits.',
            'Which measures do you review each week, and which of them do your people feel they can change?',
            'What would a person have to approve before an automated step answers a customer?',
            'What happened the last time something changed in how requests are handled?'
        ] },
];
// For a billing platform the product or growth leader is asked about packaging and price changes, not about engineering trials.
const BILLING_PRODUCT_FOCUS = { label: 'product or pricing leader', questions: [
        'Walk me through the last pricing or packaging change: how long did it take from the decision to the first correct invoice?',
        'Which plans does sales sell that billing cannot yet invoice, and what is the workaround?',
        'Who has to approve a new plan or price, and which systems must change when it is approved?',
        'How do you see usage by customer when you decide on packaging, and how late is that view?'
    ] };
function roleFocus(persona, billing = false) {
    if (billing && /\b(product|growth|pricing|monetization)\b/i.test(persona))
        return BILLING_PRODUCT_FOCUS;
    for (const r of ROLE_FOCUS)
        if (r.re.test(persona))
            return { label: r.label, questions: r.questions };
    return null;
}
export function generateCustomerInterviewKit(args) {
    const interviewType = args.interview_type;
    const complexity = args.product_complexity || 'moderate';
    // Run 19 (D80, problem 2): a hypothesis is a sentence. It is split by line or semicolon, never at a comma inside it.
    // A piece that is not a claim (a short list of audiences, "the about page says ...") belongs to the claim before it; it is not a hypothesis of its own.
    const hypotheses = [];
    let objectionRun = false;
    for (const piece of splitItems(args.key_hypotheses, { splitCommas: false })) {
        if (!hasListContent(piece))
            continue;
        const isObjectionLine = /^objections?\s+to\s+test\s*:/i.test(piece);
        if (isObjectionLine)
            objectionRun = true;
        // Respect explicit separators even for short claims. Only attach a source
        // note or an audience list that continues the preceding statement.
        const sourceNote = /^(?:the\s+)?(?:about\s+|home\s+)?page\s+(?:says|states|calls|notes)/i.test(piece);
        const audienceList = /^\w+(?:\s+\w+)?\s+and\s+\w+\s+(?:teams|directors|managers|leaders|buyers)$/i.test(piece);
        const notClaim = !objectionRun && hypotheses.length > 0 && (sourceNote || audienceList);
        if (notClaim)
            hypotheses[hypotheses.length - 1] += `; ${piece}`;
        else
            hypotheses.push(piece);
    }
    // Readable names for display ("enterprise_software" -> "enterprise software")
    // Run 42C: a persona typed as a placeholder ("(not given)", "n/a", "unknown") is no persona: no line repeats it back as if it were a role
    const P = /^\W*(?:not given|not specified|not stated|not named|not known|n\/a|none|unknown|tbd|to be decided)\W*$/i.test((args.target_persona ?? '').trim()) ? '' : (args.target_persona ?? '');
    const typeName = readableChoice(interviewType);
    const complexityName = readableChoice(complexity);
    // Run 19 (D80, problems 4 and 8): the sector is the one chosen, else read from what you typed; the questions come from the
    // sector data file (src/verticals.ts). With no sector the generic questions below are used and the answer says so.
    const ctx = readContext({ model: args.business_model, vertical: args.industry, sector: args.your_sector }, { seller: [args.product_context], context: [args.key_hypotheses], role: [P] });
    const v = ctx.v;
    const industryName = args.industry ? readableChoice(args.industry) : v ? `${v.name} (read from your inputs)` : 'not stated (generic questions are used: set industry or name the sector)';
    const product = shortName(args.product_context) ?? 'the product';
    const subscription = ctx.model === 'saas' || ctx.model === null;
    const lang = MODEL_LANGUAGE[ctx.model ?? 'saas'];
    const leave = lang.leave;
    const pb = v ? playbookFor(v) : null;
    const focus = roleFocus(P, !!v && /billing/i.test(v.name));
    // Generic context for the choices that are not one of the owner's verticals (ecommerce, marketplace, enterprise software, consumer, other)
    const genericContext = {
        ecommerce: {
            terms: ['conversion', 'cart abandonment', 'fulfillment', 'inventory', 'customer lifetime value'],
            painPoints: ['abandoned carts', 'returns', 'inventory management', 'shipping costs'],
            stakeholders: ['Operations', 'Marketing', 'Customer Service', 'Finance']
        },
        marketplace: {
            terms: ['supply', 'demand', 'liquidity', 'trust', 'matching'],
            painPoints: ['chicken-and-egg', 'quality control', 'fraud', 'pricing'],
            stakeholders: ['Suppliers/Sellers', 'Buyers', 'Operations', 'Trust & Safety']
        },
        enterprise_software: {
            terms: ['deployment', 'customization', 'training', 'support SLA', 'roadmap'],
            painPoints: ['long implementation', 'change management', 'vendor lock-in', 'TCO'],
            stakeholders: ['IT', 'Procurement', 'End Users', 'Executive Sponsor']
        },
        consumer: {
            terms: ['engagement', 'retention', 'virality', 'monetization', 'UX'],
            painPoints: ['attention span', 'switching costs', 'trust', 'value clarity'],
            stakeholders: ['End User', 'Household decision-maker', 'Influencers']
        },
        other: {
            terms: ['workflow', 'efficiency', 'ROI', 'implementation', 'support'],
            painPoints: ['time', 'cost', 'complexity', 'adoption'],
            stakeholders: ['Decision maker', 'End user', 'Influencer', 'Procurement']
        }
    };
    const generic = genericContext[args.industry && genericContext[args.industry] ? args.industry : 'other'];
    const personaLower = P.trim().toLowerCase();
    // Investment decision makers (a portfolio manager, a chief investment officer) are not customer-experience buyers even when the
    // seller is read as AI native: their measures, peers and questions come from the role, not from the support-automation sector notes.
    const investing = ctx.model === 'investment' || focus?.label === 'investment decision maker';
    const INVEST = {
        metrics: ['performance against the agreed benchmark', 'risk-adjusted return', 'tracking error', 'turnover', 'how well each signal can be explained'],
        roles: ['Chief Investment Officer', 'Head of Risk', 'Head of Compliance', 'Head of Investment Operations'],
        discovery: ['How do you decide which signals or data sources to trust, and who signs off?', 'What does your committee need to see before it accepts a model-based input?', 'How do you judge whether a signal has added value: against which benchmark, over what period?', 'Which data may not leave your environment?', 'How do you document the reasoning behind a decision for clients, trustees or regulators?'],
    };
    const measures = investing ? INVEST.metrics : v ? v.metrics : [];
    const otherRoles = investing ? INVEST.roles.filter((r) => r.toLowerCase() !== personaLower).slice(0, 3) : v ? v.buyerRoles.filter((r) => r.toLowerCase() !== personaLower).slice(0, 3) : generic.stakeholders.slice(0, 2);
    // Complexity-based question depth
    const technicalQuestions = {
        simple: [
            'How did you first hear about solutions like this?',
            'What made you decide to try it?',
            'How easy was it to get started?'
        ],
        moderate: [
            `Walk me through your typical workflow with ${product}.`,
            'What integrations are most important to you?',
            'How do you measure success with tools like this?'
        ],
        complex: [
            'Can you describe your current technical architecture for this function?',
            'What security and compliance requirements affect your decisions?',
            'How does this fit into your broader technology strategy?'
        ],
        highly_technical: [
            'What APIs or data formats are you working with?',
            'Walk me through your deployment and infrastructure requirements.',
            'How do you handle scaling, failover, and disaster recovery?',
            'What are your latency/performance requirements?'
        ]
    };
    // A software buyer is asked about integrations and deployment; for services, connectivity and the other sectors the depth comes from the sector
    // (src/sector-playbooks.ts), cut to the complexity chosen.
    const softwareLike = ctx.model === null || ctx.model === 'saas' || ctx.model === 'hardware_software' || ctx.model === 'transactions';
    const depth = { simple: 2, moderate: 3, complex: 4, highly_technical: 4 }[complexity] ?? 3;
    const techQuestions = pb && !(softwareLike && v && (v.id === 'software' || v.id === 'saas') && complexity !== 'simple' && pb !== BILLING_PLAYBOOK && pb !== PAYABLES_PLAYBOOK)
        ? [...pb.deepQuestions.slice(0, depth), ...(softwareLike && (complexity === 'complex' || complexity === 'highly_technical') ? ['What security and compliance requirements affect your decision, and who reviews them?'] : [])]
        : (technicalQuestions[complexity] || technicalQuestions.moderate);
    // Interview type-specific question sets (no fill-in brackets: where the interviewer must use the interviewee's own words, the line says so)
    const questionSets = {
        discovery: {
            opening: [
                `Tell me about your role${P ? ` (${P})` : ''}. What does a typical week look like?`,
                `What are your top 3 priorities this quarter?`,
                `What part of this work takes the most effort today, if any?`
            ],
            // Host review 29 Oct 2026: discovery questions do not assume the problem exists; the interviewee names it first.
            core: [
                `Walk me through the last time you did this work, start to finish. What happened?`,
                `What, if anything, slowed it down or went wrong?`,
                `If something did go wrong, what have you tried? What worked and what didn't?`,
                `What would "perfect" look like for you?`,
                `Who else is affected or involved: ${andList(otherRoles)}?`
            ],
            probing: [
                `Pick something they just said that sounded important and ask: "Can you tell me more about that?"`,
                `Why is that important to you specifically?`,
                `What happens if this problem isn't solved?`,
                `How much time or money does this cost you currently, and where is that written down?`
            ],
            closing: [
                `Which step, if any, would you change first, and which would you leave alone?`,
                `What evidence would make you keep the current approach rather than try a new one?`
            ]
        },
        validation: {
            opening: [
                `Thanks for taking the time. I'd love to show you what we're building and get your honest reaction.`,
                `Before I show you anything, tell me: what's your current biggest challenge in this area?`
            ],
            core: [
                `Show the ${subscription ? 'solution' : 'offer'}, then ask: What's your initial reaction?`,
                `Where, if anywhere, would this fit a recent task you actually completed?`,
                `What would show that this is a poor fit or not worth changing for?`,
                `How does this compare to what you're using today?`,
                `Which part of the task would it change, and what would remain unresolved?`
            ],
            probing: [
                `When I showed the main feature, what was your first reaction? What did you expect to see instead?`,
                `What concerns do you have?`,
                `Who else would need to approve using something like this?`,
                `What would stop you from trying this tomorrow?`,
                `How much would you expect to pay for something like this?`
            ],
            closing: [
                `Would you be willing to ${subscription ? 'be a beta tester' : `take part in a ${lang.pilot}`}?`,
                `Who else should I talk to about this?`,
                `Can I follow up in a few weeks with updates?`
            ]
        },
        feedback: {
            opening: [
                `Thank you for sharing your experience. How has it been overall?`,
                `What initially made you decide to use ${product}?`,
                `How long have you been using it?`
            ],
            core: [
                `What's the #1 thing you value about it?`,
                `What's the #1 thing that frustrates you?`,
                `What do you use most? Least?`,
                `Has it delivered on what you expected?`,
                `How has it affected your work on ${measures.length ? measures[0] : generic.painPoints[0]}?`
            ],
            probing: [
                `Pick a feature they mentioned and ask: "What specifically about it works or doesn't work?"`,
                `If you could add one thing, what would it be?`,
                `Have you recommended us to others? Why/why not?`,
                `What, if anything, would need to change for you to recommend it?`,
                `How does our support compare to other vendors?`
            ],
            closing: [
                `Would you be open to being a reference/case study?`,
                `How likely are you to recommend us (scale 0 to 10)? Note the score.`,
                `What advice would you give our product team?`
            ]
        },
        churn: {
            opening: [
                `I appreciate you taking the time despite deciding to leave. Your feedback is invaluable.`,
                `Can you tell me about your experience with us overall?`,
                `When did you first start thinking about leaving?`
            ],
            core: [
                `What was the primary reason you decided to ${leave}?`,
                `Were there any secondary reasons?`,
                `What did you switch to, if anything? Which tradeoffs influenced that choice?`,
                `Was there anything we could have done to keep you?`,
                `Did you feel you got value from ${product}?`
            ],
            probing: [
                `They gave a main reason for leaving. Ask: "When did that first become a problem?"`,
                `Did you reach out to support about this? What happened?`,
                `What would have needed to change for you to stay?`,
                `How did you make the final decision? Who was involved?`,
                `Looking back, what should we have done differently?`
            ],
            closing: [
                `Is there any scenario where you'd consider coming back?`,
                `What should we tell other customers who have similar concerns?`,
                `Is there anything else you want us to know?`
            ]
        },
        win_loss: {
            opening: [
                `Thank you for sharing your decision process with us.`,
                `Can you walk me through how you evaluated solutions?`,
                `Who was involved in the decision?`
            ],
            core: [
                `What were your top criteria when evaluating options?`,
                `Which options did you consider, including keeping the current approach? Which did you choose, and why?`,
                `What was the deciding factor?`,
                `How did pricing factor into the decision?`,
                `What did you think of our sales process?`
            ],
            probing: [
                `Which criterion mattered most, and why was it so important?`,
                `How did we compare on that criterion?`,
                `Where did each option meet or miss your criteria? What record could confirm that comparison?`,
                `What could our sales team have done better?`,
                `Were there any surprises during the evaluation?`
            ],
            closing: [
                `What advice would you give us for similar evaluations?`,
                `If this was a loss: what would need to change for you to consider us in the future?`,
                `Can I share this feedback with our team?`
            ]
        },
        persona_research: {
            opening: [
                `I'm trying to deeply understand ${P ? `the ${P} role` : 'your role'}. Tell me about your day-to-day.`,
                `How did you end up in this role?`,
                `What does success look like in your position?`
            ],
            core: [
                `What are the biggest challenges you face?`,
                `What tools and resources do you rely on most?`,
                `How do you stay current in your field?`,
                `What metrics are you measured on?`,
                `Who do you collaborate with most?`
            ],
            probing: [
                `Walk me through a recent project you're proud of.`,
                `What skills separate great ${P ? escapePiece(/s$/i.test(P.trim()) ? P.trim() : `${P}s`) : 'people in your role'} from good ones?`,
                `What do you wish you had known when you started?`,
                `What trends are you watching in your field?`,
                `What frustrates you most about your role?`
            ],
            closing: [
                `What advice would you give someone entering your field?`,
                `What's one thing you'd change about how your industry works?`,
                `Who else should I talk to to understand this role better?`
            ]
        }
    };
    const questions = questionSets[interviewType] || questionSets.discovery;
    const norm = (t) => t.toLowerCase().replace(/[^a-z ]/g, '').split(' ').slice(0, 8).join(' ');
    const seen = new Set();
    const fresh = (list) => list.filter((x) => { const k = norm(x); if (seen.has(k))
        return false; seen.add(k); return true; });
    // Build hypothesis validation questions: each hypothesis is quoted whole. A line that starts "objections to test:" is an objection, not a claim.
    let hypothesisSection = '';
    const metric1 = measures.length ? measures[0] : 'the cost or time it takes';
    if (hypotheses.length > 0) {
        hypothesisSection = `
---

## Hypothesis Validation Questions

${(() => {
            let inObjections = false;
            return hypotheses.map((raw, i) => {
                // "objections to test:" starts a run of objections, which lasts until a new "hypothesis" label
                if (/^hypothes[ei]s\s*:/i.test(raw))
                    inObjections = false;
                if (/^objections?\s+to\s+test\s*:/i.test(raw))
                    inObjections = true;
                const isObjection = inObjections;
                const h = raw.replace(/^objections?\s+to\s+test\s*:\s*/i, '');
                const plain = h.replace(/^["']|["']$/g, '').replace(/[.]$/, '');
                const shown = capEcho(plain, 220).short;
                if (isObjection)
                    return `
### Objection ${i + 1}: ${q(h)}

| To Validate | Ask |
|-------------|-----|
| Find where it comes from | "When did this first come up, and what happened that made it a concern?" |
| Test how strong it is | "If this were solved, would it change your decision? What else would still stand in the way?" |
| Find the evidence they trust | "What would you need to see to put this concern to rest, and who would need to see it?" |
| Find counter-evidence | "Tell me about a time this concern turned out not to matter." |
`;
                // A statement about the seller that the user marked as a page claim ("1,000+ brands use X (page claim)") is a fact to source before the interview, not a belief to put to the buyer.
                if (/\((?:page claims?|customer story[^)]*)\)\s*$/i.test(h))
                    return `
### Statement ${i + 1}: ${q(h)}

*This is a claim about your own company, so it is not put to the interviewee as a question. Before the interview, confirm where the figure comes from and whether you may quote it.*
`;
                return `
### Hypothesis ${i + 1}: ${q(h)}

| To Validate | Ask |
|-------------|-----|
| Open without the hypothesis | "Walk me through how this works for you today. What, if anything, slows it down?" |
| Test it, after they have described the work | "Some teams say: ${plain.length <= 110 ? `'${plain}'` : 'the statement above'}. How close is that to your experience, if at all?" |
| Understand severity, only if they confirm it | "What does it cost you (time, rework, money or risk), and who feels it first?" |
| Find a real case, only if they confirm it | "Tell me about the last time it happened. What did you do, and who was involved?" |
| Find counter-evidence | "What would make this NOT true for you, and where have you seen the opposite?" |
`;
            });
        })().join('')}
`;
    }
    // Questions in the sector's own language (from the data file), else the generic set
    const sectorQuestions = v || investing
        ? [...(investing ? INVEST.discovery : v.discovery), `Who takes part in this decision, and who has the final say? Check whether any of these roles are involved: ${andList(otherRoles)}.`]
        : [
            `How do you currently handle ${generic.terms[0]}?`,
            `What's your process for ${generic.terms[1]}?`,
            `How do ${generic.stakeholders[0]} and ${generic.stakeholders[1]} collaborate on this?`,
            `What ${generic.terms[2]} challenges have you faced?`
        ];
    let opener = measures.length
        ? `How do you measure ${measures[0]} today, and how much does it vary?`
        : `How much of a challenge is ${generic.painPoints[0]} for you?`;
    // Topic questions from the words of the product and the hypotheses (a billing platform, an API platform): about the buyer's own work, never about the product.
    const topicText = `${args.product_context} ${args.key_hypotheses ?? ''}`;
    const topicQs = [];
    // An invoice noun alone does not establish a software billing topic.
    // Keep independent billing questions from either the product or the hypothesis.
    const software = v && ['saas', 'vertical-saas', 'software'].includes(v.id);
    const ignoreInvoiceNouns = software && pb !== BILLING_PLAYBOOK
        && !BILLING_TERMS.test(topicText) && !receivablesOnly(args.product_context);
    const billingText = ignoreInvoiceNouns ? topicText.replace(/\binvoices?\b/gi, ' ') : topicText;
    if (pb !== PAYABLES_PLAYBOOK && /\b(billing|invoic\w*|proration|dunning|revenue recogni\w*)\b/i.test(billingText))
        topicQs.push('How are plan and price changes turned into invoices today, and who checks them before they go out?', 'Where do invoice disputes and failed payments get handled, and how long do they stay open?', 'How long after month end is revenue closed, and what holds it up: reconciliation, usage data or approvals?', 'Which systems must billing connect to: CRM, ERP, tax, payment gateway?');
    if (/\b(apis?|openapi|api lifecycle)\b/i.test(topicText) && /\b(specs?|collections?|governance|catalog|mock servers?)\b/i.test(topicText) && !/\bbilling\b/i.test(topicText))
        topicQs.push('Where do your API specs, collections and docs live today, and who keeps them in step when an API changes?', 'How does another team find out that an API exists, and how do they know it is the current one?', 'Which governance rules are checked automatically, and which only in a review that comes late?');
    const coreList = fresh([...questions.core]);
    const techList = fresh([...techQuestions, ...topicQs]);
    const sectorList = fresh(sectorQuestions);
    // The IT leader's first question names sites and links, which only a network or connectivity buyer has; any other technology leader is asked about systems.
    const roleQs = focus && focus.label === 'IT and infrastructure leader' && ctx.v?.id !== 'telecom'
        ? [focus.questions[0].replace('Which parts of your estate cause the most calls to your team: sites, links, applications or vendors?', 'Which of your systems or vendors cause the most calls to your team, and what is behind them?'), ...focus.questions.slice(1)]
        : focus ? focus.questions : [];
    const roleList = focus ? fresh(roleQs) : [];
    // A stated approval hypothesis is narrower than the broad billing sector playbook.
    if (/\binvoic\w*\b/i.test(topicText) && /\bexception\w*\b/i.test(topicText) && /\bapprov\w*\b/i.test(topicText)) {
        opener = 'Walk me through the last invoice exception from discovery to its final decision. Where did it wait?';
        coreList.splice(0, coreList.length, 'What made that invoice an exception, and who first noticed it?', 'Who received it next, and what information did they need to decide?', 'Which step took the longest, based on the timestamps or notes?', 'Tell me about a similar exception that moved quickly. What was different?', 'What happened to the payment when the exception remained unresolved?');
        techList.splice(0, techList.length, 'Which record shows when the exception arrived, changed owner and was resolved?', 'Who can approve it, who can delegate approval, and where is that authority recorded?', 'What information was missing when the reviewer sent it back?');
        sectorList.splice(0, sectorList.length, 'Compare this exception with an ordinary invoice in the same payment run. Where did the paths diverge?', 'Which observation would show that approval is not the bottleneck?', 'What could you verify in the next batch before changing the approval process?');
        roleList.splice(0, roleList.length, 'Which exception decisions can you make yourself, and which need another approver?', 'Who should confirm the timestamps and the outcome before we use this example?');
    }
    const incident = /\boutages?\b/i.test(args.key_hypotheses || '') && readSignal(args.key_hypotheses || '', /\boutages?\b/i).state !== 'negated' ? 'outage' : 'incident or task';
    // Keep the whole supplied context and its uncertainty. An interview suggestion
    // is a hypothesis to test, never an observed or representative finding.
    const explicitHypothesis = args.key_hypotheses?.trim() || '';
    const absentHypothesis = /^(?:no (?:hypothesis|hypotheses)(?: supplied| stated| yet)?|none|unknown|not (?:supplied|stated|known)|tbd|n\/a)[.\s]*$/i;
    const hypothesisCue = /\b(?:(?:we|our team) (?:think|suspect|believe)|(?:our |the )?hypothesis (?:is|that)|(?:interviews?|observations?|feedback|accounts?)\b[^.!?]{0,50}\b(?:suggest|indicate))\b/i;
    const hypothesisFocus = explicitHypothesis && !absentHypothesis.test(explicitHypothesis)
        ? explicitHypothesis
        : hypothesisCue.test(args.product_context) ? args.product_context.trim() : '';
    const hasHypothesis = !!hypothesisFocus;
    return `# Customer Interview Kit

## ${hasHypothesis ? 'Five questions to test the supplied hypothesis' : 'Five questions to discover the current work'}
${hasHypothesis ? `Hypothesis to test, not a fact: ${q(hypothesisFocus)}.` : 'No hypothesis supplied; first agree what decision this interview should inform. The questions below collect observations before proposing an explanation.'}
1. Walk me through the last ${incident}, if any, from the first signal until it ended. What happened, and what record could we look at?
2. At each handoff, who sent what to whom, and what happened next?
3. How did people decide who owned the next action? Describe what you observed, including where ownership was clear.
4. How did you handle a similar situation before this process or product? What was different, if anything?
5. ${hasHypothesis ? 'Tell me about a case that does not fit this hypothesis. What happened differently, and what would make you reject the hypothesis?' : 'Tell me about a comparable case that went differently. Which observations would help explain the difference, and what remains unknown?'}

| Evidence record | Exact quote | Source and date | What it changes |
| --- | --- | --- | --- |
| ${hasHypothesis ? 'Supports the hypothesis' : 'Observed pattern'} | Not collected | Unknown | Keep the observation separate from the interpretation |
| ${hasHypothesis ? 'Contradicts the hypothesis' : 'Different experience'} | Not collected | Unknown | ${hasHypothesis ? 'Revise or reject the hypothesis when warranted' : 'Check what differs before choosing an explanation'} |
| Unresolved | Not collected | Unknown | Name the next observation needed |

## Optional full interview guide
Select follow ups only after the five neutral questions. ${hasHypothesis ? 'Do not treat the hypothesis as established.' : 'Do not turn an isolated observation into an established explanation.'}
## ${typeName.toUpperCase()} Interview

**Target Persona:** ${P || 'not named (name the role to get questions for it)'}
**Product Context:** ${args.product_context}
**Industry:** ${industryName}
**Complexity Level:** ${describeChoice(args.product_complexity, complexity)}

${ctx.line}${kindsNote(v, product, 'product description')}

---

## Pre-Interview Checklist

- [ ] Reviewed persona's LinkedIn/background${measures.length ? `\n- [ ] Know the measures this person is judged on (${andList(measures.slice(0, 3))}) and use them as the buyer does` : ''}
- [ ] Agreed whether the participant permits recording and how notes may be used
- [ ] Tested recording equipment if recording is permitted
- [ ] Prepared note-taking template
- [ ] Sent calendar invite with clear agenda
- [ ] Confirmed interview timing (45 to 60 min recommended)
- [ ] Prepared incentive (if applicable)

---

## Interview Objectives

1. Understand the current reality and challenges of: ${P || 'the person you interview'}
2. ${interviewType === 'discovery' ? 'Identify unmet needs and pain points' :
        interviewType === 'validation' ? 'Test solution assumptions and get honest reaction' :
            interviewType === 'feedback' ? 'Gather improvement ideas and satisfaction signals' :
                interviewType === 'churn' ? 'Understand true reasons for leaving' :
                    interviewType === 'win_loss' ? 'Learn what drove the decision' :
                        'Build deep persona understanding'}
3. Gather stories and quotes for internal use
${hypotheses.length > 0 ? `4. Validate/invalidate key hypotheses` : ''}

---

## Opening (5 min)

*Build rapport before diving into questions*

${questions.opening.map(q => `- ${q}`).join('\n')}

**Industry-specific opener:** "${opener}"

---

## Core Questions (25 to 30 min)

### Main Line of Inquiry

${coreList.map((q, i) => `${i + 1}. ${q}`).join('\n')}

### ${complexityName.charAt(0).toUpperCase() + complexityName.slice(1)}-Level Technical Questions

${techList.map((q, i) => `${i + 1}. ${q}`).join('\n')}

### Industry-Specific Questions (${investing ? `${v ? `${v.name}, ` : ''}investment decision makers` : v ? v.name : industryName})

${sectorList.map((x, i) => `${i + 1}. ${x}`).join('\n')}
${focus && roleList.length ? `\n### Questions for ${/^[aeiou]/i.test(focus.label) ? 'an' : 'a'} ${focus.label} (${P})\n\n${roleList.map((x, i) => `${i + 1}. ${x}`).join('\n')}\n` : ''}
${v && !investing ? `\n*Buying roles to check with the participant: ${v.buyerRoles.join(', ')}. The interviewer should record who actually owns the problem, approves spending and reviews a change; titles alone do not establish authority.*\n\n*Words this buyer uses: ${v.vocabulary.join(', ')}. Use them where they are true for the person you interview.*\n` : ''}
---

## Probing Questions (Use as needed)

*Follow the energy: when they light up or seem frustrated, probe deeper*

${questions.probing.map(q => `- ${q}`).join('\n')}

**Silence technique:** After an answer, wait 3 to 5 seconds. They often add the most valuable insights in the silence.

---

## Closing (5 min)

${questions.closing.map(q => `- ${q}`).join('\n')}

**Always end with:** "Is there anything I should have asked but didn't?"

${hypothesisSection}

---

## Interview record to collect

The interviewer should record the date, duration and participant role for this ${typeName} interview with ${P || 'the participant'}. None of those records is created by this guide.

Keep each exact quote with its source and context. Separate what the person observed from your interpretation. Record both evidence for the hypothesis and observations that contradict it; a blank record is not confirmation.

Before the next synthesis meeting, the research owner should check the notes against the recording, where permission allows. Give each follow up an owner, due date and specific observation to collect. The decision owner should state which finding would change the hypothesis before using the interview to justify a plan.

---

## Synthesis Framework

After conducting multiple interviews, map findings to:

### ICP Signals
Tally the Count column as "interviews that said it, out of the interviews you ran".
| Signal | Count | Implication |
|--------|-------|-------------|
| Most common pain point | Not counted | Check the interview sample before using in messaging |
| Most common objection | Not counted | Confirm the objection before drafting a response |
| ${subscription ? 'Most requested feature' : 'Most requested change to the service'} | Not counted | ${subscription ? 'Product input to validate' : 'Service design input to validate'} |

### Persona Insights
| Attribute | Pattern | Source Quotes |
|-----------|---------|---------------|
| Goals | Not recorded | Confirm with the participant before drawing a conclusion |
| Challenges | Not recorded | Confirm with the participant before drawing a conclusion |
| Decision criteria | Not recorded | Confirm with the participant before drawing a conclusion |
| Information sources | Not recorded | Confirm with the participant before drawing a conclusion |

---

*Interview kit generated for ${typeName} interviews using the CRAFT GTM framework*
*Customized for ${v ? v.name : industryName} at ${complexityName} complexity level*

${SUGGESTION_FOOTER}`;
}
//# sourceMappingURL=interview-kit.js.map