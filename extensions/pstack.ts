import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@oh-my-pi/pi-coding-agent";

const key = "local.pstack.enabled";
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
      ctx.ui.notify("Pstack " + (enabled(ctx) ? "ON" : "OFF"), "info");
    }
  });
  pi.on("before_agent_start", (event, ctx) => {
    if (ctx.agent.kind === "sub" || !enabled(ctx)) return;
    try {
      return { systemPrompt: [...event.systemPrompt, instructions()] };
    } catch (error) {
      ctx.ui.notify("Pstack unavailable: " + String(error), "error");
    }
  });
}
