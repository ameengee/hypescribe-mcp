#!/usr/bin/env node
// Refresh skills/ from the app, which serves the canonical text (lib/mcp/skill.ts, lib/agent-docs/setup-skill.ts).
import { writeFileSync } from "node:fs";
const APP = process.env.HYPESCRIBE_APP || "https://app.hypescribe.com";
for (const [dir, path] of [["hypescribe-transcription", "/.well-known/skills/hypescribe/SKILL.md"], ["hypescribe-setup", "/.well-known/skills/hypescribe-setup/SKILL.md"]]) {
  const res = await fetch(APP + path);
  if (!res.ok) throw new Error(`${path}: ${res.status}`);
  writeFileSync(`skills/${dir}/SKILL.md`, await res.text());
  console.log(`skills/${dir}/SKILL.md updated`);
}
