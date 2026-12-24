import { widgetTextSchema } from "./widget-text-schema.js";
import { composeResources } from "./resource-handlers.js";
import { WIDGET_ORIGIN } from "./widget-origin.js";
import { BUILD_PROFILE } from './build-profile.js';
import { McpError, ErrorCode, } from "@modelcontextprotocol/sdk/types.js";
import { widgetPayload } from "./widget-model.js";
import { WIDGET_HTML } from "./widget-document.js";
import { WIDGETS } from "./widget-registry.js";
import { LEGACY_PANEL_ADDRESSES } from "./legacy-panel-addresses.js";
// Wave answers carry plainText and sections for WIDGET_HTML. The shared view
// expects helixResults, so keep these tools on their existing renderer.
const uri = (name) => `ui://helix/${name}/v1.html`;
const panelNames = new Map(Object.keys(WIDGETS).map(name => [uri(name), name]));
for (const alias of LEGACY_PANEL_ADDRESSES)
    panelNames.set(alias.uri, alias.name);
function panelName(address) {
    const exact = panelNames.get(address);
    if (exact)
        return exact;
    // Draft Wave 3 builds used a source hash. Match the raw URI without normalizing paths.
    const match = /^ui:\/\/helix-wave3-[0-9a-f]{12}\/([^/]+)\.html$/.exec(address);
    return match && Object.hasOwn(WIDGETS, match[1]) ? match[1] : undefined;
}
function attachWaveTools(server) {
    const register = server.setRequestHandler.bind(server);
    server.setRequestHandler = ((schema, handler) => register(schema, async (request, extra) => {
        const result = await handler(request, extra);
        if (request.method === "tools/list")
            return {
                ...result,
                tools: result.tools.map((t) => Object.hasOwn(WIDGETS, t.name)
                    ? {
                        ...t,
                        outputSchema: widgetTextSchema(t.outputSchema),
                        _meta: {
                            ...t._meta,
                            ui: {
                                ...t._meta?.ui,
                                resourceUri: uri(t.name),
                                visibility: ["model"],
                            },
                            "openai/outputTemplate": uri(t.name),
                        },
                    }
                    : t),
            };
        if (request.method === "tools/call" &&
            !result.isError &&
            Object.hasOwn(WIDGETS, request.params.name)) {
            const text = result.content
                ?.filter((c) => c.type === "text")
                .map((c) => c.text)
                .join("\n");
            if (typeof text === "string") {
                const display = { ...result.structuredContent, ...widgetPayload(request.params.name, WIDGETS[request.params.name], text) };
                const facts = { plainText: text };
                if (BUILD_PROFILE.payload === 'full')
                    return { ...result, structuredContent: display };
                // Rich display data stays in the component; every host also gets the full text.
                const { structuredContent, ...plain } = result;
                return { ...plain, structuredContent: facts, _meta: { ...result._meta, ...display } };
            }
        }
        return result;
    }));
}
// Only wave advertises these panels. Cached addresses must survive a profile change.
export function attachWidgets(server) {
    const wave = BUILD_PROFILE.profile === "wave";
    if (wave)
        attachWaveTools(server);
    server.registerCapabilities({ resources: {} });
    const listWidgets = async () => ({
        resources: wave ? Object.entries(WIDGETS).map(([name, title]) => ({
            uri: uri(name),
            name: title + " result",
            mimeType: "text/html;profile=mcp-app",
            description: "Result view with the complete source text.",
        })) : [],
    });
    const readWidget = async (request) => {
        const name = panelName(request.params.uri);
        if (!name)
            throw new McpError(ErrorCode.InvalidParams, "Unknown result resource");
        return {
            contents: [
                {
                    uri: request.params.uri,
                    mimeType: "text/html;profile=mcp-app",
                    text: WIDGET_HTML,
                    _meta: {
                        ui: {
                            prefersBorder: true,
                            ...(BUILD_PROFILE.domainEnabled && WIDGET_ORIGIN ? { domain: WIDGET_ORIGIN } : {}),
                            csp: { connectDomains: [], resourceDomains: [] },
                        },
                        "openai/widgetDescription": WIDGETS[name] + " result with source text and table views.",
                        "openai/widgetPrefersBorder": true,
                        ...(BUILD_PROFILE.domainEnabled && WIDGET_ORIGIN ? { "openai/widgetDomain": WIDGET_ORIGIN } : {}),
                        "openai/widgetCSP": { connect_domains: [], resource_domains: [] },
                        "openai/ui": { availableDisplayModes: ["inline", "fullscreen"] },
                    },
                },
            ],
        };
    };
    composeResources(server, listWidgets, readWidget);
}
//# sourceMappingURL=widget-layer.js.map