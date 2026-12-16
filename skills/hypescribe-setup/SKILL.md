---
name: hypescribe-setup
description: Connect the AI client running on this machine — Claude Code, Codex CLI, Cursor, VS Code or another MCP client — to the user's HypeScribe transcript library. Use when the user asks to set up, connect, install or authorize HypeScribe, or when a HypeScribe tool call fails with 401.
---

# Connecting this client to HypeScribe

HypeScribe is the user's own library of transcripts, summaries and action
items. This skill gets the MCP server added to whichever client you are running
in, authorized against the user's account, and verified — then hands over to
the usage skill.

Server URL, on this origin: `https://app.hypescribe.com/mcp`

Use that exact URL. HypeScribe answers on several origins (production, the
Russian market, dev, per-branch stands) and a credential is bound to the one it
was issued on.

## Step 1 — is it already connected?

Ask the client before changing anything. `claude mcp get hypescribe`,
`codex mcp list`, or the equivalent. If the server is listed and its tools
load, there is nothing to do: say so and stop.

If it is listed but failing with 401, the credential is gone (revoked, expired,
or issued for another origin). Remove the entry and set it up again from
Step 2 — retrying the same call will keep failing.

## Step 2 — pick the way in

**If the client authorizes remote MCP servers itself** — Claude Code, Codex
CLI, Cursor, VS Code, ChatGPT, Claude — use that. It stores no long-lived
secret and refreshes on its own. Go to Step 3.

**If it can only send a fixed `Authorization` header**, or there is no browser
on this machine (SSH, CI, a container), mint a key: Step 4.

Do not do both. One credential per client.

## Step 3 — add the server, let the client sign in

### Claude Code

With OAuth (no key needed):

```bash
claude mcp add --transport http --scope user hypescribe https://app.hypescribe.com/mcp
claude mcp login hypescribe
```

With a key:

```bash
claude mcp add --transport http --scope user hypescribe https://app.hypescribe.com/mcp \
  --header "Authorization: Bearer $HYPESCRIBE_API_KEY"
```

Check: `claude mcp get hypescribe`

In an older Claude Code, or with no browser on the machine, "/mcp" inside a session and "claude mcp login hypescribe --no-browser" do the same job. The --header form stores the key in ~/.claude.json; in a project's .mcp.json write it as ${HYPESCRIBE_API_KEY} instead and Claude Code expands it at connect time.

### Codex CLI

With OAuth (no key needed):

```bash
codex mcp add hypescribe --url https://app.hypescribe.com/mcp
codex mcp login hypescribe
```

With a key:

```bash
codex mcp add hypescribe --url https://app.hypescribe.com/mcp

# then in ~/.codex/config.toml:
[mcp_servers.hypescribe]
url = "https://app.hypescribe.com/mcp"
bearer_token_env_var = "HYPESCRIBE_API_KEY"
```

Check: `codex mcp list`

### Cursor

With OAuth (no key needed):

```bash
# ~/.cursor/mcp.json
{
  "mcpServers": {
    "hypescribe": {
      "url": "https://app.hypescribe.com/mcp"
    }
  }
}
```

With a key:

```bash
# ~/.cursor/mcp.json
{
  "mcpServers": {
    "hypescribe": {
      "url": "https://app.hypescribe.com/mcp",
      "headers": { "Authorization": "Bearer <your key>" }
    }
  }
}
```

Check: `Cursor → Settings → MCP: the server shows its tools.`

Cursor signs in through the same browser flow when the entry has no headers; the install link on this page fills the file in for you.

### VS Code

With OAuth (no key needed):

```bash
code --add-mcp '{"name":"hypescribe","type":"http","url":"https://app.hypescribe.com/mcp"}'
```

With a key:

```bash
# .vscode/mcp.json
{
  "servers": {
    "hypescribe": {
      "type": "http",
      "url": "https://app.hypescribe.com/mcp",
      "headers": { "Authorization": "Bearer <your key>" }
    }
  }
}
```

Check: `Run “MCP: List Servers” from the command palette.`


The sign-in opens a HypeScribe screen in the user's browser. They approve it
there; you cannot approve it for them. Wait, then go to Step 5.

## Step 4 — mint a key instead

Full request and response shapes: `https://app.hypescribe.com/auth.md`. In short:

1. `POST https://app.hypescribe.com/api/mcp/keys/claim` with
   `{"client_name":"<tool> on <machine>"}`. You get back a `user_code`, a
   `verification_uri_complete` and a `claim_secret`.
2. Print the link and the code to the user and stop. They approve it in a
   browser while signed in to HypeScribe. The claim lasts
   10 minutes.
3. `POST https://app.hypescribe.com/api/mcp/keys/claim/poll` with `claim_id` and
   `claim_secret`, once every `interval` seconds, until the status stops
   being `pending`. On `approved` you get `api_key` — starting
   `hsk_`, shown exactly once.
4. Put it in `HYPESCRIBE_API_KEY` and configure the client with the key form
   above.

Never echo the key back into the conversation, write it into a tracked file, or
put it in a URL. If the user denies the request, stop — do not open a second
claim.

## Step 5 — prove it works

Reload the client's MCP servers, then call `list_transcripts` with
`limit: 1`, or `list_folders`. A JSON answer means the connection is real;
a 401 means the credential never arrived, and the fix is Step 2, not a retry.

Tell the user which account it connected as — the tools answer for exactly one
account and it is worth them knowing which.

## Step 5a — keep this skill (optional)

If the client you are in loads skills from disk, saving it means the next
session knows how to use HypeScribe without fetching anything:

```bash
mkdir -p ~/.claude/skills/hypescribe
curl -fsSL https://app.hypescribe.com/.well-known/skills/hypescribe/SKILL.md -o ~/.claude/skills/hypescribe/SKILL.md
```

That is Claude Code's location; other clients differ, and a client that reads
neither is no worse off — the same text is served over MCP as a resource.
Only do this if the user asked for HypeScribe to stay set up.

## Step 6 — hand over

From here the procedure for actually using HypeScribe (transcribing a file or a
link, waiting for a result, searching the library) is the usage skill:
`https://app.hypescribe.com/.well-known/skills/hypescribe/SKILL.md`, also served over MCP as
the resource `skill://hypescribe/transcription`.

## When something is wrong

**"Server not found" / no tools after adding it.** The client added it as a
local command instead of a remote server. Re-add it with the HTTP transport
flag shown above.

**401 straight after a successful sign-in.** The credential is for a different
origin than the URL configured. Both must be `https://app.hypescribe.com`.

**The approval link opens a sign-in page.** Expected — the user is not signed
in on that browser. They sign in, and the approval screen follows.

**Transcription tools refuse with a credits message.** Not an authentication
problem. Relay the message and the upgrade link, and stop.
