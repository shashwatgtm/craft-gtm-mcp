import { guardInputs, holdBuyerCopy } from './input-evidence.js';
import { pricingLines } from './pricing-lines.js';
import {regionNotes} from './region-reader.ts';
import { withReadingGuide } from './reader-actions.js';
import { softwareAdvice, SOFTWARE_REFERRAL } from './software-policy.js';
import { BUILD_PROFILE } from './build-profile.js';
import {reserveTools,isReserveTool,callReserveTool} from './reserve-tools.js';
import { attachWidgets } from './widget-layer.js';
import { attachHelixResults } from './helix-results.js';
import { WIDGET_ORIGIN } from './widget-origin.js';
import { waveTools, isWaveTool, callWaveTool } from './wave2-checkers.js';
import { readerLabel, readerIssue, claimRisk, outcomeReading } from './text-signals.js';
import { sectorChoiceNotice } from './text-signals.js';
import { explainSector, VERTICALS } from './verticals.js';
// Shared MCP server definition, used by both entry points:
//   src/index.ts                 stdio (the npm package)
//   netlify/functions/mcp.mjs    Streamable HTTP (the hosted connector)
// The tool dispatch below is unchanged from the published version; this file adds
// tool titles and annotations, and a clear message when a required input is missing.

import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

import { tools } from "./tools.js";
import { cleanDeep, escapeDeep, escapeText } from "./escape-inputs.js";
import { generatePMFScorecard } from "./pmf-scorecard.js";
import { generateLaunchCommander } from "./launch-commander.js";
import { generateCustomerInterviewKit } from "./interview-kit.js";
import { generateRetentionPlaybook } from "./retention-playbook.js";
import { generatePartnerArchitect } from "./partner-architect.js";
import { generateCrisisPlanner } from "./crisis-planner.js";
import { generateCompetitiveIntel } from "./competitive-intel.js";
import { generateCRAFTAnalyzer } from "./craft-analyzer.js";
import { generateScalePaidCheck } from "./scale-paid-check.js";
import { generateSegmentCheck, type SegmentCheckInput } from "./segment-check.js";

export const SERVER_NAME = "craft-gtm-mcp";
export const SERVER_VERSION = "2.2.25";

// Every tool only builds text from its inputs: no storage, no network, no side effects.
const TOOL_TITLES: Record<string, string> = {
  "pmf_scorecard": "PMF Scorecard",
  "launch_commander": "Launch Commander",
  "customer_interview_kit": "Customer Interview Kit",
  "retention_playbook": "Retention Playbook",
  "partner_architect": "Partner Architect",
  "crisis_planner": "Crisis Planner",
  "competitive_intel": "Competitive Intel",
  "craft_gtm_analyzer": "CRAFT GTM Analyzer",
  "scale_paid_check": "Scale Paid Check",
  "segment_and_seat_cut_check": "Segment and Seat Cut Check"
};

export const listedTools = tools.map((tool) => {
  const title = TOOL_TITLES[tool.name] ?? tool.name;
  return {
    ...tool,
    title,
    annotations: {
      title,
      readOnlyHint: true,
      destructiveHint: false,
      openWorldHint: false,
    },
  };
});

