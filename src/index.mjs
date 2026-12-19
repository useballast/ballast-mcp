import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  ErrorCode,
  McpError,
} from "@modelcontextprotocol/sdk/types.js";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(__dirname, "..", "package.json"), "utf8"));
// Offline copy of the core tools, shown only when Ballast can't be reached (no key, no network).
// The live list always comes from https://ballast.to/api/mcp.
const fallbackTools = JSON.parse(readFileSync(join(__dirname, "tools.json"), "utf8"));

const PROTOCOL_VERSION = "2025-06-18";

/** Reads a Streamable HTTP answer: plain JSON, or SSE with the JSON-RPC message in `data:` lines. */
export function readRpcAnswer(body, contentType = "") {
  if (!contentType.includes("text/event-stream")) return JSON.parse(body);
  let last;
  for (const block of body.split(/\r?\n\r?\n/)) {
    const data = block
      .split(/\r?\n/)
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).replace(/^ /, ""))
      .join("\n");
    if (data) last = JSON.parse(data);
  }
  if (!last) throw new Error("Empty answer from Ballast.");
  return last;
}

export function createServer(options = {}) {
  const endpoint = options.endpoint || process.env.BALLAST_MCP_URL || "https://ballast.to/api/mcp";
  const apiKey = options.apiKey || process.env.BALLAST_API_KEY;
  const toolset = options.toolset || process.env.BALLAST_TOOLSET || "core";

  async function remote(method, params) {
    if (!apiKey) {
      throw new McpError(
        ErrorCode.InvalidRequest,
        "BALLAST_API_KEY is not configured. Set the BALLAST_API_KEY environment variable or pass --key. Create a key in Ballast under Settings > API keys."
      );
    }
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json, text/event-stream",
        "MCP-Protocol-Version": PROTOCOL_VERSION,
        Authorization: `Bearer ${apiKey}`,
        "x-ballast-toolset": toolset,
        "User-Agent": `ballast-mcp/${pkg.version}`,
      },
      body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method, params }),
    });
    const text = await response.text();
    let answer;
    try {
      answer = readRpcAnswer(text, response.headers.get("content-type") ?? "");
    } catch {
      throw new Error(`Ballast answered HTTP ${response.status}: ${text.slice(0, 300)}`);
    }
    if (answer.error) throw new Error(answer.error.message || JSON.stringify(answer.error));
    if (!response.ok) throw new Error(`Ballast answered HTTP ${response.status}.`);
    return answer.result;
  }

  const server = new Server({ name: "ballast-mcp", version: pkg.version }, { capabilities: { tools: {} } });

  server.setRequestHandler(ListToolsRequestSchema, async () => {
    if (apiKey) {
      try {
        return await remote("tools/list", {});
      } catch {
        // Fall through to the offline list so the client still starts.
      }
    }
    return {
      tools: fallbackTools.map((t) => ({
        name: t.name,
        description: t.description,
        inputSchema: { type: "object", ...t.inputSchema },
        ...(t.annotations ? { annotations: t.annotations } : {}),
      })),
    };
  });

  server.setRequestHandler(CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
      const result = await remote("tools/call", { name, arguments: args ?? {} });
      if (result && Array.isArray(result.content)) return result;
      return {
        content: [{ type: "text", text: typeof result === "string" ? result : JSON.stringify(result, null, 2) }],
      };
    } catch (err) {
      if (err instanceof McpError) throw err;
      return {
        content: [{ type: "text", text: `Failed to run ${name}: ${err instanceof Error ? err.message : String(err)}` }],
        isError: true,
      };
    }
  });

  return server;
}

function argValue(flag) {
  const inline = process.argv.find((a) => a.startsWith(`${flag}=`));
  if (inline) return inline.slice(flag.length + 1);
  const i = process.argv.indexOf(flag);
  return i !== -1 ? process.argv[i + 1] : undefined;
}

export async function runStdio() {
  const apiKey = process.env.BALLAST_API_KEY || argValue("--key");
  const toolset = argValue("--toolset");
  const server = createServer({ apiKey, toolset });
  await server.connect(new StdioServerTransport());
}
