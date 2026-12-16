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
const pkg = require.resolve("mcp-remote/package.json");
const bin = require(pkg).bin;
const entry = join(dirname(pkg), typeof bin === "string" ? bin : bin["mcp-remote"]);

const args = [entry, url, "--transport", "http-only"];
if (process.env.HYPESCRIBE_AGENT_KEY) args.push("--header", `Authorization:Bearer ${process.env.HYPESCRIBE_AGENT_KEY}`);

const child = spawn(process.execPath, args, { stdio: "inherit" });
child.on("exit", (code, signal) => (signal ? process.kill(process.pid, signal) : process.exit(code ?? 0)));
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, () => child.kill(s));