// Decision N2 (run 6) and the run 7 fixes (T2, T3, T5, T6): every input is checked against its schema before a tool runs,
// at any depth. A number sent as text is read the way the web form reads it (commas allowed) or refused; minimum,
// exclusiveMinimum and maximum hold; a choice must be one of the listed values; a text field that holds money
// (MONEY_TEXT) cannot hold a negative amount (a negative percentage such as "-12% growth" is fine); a metrics text
// (METRIC_TEXT) cannot hold negative money but may hold a negative NPS or growth rate; a field that must
// hold one amount (ONE_AMOUNT) cannot hold a range.
type SchemaNode = { type?: string; minimum?: number; exclusiveMinimum?: number; maximum?: number; enum?: unknown[]; properties?: Record<string, SchemaNode>; items?: SchemaNode };
const NEGATIVE_AMOUNT = /\$\s*[-\u2212]\s*\d|(^|[\s(:=,;])[-\u2212](?:\$|usd|inr|eur|gbp|rs\.?|\u20b9|\u20ac|\u00a3)?\s?\d[\d,]*(?:\.\d+)?(?![\d,.]|\s*%)/i;
const NEGATIVE_MONEY = /[-−]\s?[$₹€£]\s*\d|[$₹€£]\s*[-−]\s*\d|\b(?:mrr|arr|cac|ltv|acv)\b[:\s]*[-−]\s*\d/i;
const AMOUNT_RANGE = /\d\s*[kmb]?\s*(?:-|\u2013|\u2014|to)\s*[$\u20b9\u20ac\u00a3]?\s*\d/i;
function checkValue(schema: SchemaNode, holder: Record<string, unknown> | unknown[], key: string | number, path: string, problems: string[]): void {
  const box = holder as Record<string | number, unknown>;
  const value = box[key];
  if (value === undefined || value === null) return;
  // The segment check returns a confirmation prompt and withholds the
  // corresponding sums unless each attestation is literally true.
  if (schema.type === "boolean" && path.startsWith("confirmed.")) return;
  if ((schema.type === "string" && typeof value !== "string") ||
      (schema.type === "boolean" && typeof value !== "boolean") ||
      (schema.type === "array" && !Array.isArray(value)) ||
      (schema.type === "object" && (typeof value !== "object" || Array.isArray(value)))) {
    // These fields already have dedicated refusals in generateScalePaidCheck
    // and generateSegmentCheck. Preserve their wording and result envelopes.
    if (path === "as_of" || /^segments(?:\[\d+\](?:\.name)?)?$/.test(path)) return;
    problems.push(`${path} must be ${schema.type === "string" ? "text" : schema.type === "boolean" ? "true or false" : schema.type === "array" ? "a list" : "an object"}`);
    return;
  }
  if (schema.properties && typeof value === "object" && !Array.isArray(value)) {
    for (const [k, p] of Object.entries(schema.properties)) checkValue(p, value as Record<string, unknown>, k, path ? `${path}.${k}` : k, problems);
    return;
  }
  if (schema.items && Array.isArray(value)) {
    value.forEach((_, i) => checkValue(schema.items as SchemaNode, value, i, `${path}[${i}]`, problems));
    return;
  }
  if (Array.isArray(schema.enum) && typeof value === "string" && !schema.enum.includes(value)) {
    problems.push(`${path} must be one of: ${schema.enum.join(", ")}`);
    return;
  }
  if (schema.type !== "number" && schema.type !== "integer") return;
  let v = value;
  if (typeof v === "string") {
    const n = v.trim() === "" ? NaN : Number(v.replace(/,/g, "").trim());
    if (!Number.isFinite(n)) { problems.push(`${path} must be a number, written with digits only (for example 220000)`); return; }
    box[key] = n;
    v = n;
  }
  if (typeof v !== "number" || !Number.isFinite(v)) { problems.push(`${path} must be a number`); return; }
  if (typeof schema.minimum === "number" && v < schema.minimum) problems.push(`${path} must be ${schema.minimum} or more`);
  if (typeof schema.exclusiveMinimum === "number" && v <= schema.exclusiveMinimum) problems.push(`${path} must be more than ${schema.exclusiveMinimum}`);
  if (typeof schema.maximum === "number" && v > schema.maximum) problems.push(`${path} must be ${schema.maximum} or less`);
}

const MONEY_TEXT: Record<string, string[]> = { partner_architect: ["your_deal_size"] };
const METRIC_TEXT: Record<string, string[]> = { pmf_scorecard: ["current_metrics"] };
const ONE_AMOUNT: Record<string, string[]> = { partner_architect: ["your_deal_size"] };

function checkRequiredInputs(
  name: string,
  args: Record<string, unknown> | undefined
): string | null {
  const tool = tools.find((t) => t.name === name);
  if (!tool) {
    return `Unknown tool: ${escapeText(String(name))}. Available tools: ${tools.map((t) => t.name).join(", ")}.`;
  }
  // Only the top level is shared. The tools validate individual rows in
  // order, after checking the date and other prerequisites.
  const { required = [], properties = {} } = tool.inputSchema as SchemaNode & { required?: string[] };
  // Run 16 R16-10 (rule B52): a required text (a string with no fixed list of choices) that is empty or only whitespace counts as missing.
  const blankText = (key: string) => typeof args?.[key] === "string" && (args[key] as string).trim() === "" && properties[key]?.type === "string" && !Array.isArray(properties[key]?.enum);
  const missing = required.filter((key) => args?.[key] === undefined || args?.[key] === null || blankText(key));
  if (missing.length > 0) {
    return `Missing required input for ${readerLabel(name)}: ${missing.map(readerLabel).join(", ")}. Provide ${missing.length === 1 ? "it" : "them"} and call the tool again.`;
  }
  // Decision N2 (run 6) and run 7: schema limits at any depth, choices, money text and single amounts.
  const problems: string[] = [];
  if (args) {
    if (name === "scale_paid_check") {
      if (!Array.isArray(args.customers) || args.customers.length < 1) {
        problems.push("customers must be an array of 1 to 2000 items");
      }
    }
    // Bypass checkValue on customers and metrics for scale_paid_check so row-level and metric-level checks in spec sections 2 and 10 handle bad rows without rejecting the whole call.
    for (const [k, p] of Object.entries(properties)) {
      if (name === "scale_paid_check" && (k === "customers" || (k === "metrics" && Array.isArray(args[k])))) continue;
      checkValue(p, args, k, k, problems);
    }
  }
  for (const key of MONEY_TEXT[name] ?? []) {
    const raw = args?.[key];
    if (typeof raw === "string" && NEGATIVE_AMOUNT.test(raw)) problems.push(`${key} must not contain a negative amount`);
  }
  for (const key of METRIC_TEXT[name] ?? []) {
    const raw = args?.[key];
    if (typeof raw === "string" && NEGATIVE_MONEY.test(raw)) problems.push(`${key} must not contain a negative amount of money`);
  }
  for (const key of ONE_AMOUNT[name] ?? []) {
    const raw = args?.[key];
    if (typeof raw === "string" && AMOUNT_RANGE.test(raw)) problems.push(`${key} must be one amount, not a range (for example $75,000)`);
  }
  if (problems.length > 0) {
    return `Invalid input for ${readerLabel(name)}: ${problems.map(readerIssue).join("; ")}.`;
  }
  return null;
}

// A single currency symbol is a complete unit. For that value only, use
// the evidence guard's closed choice treatment, as punctuation alone
// would otherwise be classified as a blank answer.
function checkEvidence(name: string, args: Record<string, unknown> | undefined) {
  const schema = listedTools.find(t => t.name === name)?.inputSchema;
  const unit = typeof args?.currency === "string" ? args.currency.trim() : "";
  if (!/^\p{Sc}$/u.test(unit)) return guardInputs(args, schema);
  return guardInputs(args, {
    ...schema, properties: { ...schema?.properties, currency: { type: "string", enum: [unit] } }
  });
}

export function createServer(): Server {
  const server = new Server(
    {
      name: SERVER_NAME,
      version: SERVER_VERSION,
    },
    {
      capabilities: {
        tools: {},
      },
    }
  );

  attachWidgets(server);

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    return { tools: [...listedTools, ...(BUILD_PROFILE.profile === "wave" ? waveTools : []), ...(BUILD_PROFILE.profile === "wave" ? reserveTools() : [])] };
  });

  // Call tool handler
  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    if (BUILD_PROFILE.profile === "wave" && isReserveTool(request.params.name)) return callReserveTool(request.params.name,request.params.arguments);
    if (BUILD_PROFILE.profile === "wave" && isWaveTool(request.params.name)) return callWaveTool(request.params.name, request.params.arguments);
    const { name } = request.params;
    // Bypass sectorChoiceNotice, withReadingGuide and holdBuyerCopy for scale_paid_check so customers/metrics arrays are not rewritten by copy wrappers and spec section 13 text order holds; keep guardInputs and softwareAdvice. Region does not affect this calculation.
    if (name === "scale_paid_check") {
      let typed = cleanDeep(request.params.arguments);
      const inputEvidence = checkEvidence(name, typed);
      typed = inputEvidence.args as typeof typed;
      const problem = checkRequiredInputs(name, typed as Record<string, unknown> | undefined);
      if (problem || inputEvidence.stop) {
        return {
          content: [{ type: "text", text: (problem || "Missing required input. Supply the missing evidence before continuing.") + (inputEvidence.notice ? "\n\n" + inputEvidence.notice : "") }],
          isError: true,
        };
      }
      const advice = softwareAdvice(typed);
      if (advice) return { content: [{ type: "text", text: advice }] };
      try {
        const spcResult = generateScalePaidCheck(escapeDeep(typed) as unknown as Parameters<typeof generateScalePaidCheck>[0], { useExampleLines: false });
        return {
          content: [{ type: "text", text: inputEvidence.notice + (inputEvidence.notice ? "\n\n" : "") + spcResult.text }],
          structuredContent: spcResult.structuredContent,
          ...(spcResult.isError ? { isError: true } : {}),
        };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return {
          content: [{ type: "text", text: `Scale Paid Check: ${errorMessage}` }],
          isError: true,
        };
      }
    }
    // Segment and Seat Cut Check follows the Scale Paid Check path: the answer is exact sums in a fixed reading order, so the
    // copy wrappers stay off it; the input guard, the required input check, the software policy and escaping stay on.
    if (name === "segment_and_seat_cut_check") {
      let typed = cleanDeep(request.params.arguments);
      const inputEvidence = checkEvidence(name, typed);
      typed = inputEvidence.args as typeof typed;
      const problem = checkRequiredInputs(name, typed as Record<string, unknown> | undefined);
      if (problem || inputEvidence.stop) {
        return {
          content: [{ type: "text", text: (problem || "Missing required input. Supply the missing evidence before continuing.") + (inputEvidence.notice ? "\n\n" + inputEvidence.notice : "") }],
          isError: true,
        };
      }
      const advice = softwareAdvice(typed);
      if (advice) return { content: [{ type: "text", text: advice }] };
      try {
        const result = generateSegmentCheck(escapeDeep(typed) as unknown as SegmentCheckInput);
        return {
          content: [{ type: "text", text: inputEvidence.notice + (inputEvidence.notice ? "\n\n" : "") + result.text }],
          structuredContent: result.structuredContent,
          ...(result.isError ? { isError: true } : {}),
        };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        return { content: [{ type: "text", text: `Segment and Seat Cut Check: ${errorMessage}` }], isError: true };
      }
    }
    // Run 20 (D086): the one place where a tools/call reaches a tool, on both the hosted path (netlify/functions/mcp.mjs and
    // api.mjs) and the stdio path (src/index.ts), because all use this server.
    // Run 40S (D6, safe by design): the input checks read the text as typed (hidden characters removed); then every text is escaped once, so nothing the caller typed can form markup in any answer. The words stay (src/escape-inputs.ts).
    let typed = cleanDeep(request.params.arguments);
    const offeredPersona = (typed as Record<string, unknown> | undefined)?.target_persona;
    const inputEvidence = guardInputs(typed, listedTools.find(t => t.name === name)?.inputSchema);
    typed = inputEvidence.args as typeof typed;
    // An explicitly unknown interview persona starts with a role question.
    // An omitted or blank required answer still uses the required input check.
    const establishPersona = name === 'customer_interview_kit' && typeof offeredPersona === 'string' && !!offeredPersona.trim() && !(typed as Record<string, unknown>)?.target_persona;
    const problem = checkRequiredInputs(name, establishPersona ? {...typed as Record<string, unknown>, target_persona: 'Respondent role to establish'} : typed as Record<string, unknown> | undefined);
    const args = escapeDeep(typed);
    if (problem || (inputEvidence.stop && !establishPersona)) {
      return { content: [{ type: "text", text: (problem || 'Missing required input. Supply the missing evidence before continuing.') + (inputEvidence.notice ? '\n\n' + inputEvidence.notice : '') }], isError: true };
    }

    const advice = softwareAdvice(typed);
    if (advice) return { content: [{ type: 'text', text: advice }] };


    try {
      let result: string;

      switch (name) {
        case "pmf_scorecard":
          result = generatePMFScorecard(args as Parameters<typeof generatePMFScorecard>[0]);
          break;
        case "launch_commander":
          result = generateLaunchCommander(args as Parameters<typeof generateLaunchCommander>[0]);
          break;
        case "customer_interview_kit":
          result = generateCustomerInterviewKit(args as Parameters<typeof generateCustomerInterviewKit>[0]);
          break;
        case "retention_playbook":
          result = generateRetentionPlaybook(args as Parameters<typeof generateRetentionPlaybook>[0]);
          break;
        case "partner_architect":
          result = generatePartnerArchitect(args as Parameters<typeof generatePartnerArchitect>[0]);
          break;
        case "crisis_planner":
          result = generateCrisisPlanner(args as Parameters<typeof generateCrisisPlanner>[0]);
          break;
        case "competitive_intel":
          result = generateCompetitiveIntel(args as Parameters<typeof generateCompetitiveIntel>[0]);
          break;
        case "craft_gtm_analyzer":
          result = generateCRAFTAnalyzer(args as Parameters<typeof generateCRAFTAnalyzer>[0]);
          break;
        case "scale_paid_check":
          result = generateScalePaidCheck(args as unknown as Parameters<typeof generateScalePaidCheck>[0]).text;
          break;
        default:
          throw new Error(`Unknown tool: ${escapeText(String(name))}`);
      }

      result = sectorChoiceNotice(name, (args || {}) as Record<string,unknown>, text=>{const r=explainSector({seller:[text]});const chosen=String((args as any)?.your_sector||(args as any)?.industry||'').replace(/_/g,'-');const cv=VERTICALS.find(v=>v.id===chosen);if(cv&&cv.match.test(text))return {id:chosen,name:cv.name,source:'seller'};return {id:r.vertical?.id,name:r.vertical?.name,source:r.source}}) + result;
      result = pricingLines(String(name), result);

      return {
        content: [
          {
            type: "text",
            text: inputEvidence.notice + (inputEvidence.notice ? '\n\n' : '') + withReadingGuide(name, holdBuyerCopy(name, args, result), args as Record<string,unknown>) + regionNotes(typed),
          },
        ],
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      return {
        content: [
          {
            type: "text",
            text: `Error executing ${escapeText(String(name))}: ${errorMessage}`,
          },
        ],
        isError: true,
      };
    }
  });

  // Attach the results view after the safety, reader and widget wrappers.
  // The widget domain follows the same build switch as the existing widget layer.
  attachHelixResults(server, BUILD_PROFILE.domainEnabled && WIDGET_ORIGIN ? WIDGET_ORIGIN : undefined);
  return server;
}
