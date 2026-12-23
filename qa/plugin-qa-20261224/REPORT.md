DONE. This is the QA of Helix GTM Planning 2.3.0: the listing, its 9 bundled skills and its 10 hosted tools, based on the craft-gtm-mcp code.

# Helix GTM Planning 2.3.0: plugin and connector QA (24 Dec 2026)

**Base commit reviewed:** main e8a691d3db218bc2ee81a7acbd77a9c62dd359cf. This matches the pinned base, and the default branch has not moved. sync/main-to-live-20261224 is at the same commit.

**Committed build:** profile "current". A fresh build produces the same 240 dist files that are committed (`npm run check:current-dist` passes).

**Tools registered by the committed build: 10. The listing also says 10, so they match.** The tools are pmf_scorecard, launch_commander, customer_interview_kit, retention_playbook, partner_architect, crisis_planner, competitive_intel, craft_gtm_analyzer, scale_paid_check and segment_and_seat_cut_check. Three of them (pmf_scorecard, launch_commander, competitive_intel) carry the results panel `ui://helix/results/v1.html`, and the server serves that panel. All 10 tools are marked read only.

**Skill sources reviewed:** b2b-customer-success at 4bdee978 and b2b-events-pr-and-launches at 6307b08a. Both are still the head of their repos.

## Task verdicts (details in tasks.md; every tool answer was confirmed by running the code locally, and tool choice and skills were checked by reading)

1. PMF Scorecard, SaaS, United States: useful with faults. The benchmark shown does not match the rule used to score.
2. Launch Commander, Telecom, Saudi Arabia: useful with faults. The country is treated as a product part, and the telecom wording is generic.
3. Retention Playbook, Fintech, India: fails as typed. Three comma separated reasons are read as one price reason.
4. Competitive Intel, Cybersecurity, Germany: fails for one card. The rival is renamed "a US" in the sales script.
5. Partner Architect, ITeS, United Kingdom (range input): useful with faults. The range is refused correctly, but no example commission is given although the description promises one.
6. Customer Interview Kit, Logistics tech, Southeast Asia: useful with faults. Three hypotheses are merged into one.
7. Crisis Planner, AI native, Australia (outside coverage): useful with faults. The answer asks the user to pick a region instead of saying "not covered".
8. CRAFT GTM Analyzer, Vertical SaaS, Benelux and France: useful with faults. It says the plan has no goal right after quoting the plan's "Goals:" line.
9. Scale Paid Check, SaaS, UAE and Saudi Arabia: useful and correct on the arithmetic. Amounts are shown in dollars with no basis.
10. Segment and Seat Cut Check, Software, United States and Canada (missing input): useful and correct. Missing figures are shown as Missing, never guessed.

Totals: 2 useful and correct, 6 useful with faults, 2 fail.

## Findings by severity (findings.json)

There are 40 findings: P1 6, P2 19, P3 15. One P2 is a known item (the missing sign in setting) and is not counted as new. That leaves 39 new findings.

## Top 10 faults, most harmful first

1. **Retention reasons are merged (QA1).** The schema tells the model to send churn reasons separated by commas, but the playbook does not split on commas. Three different reasons become one "price objection" with a discount style email, and the other two causes get no answer.
2. **Competitor names are cut short (QA2).** "a US based MDR platform vendor" becomes "a US" in the battle card and in the words a seller would say to a buyer.
3. **Customer success skills use dashes in customer facing text (QA3).** Recap emails, status updates and scripts in all five customer success skills use the em dash, and these skills have no dash rule. The four events skills are clean.
4. **Unlabelled benchmarks in the customer success skills (QA4).** A glossary repeated in all five skills states industry benchmarks (NPS 30 to 50, save rate 25 to 40%, retention targets) as fact, with no source and no example label.
5. **Guessed renewal probability (QA5).** renewal-save-plan asks for "Renewal Probability: [X]%" and a projected revenue retention figure, but gives no formula, so the model invents the numbers.
6. **Made up customer proof (QA6).** upsell-and-expansion asks for "reference customers" and gives a script line saying "some of our customers ... found it saves", which invites invented proof.
7. **Interview hypotheses are merged (QA7).** Any hypothesis of six words or fewer is joined to the one before it, so the interview tests a compound statement. This also affects the guide inside Scale Paid Check.
8. **Uncovered country is not answered "not covered" (QA14).** When the only place named is in the company text, the answer asks the user to choose India, the UK or another covered region and run again.
9. **Partner Architect promises what it does not give (QA8, QA9).** The description promises "example commission amounts", but the output only says terms await confirmation. It also guesses "the name suggests voice" and adds unrelated partner types.
10. **The committed build fails its own tests (QA17).** 65 of 8,984 tests fail. About 25 fail because fixture files are missing. The rest are real mismatches in PMF scoring, region output and wording, so it is unclear which behaviour is intended.

