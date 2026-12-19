# Ballast MCP Server

[![Ballast - Cold Email MCP server – quality and maintenance score on Glama](https://glama.ai/mcp/servers/useballast/ballast-mcp/badges/score.svg)](https://glama.ai/mcp/servers/useballast/ballast-mcp)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

The official [Model Context Protocol](https://modelcontextprotocol.io) server for **[Ballast](https://ballast.to)**, cold email software priced by emails sent. Connect Claude, ChatGPT, Cursor or any MCP client to your Ballast workspace to check domains, build and launch campaigns, and read and answer replies.

- **Hosted server:** `https://ballast.to/api/mcp` (Streamable HTTP, OAuth or API key)
- **Setup guide for every client:** [ballast.to/docs/mcp](https://ballast.to/docs/mcp)
- **What it can do, with examples:** [ballast.to/cold-email-mcp-server](https://ballast.to/cold-email-mcp-server)
- **Listed in:** [Claude's connector directory](https://claude.ai/directory/ballast-to), [ChatGPT's app directory](https://chatgpt.com/plugins/plugin_asdk_app_6ae6083d11148191bf5984109fc0a569), the [official MCP Registry](https://registry.modelcontextprotocol.io/v0/servers?search=ballast) as `io.github.useballast/ballast-mcp`

This repository is a small stdio bridge to the hosted server, for clients that only run local servers. If your client supports remote servers, connect to the hosted URL directly and skip the install.

> **Note:** the npm package named `ballast-mcp` is not ours. It is an unrelated project. Install this server from GitHub as shown below, or use the hosted URL.

---

## Connect

You need a Ballast workspace. Create an API key in Ballast under **Settings > API keys** (it starts with `bl_`), or sign in with OAuth where your client supports it.

### Claude (claude.ai and Claude Desktop)

Add Ballast from [Claude's connector directory](https://claude.ai/directory/ballast-to), or add a custom connector with the URL `https://ballast.to/api/mcp`. You sign in to Ballast and pick a workspace. No API key needed.

### ChatGPT

Add the [Ballast app](https://chatgpt.com/plugins/plugin_asdk_app_6ae6083d11148191bf5984109fc0a569) and sign in to Ballast.

### Claude Code

```bash
claude mcp add --transport http ballast https://ballast.to/api/mcp --header "Authorization: Bearer bl_your_key"
```

### Cursor

In `~/.cursor/mcp.json` (or `.cursor/mcp.json` in a project):

```json
{
  "mcpServers": {
    "ballast": {
      "url": "https://ballast.to/api/mcp",
      "headers": { "Authorization": "Bearer bl_your_key" }
    }
  }
}
```

### Clients that only run local (stdio) servers

```json
{
  "mcpServers": {
    "ballast": {
      "command": "npx",
      "args": ["-y", "github:useballast/ballast-mcp"],
      "env": { "BALLAST_API_KEY": "bl_your_key" }
    }
  }
}
```

The bridge forwards every call to `https://ballast.to/api/mcp` with your key and reads the tool list from it, so it always has the current tools. Requires Node.js 18 or newer.

| Setting | Flag | Environment variable | Default |
| :--- | :--- | :--- | :--- |
| API key | `--key bl_...` | `BALLAST_API_KEY` | none |
| Toolset | `--toolset full` | `BALLAST_TOOLSET` | `core` |
| Server URL | | `BALLAST_MCP_URL` | `https://ballast.to/api/mcp` |

---

## Tools

The server loads the **core** toolset by default: 29 tools that cover a campaign from domain check to replies. Ask for the **full** toolset (`?toolset=full` on the URL, the header `x-ballast-toolset: full`, or `--toolset full` here) for every tool, including automations, the pipeline, lead finder, webhooks and settings. The full list is on [ballast.to/docs/mcp](https://ballast.to/docs/mcp).

| Area | Core tools |
| :--- | :--- |
| Workspace | `whoami`, `get_billing`, `get_overview` |
| Domains and mailboxes | `check_domain`, `list_domains`, `add_domain`, `list_mailboxes` |
| Leads | `import_leads`, `list_leads`, `list_lead_lists`, `add_suppressions` |
| Campaigns | `list_campaigns`, `create_campaign`, `get_campaign`, `update_campaign`, `set_sequence`, `write_sequence`, `add_leads_to_campaign`, `preview_campaign`, `get_launch_checklist`, `launch_campaign`, `pause_campaign`, `get_campaign_stats`, `get_campaign_analytics` |
| Replies | `get_inbox_filters`, `list_threads`, `get_thread`, `send_reply`, `label_thread` |

## Confirmations

Tools that send email, import leads or delete data run in two steps. The first call changes nothing: it returns a preview of what will happen (for example, how many leads a launch will email, from which mailboxes and when the first email goes out) and a `confirm_token`. Your assistant shows you the preview, and only a second call with that token, made after you agree, runs it. Tokens expire after 10 minutes and only work for the same tool, workspace and input.

## About Ballast

Ballast is cold email software with unlimited mailboxes and seats, warmup on every mailbox, a shared inbox for replies and inbox placement tests on every plan, from $29 a month for 20,000 emails. See [ballast.to/pricing](https://ballast.to/pricing).

## License

MIT © [Ballast](https://ballast.to)
