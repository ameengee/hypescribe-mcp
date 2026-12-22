# HypeScribe MCP

[![npm](https://img.shields.io/npm/v/hypescribe-mcp)](https://www.npmjs.com/package/hypescribe-mcp) [![skills.sh](https://skills.sh/b/hypescribe/hypescribe-mcp)](https://skills.sh/hypescribe/hypescribe-mcp)

[HypeScribe](https://www.hypescribe.com) turns audio and video into searchable transcripts with AI summaries and action items. This repository is how AI agents and coding assistants connect to it.

HypeScribe's MCP server is **hosted**. There is nothing to run:

```
https://app.hypescribe.com/mcp
```

Streamable HTTP, OAuth 2.1 with PKCE (your client opens a browser once to sign in). Scopes: `transcripts:read`, `transcripts:write`.

## Connect

| Client | How |
|---|---|
| Claude (claude.ai, desktop) | Settings → Connectors → Add custom connector → `https://app.hypescribe.com/mcp` |
| ChatGPT | Settings → Connectors → Create → `https://app.hypescribe.com/mcp` |
| Claude Code | `claude mcp add --transport http hypescribe https://app.hypescribe.com/mcp` |
| Codex CLI | `codex mcp add hypescribe --url https://app.hypescribe.com/mcp` |
| Cursor, VS Code, others | Add a remote (HTTP) MCP server with the URL above |
| Clients that only run local commands | `npx -y hypescribe-mcp` (a stdio bridge to the hosted server, in this package) |

Full, per-client instructions: [setup skill](skills/hypescribe-setup/SKILL.md), or point your agent at <https://app.hypescribe.com/llms.txt>.

## CLI

`hypescribe-mcp` (also installed as `hypescribe`) is the official HypeScribe command-line tool for agents: it runs the MCP server over stdio and handles the sign-in.

```
npx -y hypescribe-mcp            # start the stdio MCP server
npx -y hypescribe-mcp --help     # usage, environment variables, client config
npx -y hypescribe-mcp --version
```

`HYPESCRIBE_AGENT_KEY=hsk_...` uses an agent key instead of the browser sign-in.

## What the tools do

`transcribe_url` (YouTube, Zoom, Google Drive and 12 more platforms), `create_upload` + `start_transcription` (local files), `get_transcription_status`, `search`, `fetch`, `list_transcripts`, `list_folders`. How they fit together: [usage skill](skills/hypescribe-transcription/SKILL.md).

The same operations are a REST API, described at <https://app.hypescribe.com/openapi.json>.

## What is in this repository

| Path | What |
|---|---|
| `server.json` | Entry for the official MCP Registry (`com.hypescribe/mcp`) |
| `bin/hypescribe-mcp.js` | `npx hypescribe-mcp`: stdio bridge (wraps `mcp-remote`) |
| `skills/` | Agent Skills: connecting to HypeScribe, and using its tools (synced from the app: `node scripts/sync-skills.mjs`) |
| `plugin.json`, `mcp.json` | Agent Plugins package: the skills plus the hosted server |
| `AGENTS.md` | Instructions for coding agents |

Pricing: transcription uses the account's credits, the same as in the web app. Free plan: 3 files a month. See <https://www.hypescribe.com/pricing.md>.

Support: support@hypescribe.com
