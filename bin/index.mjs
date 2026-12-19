#!/usr/bin/env node
import { runStdio } from "../src/index.mjs";

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  console.log(`
Ballast MCP Server
Model Context Protocol implementation for Ballast (https://ballast.to)

Usage:
  BALLAST_API_KEY=bl_... npx -y github:useballast/ballast-mcp
  npx -y github:useballast/ballast-mcp --key bl_... [--toolset full]

Clients that support remote servers can skip this and connect to
https://ballast.to/api/mcp directly.

Docs: https://ballast.to/docs/mcp
`);
  process.exit(0);
}

runStdio().catch((err) => {
  console.error("Fatal error running Ballast MCP server:", err);
  process.exit(1);
});
