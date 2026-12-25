# CRAFT GTM workflow

Based on `release/craft-gtm-mcp-20261224-r2` at `533e9791f1fc9571434de1da9d21a1cb11ef7754`.

## Why guide 21

Guide 29 already has `segment_and_seat_cut_check`. In `src/segment-check.ts` it covers reported retention, payback on revenue and gross profit, seller capacity after ramp and cycle, renewal amounts after seat cuts and retention points lost. It calls the retention playbook. It tells the team to hold new acquisition spending for a segment below the net retention stop line. A new wrapper would duplicate that work.

After guide 29, guide 21 ranks highest among chains with multiple CRAFT GTM steps. It is first in P2. The other higher ranked P1 chains do not contain two CRAFT GTM methods.

## Protect renewals during a crisis

Working name `crisis_renewal_review`. The three candidates are **Crisis communication plan**, **Protect customer renewals** and **Customer retention playbook**. These phrases come from the buyer questions and titles on the Crisis Planner and Retention Playbook pages.

1. `crisis_planner` uses `company`, `industry`, `customer_base`, `data_sensitivity`, `company_size` and the chosen `incident_type` as the crisis to plan for. Its `business_model` stays separate. The workflow asks for size and incident type so the planner cannot choose a default team size or a default list of crises. The proposed lead has no authority until confirmed. The response check excludes illustrative deadlines and sample quotes.
2. `retention_playbook` uses `customer_segment`, `retention_playbook_business_model`, `retention_playbook_industry` and `current_churn_rate`. Supply `churn_percent` and `churn_period` separately or an exact rate with a period. Conflicting evidence holds the affected result. Only reported `churn_reasons` enter the playbook. With no reported reason it uses the discovery path. Available account signals are optional.
3. Within the retention step, verified `affected_work` links the incident to the segment only when incident, impact and owner evidence support it. An incident cannot prove a reason for leaving. Recovery and update approval determine whether to discuss a workaround or check recovery. An open renewal needs a confirmed owner and valid dates. The calendar difference uses the supplied `as_of` and `renewal_date`. The amount keeps its own currency. An unresolved amount does not erase an independent investigation.

Both steps carry the method's reading note and the facts still needed. The workflow selects passages from the local methods. If their headings change, review the selections. It never sends a customer update, offers a discount, approves a statement or treats suggested staffing as assigned. Supply anonymous input.

## Discovery during the open review

The existing tests compare the entire default `tools/list` response byte for byte. A new entry or even a pagination cursor would break that contract. The workflows are callable by name on the same MCP server. They are advertised on initialization under `capabilities.experimental["gtmhelix.com/workflows"]`. Its `tools` array names them and its `listTools` object is the request parameter to use for discovery.

A host can list existing and new tools together with this request.

```json
{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{"_meta":{"gtmhelix.com/workflows":true}}}
```

A connected client can also declare `experimental: {"gtmhelix.com/workflows": {}}` in its capabilities. A host that only reads the default list will not discover the workflows. The hosted MCP handler registers the new schemas for input checks without changing the original error list. No website or release inventory was changed.

Set `field_status` for disputed fields. For instance, marking an amount as `example` withholds it even when the number is valid. Use `observed` only for a supplied fact. The workflow returns named values or `MISSING`, required follow up in `needs`, an action and `how_to_read` on each step. The server makes no network requests.

## Sources and checks

The guide order and ownership come from `agents/a2a/src/guides/chains.json` and `tool-links.json` at `93e21721e9d13be815a9b571449178568a8ba26a`. The input names follow the guide table in `agents/a2a/README.md`. The plan and priorities come from `agents/a2a/guides/CHAINS.md` and `TOT-PRIORITY.md` at `c4a062408bc6043cdc75c5d1cf2339277b4ffd5d`. No agent code was imported.

Source changes only. Compile with `node_modules/.bin/tsc` after installing the locked dependencies. The checks used disposable copies of the branch files so the tracked release build remains unchanged. Both the local MCP handler and compiled SDK path were exercised offline. Hand worked tests cover Logistics tech, Fintech, SaaS, Vertical SaaS, AI native, ITeS, Telecom, Software and Cybersecurity. They include empty, uncertain, illustrative, placeholder, conflicting, zero and non USD cases. The separate blind evaluation is outside this work.

### Results

* All 44 new tests passed. All 59 focused checks passed when combined with the MCP limits and original HTTP and stdio contract suites. The default list remained byte identical. An additional stdio client declaring the extension saw 11 tools and called the workflow by name.
* The unmodified release ran 12,123 tests. It passed 12,026, failed 29, skipped 67 and marked one as pending. Three timeouts passed on individual reruns.
* The complete branch run with `node --test --test-concurrency=2` ran 12,167 tests. It passed 12,073, failed 26, skipped 67 and marked one as pending. No test was cancelled. All 26 failures matched the base by test name.
* One failure needs private run 20, 21 and 22 fixtures. Another 18 need external comparison files and two need an external data fixture. Five assertions concern existing business model text, capitalisation or older tool snapshots. The full suite is not green. No fixture was fabricated or gate disabled.

## Integration and outstanding work

The release advanced while tests ran. A test merge using `git merge-tree` onto `755c45414869e60577ed4cd05610b497e87187cd` found no conflicts. In a disposable copy of the combined tree, the new lockfile installed and TypeScript compiled. The workflow, MCP limits, release contracts, updated wording and segment checks ran 211 tests. They passed 210, skipped one and failed none. This was a focused check of the newer release. The branch still starts at the original base and contains no merge commit.

The names are proposals based on published buyer wording. Search data, final naming, the independent blind evaluation, wider discovery and the missing fixtures are outstanding. The tracked build, existing tests and other tools are unchanged. Nothing was deployed or published.
