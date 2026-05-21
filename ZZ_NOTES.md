# claude-agent-acp-zz

Local patched build of upstream `claude-agent-acp`.

## Base

- Upstream base: `@agentclientprotocol/claude-agent-acp` `0.36.1`
- Local package name: `claude-agent-acp-zz`
- Local version: `0.36.1-zz.0`

## Entrypoint

```bat
D:\dev\ai\acptest\codexacptest\downloads\claude-code-candidates\claude-agent-acp-zz\bin\claude-agent-acp-zz.cmd
```

The package bin is:

```bat
claude-agent-acp-zz
```

## Local Patches

This build keeps the upstream Claude executable resolution by default. It does
not hardcode `myclaude-haha`.

It adds:

- `--help` / `-h` for quick parameter discovery.
- `--claude-command <cmd>` and `--claude-command=<cmd>` to choose the underlying Claude CLI.
- `CLAUDE_AGENT_ACP_CLAUDE_COMMAND` as the same override when a client cannot pass custom args.
- Windows `.cmd` / `.bat` override normalization to a sibling `.exe` when present, because direct `spawn()` of command scripts can fail with `EINVAL`.
- Propagation of `--claude-command` into ACP terminal-auth login commands.
- `PostToolUse` fallback handling when the hook arrives before the ACP stream has registered the tool callback.

## Verification

Run:

```bat
claude-agent-acp-zz --help
claude-agent-acp-zz --claude-command node --cli --version
```

The second command should print the local Node version. It verifies that
`--claude-command` selects the underlying command and is stripped before
forwarding args to that command.

## Test Notes

On Windows, the upstream `src/tests/acp-agent.test.ts` currently has path
separator assertions that expect POSIX `/` output. In this environment those
two assertions fail with `\` output. The focused `tools` and settings tests
pass, and TypeScript compilation succeeds.
