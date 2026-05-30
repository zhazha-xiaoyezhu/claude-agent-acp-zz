#!/usr/bin/env node

import { resolveSettings } from "@anthropic-ai/claude-agent-sdk";
import { claudeCliPath, runAcp } from "./acp-agent.js";

const HELP_TEXT = `Usage: claude-agent-acp-zz [options]

ACP-compatible coding agent powered by the Claude Agent SDK.

Options:
  -h, --help                     Show this help message and exit
      --cli [args...]            Run the bundled Claude CLI instead of the ACP server
      --claude-command <cmd>     Override the Claude command used for auth/CLI launches
      --claude-command=<cmd>     Same as --claude-command <cmd>
      --hide-claude-auth         Hide Claude auth methods from ACP initialization

Environment:
  CLAUDE_CODE_EXECUTABLE         Override the Claude native executable path
  CLAUDE_CONFIG_DIR              Override the Claude config directory
`;

function stripClaudeCommandArgs(argv: string[]): { args: string[]; command?: string } {
  const stripped: string[] = [];
  let command: string | undefined;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--claude-command") {
      command = argv[i + 1]?.trim() || command;
      i += 1;
      continue;
    }
    if (arg.startsWith("--claude-command=")) {
      command = arg.slice("--claude-command=".length).trim() || command;
      continue;
    }
    stripped.push(arg);
  }
  return { args: stripped, command };
}

if (process.argv.includes("--help") || process.argv.includes("-h")) {
  process.stdout.write(HELP_TEXT);
  process.exit(0);
}

const parsed = stripClaudeCommandArgs(process.argv.slice(2));
if (parsed.command) {
  process.env.CLAUDE_CODE_EXECUTABLE = parsed.command;
}

if (process.argv.includes("--cli")) {
  const { spawn } = await import("node:child_process");
  const args = parsed.args.filter((arg) => arg !== "--cli");
  const child = spawn(await claudeCliPath(), args, { stdio: "inherit" });

  const signals =
    process.platform === "win32"
      ? (["SIGINT", "SIGTERM"] as const)
      : (["SIGINT", "SIGTERM", "SIGHUP"] as const);
  for (const sig of signals) {
    process.on(sig, () => {
      if (!child.killed) child.kill(sig);
    });
  }

  child.on("exit", (code, signal) => {
    if (signal && process.platform !== "win32") {
      // Remove our listener so re-raising actually terminates instead of
      // re-entering the no-op handler, which would let us exit with code 0
      // instead of the signal's conventional 128+N.
      process.removeAllListeners(signal);
      process.kill(process.pid, signal);
    } else {
      process.exit(code ?? 1);
    }
  });
  child.on("error", (err) => {
    console.error(err);
    process.exit(1);
  });
} else {
  // Apply env vars from the managed-policy tier before any SDK call so the
  // SDK subprocess inherits them. Going through resolveSettings (vs. a raw
  // read of managed-settings.json) also picks up MDM sources on macOS and
  // HKLM/HKCU on Windows.
  const policy = await resolveSettings({ settingSources: [] });
  for (const [key, value] of Object.entries(policy.effective.env ?? {})) {
    process.env[key] = value;
  }

  // stdout is used to send messages to the client
  // we redirect everything else to stderr to make sure it doesn't interfere with ACP
  console.log = console.error;
  console.info = console.error;
  console.warn = console.error;
  console.debug = console.error;

  process.on("unhandledRejection", (reason, promise) => {
    console.error("Unhandled Rejection at:", promise, "reason:", reason);
  });

  const { connection, agent } = runAcp();

  async function shutdown() {
    await agent.dispose().catch((err) => {
      console.error("Error during cleanup:", err);
    });
    process.exit(0);
  }

  // Exit cleanly when the ACP connection closes (e.g. stdin EOF, transport
  // error). Without this, `process.stdin.resume()` keeps the event loop
  // alive indefinitely, causing orphan process accumulation in oneshot mode.
  connection.closed.then(shutdown);

  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);

  // Keep process alive while connection is open
  process.stdin.resume();
}
