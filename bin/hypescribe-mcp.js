#!/usr/bin/env node
/**
 * HypeScribe over stdio, for MCP clients that only launch local servers.
 *
 * HypeScribe's MCP server is hosted (https://app.hypescribe.com/mcp, Streamable HTTP, OAuth 2.1).
 * Clients that speak remote MCP should connect to that URL directly. This bridge is for the
 * ones that can only run a command: it starts mcp-remote, which runs the OAuth sign-in in the
 * browser once, stores the token locally and relays stdio to the hosted server.
 *
 *   npx -y hypescribe-mcp                       # production
 *   HYPESCRIBE_MCP_URL=https://... npx hypescribe-mcp   # another deployment
 *   HYPESCRIBE_AGENT_KEY=hsk_... npx hypescribe-mcp     # an agent key instead of OAuth (see /auth.md)
 */
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

const url = process.env.HYPESCRIBE_MCP_URL || "https://app.hypescribe.com/mcp";
const require = createRequire(import.meta.url);

// --help / --version answer and exit. With no arguments (how every MCP client
// launches it) this is the stdio bridge, exactly as before.
const flag = process.argv[2];
if (flag === "--version" || flag === "-v") {
  console.log(require("../package.json").version);
  process.exit(0);
}
if (flag === "--help" || flag === "-h" || flag === "help") {
  console.log(`hypescribe-mcp ${require("../package.json").version} — the HypeScribe CLI for AI agents

Runs HypeScribe's MCP server over stdio: transcribe audio and video (files, or links
from YouTube, Zoom, Google Drive and 12 more platforms), then search and read the
transcripts, summaries and action items in your HypeScribe library.

Usage
  npx -y hypescribe-mcp            start the stdio MCP server (what MCP clients run)
  hypescribe-mcp --help            this text
  hypescribe-mcp --version         print the version

The first run opens your browser to sign in to HypeScribe (OAuth 2.1); the token is
stored locally and reused.

Environment
  HYPESCRIBE_AGENT_KEY   use an agent key (hsk_...) instead of the browser sign-in
  HYPESCRIBE_MCP_URL     another deployment (default ${"https://app.hypescribe.com/mcp"})

Client config (Claude Desktop, Cursor, ...)
  { "command": "npx", "args": ["-y", "hypescribe-mcp"] }

Clients that support remote MCP can skip this and add https://app.hypescribe.com/mcp.
Docs: https://app.hypescribe.com/developers   Source: https://github.com/Hypescribe/hypescribe-mcp`);
  process.exit(0);
}

const pkg = require.resolve("mcp-remote/package.json");
const bin = require(pkg).bin;
const entry = join(dirname(pkg), typeof bin === "string" ? bin : bin["mcp-remote"]);

const args = [entry, url, "--transport", "http-only"];
if (process.env.HYPESCRIBE_AGENT_KEY) args.push("--header", `Authorization:Bearer ${process.env.HYPESCRIBE_AGENT_KEY}`);

const child = spawn(process.execPath, args, { stdio: "inherit" });
child.on("exit", (code, signal) => (signal ? process.kill(process.pid, signal) : process.exit(code ?? 0)));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