## Fix list, in priority order

**P1:** QA1 (split churn reasons on commas or change the schema text), QA2 (competitor short name rule), QA3 (remove dashes from customer success skill templates and add a dash rule), QA4 (label or delete the glossary benchmarks), QA5 (renewal probability formula, or a judgement band), QA6 (placeholders instead of invented references).

**P2:** QA7 (hypothesis split), QA8 (partner description), QA9 (voice guess), QA10 (PMF benchmark cell vs hidden rules), QA11 (country as product part), QA12 (Goals line not counted), QA13 ("Draft for owner review" shown to users), QA14 (uncovered country wording), QA15 (Canada coverage, owner decision), QA16 (descriptions name tools from other connectors), QA17 (failing tests and missing fixtures), QA18 (listing says "verified" launch and PR packs), QA19 (skills overlap the tools with no routing line), QA20 (onboarding-plan contradictions), QA21 (qbr-prep asks for a PPTX from a skill not in the plugin), QA22 (pr-launch-pack drafts quotes by default), QA23 (amounts assumed to be dollars), QA24 (known: package has no sign in setting), QA25 (Product Hunt wording and leaderboard link on the website page).

**P3:** QA26 to QA40: schema examples that do not fit their fields, the launch date hint that contradicts itself, duplicate industry and your_sector fields, hyphen ranges and "-" table cells, backslashes shown in the panel, unclear Yes/Note status words, grammar slips, a lost billing input, the repeated rerun line, a synthetic label dropped from a title, an unused stated weakness, generic telecom wording, a support link that goes to a sales page, internal leftovers in the skills, and unlabelled thresholds in the skills.

## What was checked and found sound

- No secrets in the repository. The only hex file in public/ is a public site verification key.
- Logging matches PRIVACY.md. The usage counter stores the day, the tool name and the app kind only, and the error log prints only the error message.
- The panel cannot run injected HTML. Inputs are escaped once on the server and the panel writes text with textContent, not innerHTML.
- Required inputs, enums, number limits, a range refused for deal size, empty strings, the 4,000 and 100,000 character limits, and type checks are all enforced before a tool runs.
- Tool descriptions and schema hints have no dash used as punctuation and no exclamation mark. The answers from all ten tasks were clean too, apart from QA29.
- No client or prospect name appears in tool output or skills. Real public companies appear only as labelled public examples.
- The listing links load: website (301 to gtmhelix.com/tools/craft-gtm/, which says ten tools), privacy (13 November 2026), terms (7 November 2026) and support (a consulting intake page).
- All five positive review test cases in the listing return answers.

## What could not be checked

- The converted skill copies inside the ChatGPT package (held on the owner's laptop). Only the source skills were reviewed, so differences between the two are unknown.
- Anything visible only on the live server or in ChatGPT: how ChatGPT actually picks tools, how the panel looks in ChatGPT, mobile width there, and live rate limits.
- Whether the 65 failing tests reflect old expectations or real regressions. That needs the author's intent.
- The Product Hunt page is served by the hub site, not this repo, so its source was not reviewed. Only the live page was read.

## Needs the owner's decision

1. **Canada (QA15).** The code treats Canada as outside coverage (an owner scope note from 4 Dec 2026), but this QA prompt lists "United States and Canada" as a region. Choose one and align the other.
2. **A corrected GTM Planning package (QA24).** Corrected packages with sign in set to "none" are held for four other plugins but not for GTM Planning. Decide whether to build 2.3.1.
3. **Listing wording "verified" (QA18).** Keep it, or change it to "claim checked".

## Tonight's fix branches (read only, not judged)

- codex/craft-gtm-mcp-fix-1-20261224 changes src/pmf-scorecard.ts and src/pmf-metrics.ts, so it may address QA10 and some of QA17.
- codex/craft-gtm-mcp-fix-2-20261224 changes the panel address code (src/server.ts, src/widget-layer.ts) for the wave profile only. No finding here depends on it.
- codex/pr-3-rebase-20261224 changes tests only.
