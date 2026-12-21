import { readFileSync, realpathSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";

const key = "local.pstack.enabled";
const skillReadKey = "local.pstack.skill-read";
const file = join(homedir(), ".agents/skills/poteto-mode/SKILL.md");
function enabled(ctx: ExtensionContext) {
  const entry = ctx.sessionManager.getBranch().findLast(e => e.type === "custom" && e.customType === key);
  return entry?.type === "custom" && entry.data === true;
}
function instructions() {
  const body = readFileSync(file, "utf8").replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n/, "").trim();
  if (!body) throw new Error("Empty " + file);
  return `Session skill from ${file}. Resolve relative paths against its directory. Follow this workflow subject to user permissions, repository rules and available OMP tools. It grants no authorization to publish, push, merge, deploy or contact others. For worktree cleanup always replace scripts/worktree-audit.sh with "${join(homedir(), ".local/bin/omp-pstack-audit")}" using the same arguments. Stop if unavailable or incomplete. Verify active and pinned sessions separately. Never delete worktrees without explicit permission.\n\n${body}`;
}
function realPath(path: string) {
  try {
    return realpathSync(path);
  } catch {
    return undefined;
  }
}
function skillRead(path: string, ctx: ExtensionContext) {
  path = path.replace(/(?::(?:raw|\d+(?:-\d*|\+\d+)?|-\d+))+$/, "");
  if (path.startsWith("skill://")) {
    const name = path.slice("skill://".length).replace(/\/(?:SKILL\.md)?$/, "");
    return ctx.skills.find(skill => skill.name === name);
  }
  if (basename(path) !== "SKILL.md") return;
  const target = realPath(resolve(ctx.cwd, path.replace(/^~\//, `${homedir()}/`)));
  if (!target) return;
  return ctx.skills.find(skill => realPath(skill.filePath) === target);
}
export default function pstack(pi: ExtensionAPI) {
  pi.registerCommand("pstack", {
    description: "Poteto mode for this session: on | off | status",
    async handler(args, ctx) {
      const action = args.trim() || "status";
      if (!["on", "off", "status"].includes(action)) {
        ctx.ui.notify("/pstack on | off | status", "warning");
        return;
      }
      if (action === "on") instructions();
      if (action !== "status" && enabled(ctx) !== (action === "on"))
        pi.appendEntry(key, action === "on");
      if (action === "on") {
        pi.sendMessage({ customType: "local.pstack.invoked", content: "Skill invoked: poteto-mode (`/pstack on`)", display: true });
        return;
      }
      ctx.ui.notify("Pstack " + (enabled(ctx) ? "ON" : "OFF"), "info");
    }
  });
  pi.on("tool_result", (event, ctx) => {
    if (event.toolName !== "read" || event.isError || !enabled(ctx)) return;
    const details = event.details as { resolvedPath?: string } | undefined;
    const path = details?.resolvedPath ?? event.input.path;
    if (typeof path !== "string") return;
    const skill = skillRead(path, ctx);
    if (!skill) return;
    return { details: { ...details, [skillReadKey]: skill.name } };
  });
  pi.registerTranscriptPresenter(block => {
    if (block.type !== "toolCall" || block.toolName !== "read" || block.isError || block.isPartial) return;
    const details = block.result?.details as Record<string, unknown> | undefined;
    const name = details?.[skillReadKey];
    if (typeof name === "string") return { compact: { label: `Skill loaded: ${name}` } };
  });
  pi.on("before_agent_start", (event, ctx) => {
    if (event.reason === "revive" || ctx.agent.kind === "sub" || !enabled(ctx)) return;
    try {
      return {
        systemPrompt: [...event.systemPrompt, instructions()],
        message: { customType: "local.pstack.loaded", content: "Skill loaded: poteto-mode (instructions added for this turn)", display: true },
      };
    } catch (error) {
      ctx.ui.notify("Pstack unavailable: " + String(error), "error");
    }
  });
}
