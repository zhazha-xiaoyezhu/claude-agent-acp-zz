# claude-agent-acp-zz

[![npm](https://img.shields.io/npm/v/claude-agent-acp-zz)](https://www.npmjs.com/package/claude-agent-acp-zz)

Local patched build of `@agentclientprotocol/claude-agent-acp`, based on upstream `0.36.1`.

```bash
npm i -g claude-agent-acp-zz
claude-agent-acp-zz --help
```

Use [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview#branding-guidelines) from [ACP-compatible](https://agentclientprotocol.com) clients.

This tool implements an ACP agent by using the official [Claude Agent SDK](https://platform.claude.com/docs/en/agent-sdk/overview), supporting:

- Context @-mentions
- Images
- Tool calls (with permission requests)
- Following
- Edit review
- TODO lists
- Interactive (and background) terminals
- Custom [Slash commands](https://docs.anthropic.com/en/docs/claude-code/slash-commands)
- Client MCP servers

## Local Patches

- `--help` / `-h` for quick parameter discovery.
- `--claude-command <cmd>` and `--claude-command=<cmd>` to choose the underlying Claude CLI.
- `CLAUDE_AGENT_ACP_CLAUDE_COMMAND` for clients that cannot pass custom arguments.
- Windows `.cmd` / `.bat` command normalization to a sibling `.exe` when present.
- Propagation of `--claude-command` into ACP terminal-auth login commands.
- `PostToolUse` fallback handling when hook callbacks arrive before stream registration.

Learn more about the [Agent Client Protocol](https://agentclientprotocol.com/).

## Contribution Policy

This project does not require a Contributor License Agreement (CLA). Instead, contributions are accepted under the following terms:

> By contributing to this project, you agree that your contributions will be licensed under the [Apache License, Version 2.0](https://www.apache.org/licenses/LICENSE-2.0). You affirm that you have the legal right to submit your work, that you are not including code you do not have rights to, and that you understand contributions are made without requiring a Contributor License Agreement (CLA).
