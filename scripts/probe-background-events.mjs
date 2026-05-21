import { spawn } from "node:child_process";
import { createWriteStream, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { ClientSideConnection, ndJsonStream } from "@agentclientprotocol/sdk";
import { nodeToWebReadable, nodeToWebWritable } from "../dist/utils.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, "..");
const logDir = resolve(root, "logs");
mkdirSync(logDir, { recursive: true });

const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const logPath = resolve(logDir, `background-events-${stamp}.ndjson`);
const log = createWriteStream(logPath, { flags: "a" });
let logClosed = false;

function write(event, data = {}) {
  if (logClosed) return;
  log.write(
    JSON.stringify({
      ts: new Date().toISOString(),
      event,
      ...data,
    }) + "\n",
  );
}

class ProbeClient {
  async requestPermission(params) {
    write("client.requestPermission", { params });
    const option = params.options.find((item) => item.kind === "allow_once") ?? params.options[0];
    return { outcome: { outcome: "selected", optionId: option.optionId } };
  }

  async sessionUpdate(params) {
    write("client.sessionUpdate", { params });
  }

  async extNotification(method, params) {
    write("client.extNotification", { method, params });
  }

  async writeTextFile(params) {
    write("client.writeTextFile", { params });
    return {};
  }

  async readTextFile(params) {
    write("client.readTextFile", { params });
    return { content: "" };
  }
}

const command = resolve(root, "bin", "claude-agent-acp-zz.cmd");
const child = spawn(command, [], {
  cwd: root,
  stdio: ["pipe", "pipe", "pipe"],
  shell: true,
  env: {
    ...process.env,
    CLAUDE_CODE_ENABLE_UNIFIED_READ_TOOL: "1",
  },
});

child.stderr.setEncoding("utf8");
child.stderr.on("data", (chunk) => write("agent.stderr", { text: chunk }));
child.on("exit", (code, signal) => write("agent.exit", { code, signal }));
child.on("error", (error) => write("agent.error", { message: error.message, stack: error.stack }));

let client;
const stream = ndJsonStream(nodeToWebWritable(child.stdin), nodeToWebReadable(child.stdout));
const connection = new ClientSideConnection((agent) => {
  client = new ProbeClient(agent);
  return client;
}, stream);

const defaultPromptText = [
  "请做一个无害的后台输出测试。",
  "请调用 Bash 工具运行一个会持续约 60 秒的命令，并把工具 timeout 设成 1000ms 左右，让它进入后台而不是等到结束。",
  "Windows PowerShell 命令可以使用：",
  "powershell -NoProfile -Command \"Write-Output 'ACP_BG_START'; Start-Sleep -Seconds 60; Write-Output 'ACP_BG_DONE'\"",
  "不要关闭窗口，不要杀进程，不要修改文件。",
  "关键要求：Bash 返回 backgroundTaskId 后，立刻结束本轮回答；不要等待 60 秒，不要 Read 输出文件，不要轮询后台任务。",
].join("\n");
const promptText = process.env.PROBE_PROMPT ?? defaultPromptText;

try {
  write("probe.start", { logPath, command });
  const initializeResponse = await connection.initialize({
    protocolVersion: 1,
    clientCapabilities: {
      fs: {
        readTextFile: true,
        writeTextFile: true,
      },
    },
  });
  write("connection.initialize.response", { response: initializeResponse });

  const newSessionResponse = await connection.newSession({
    cwd: root,
    mcpServers: [],
    _meta: {
      claudeCode: {
        emitRawSDKMessages: true,
      },
    },
  });
  write("connection.newSession.response", { response: newSessionResponse });

  const promptStartedAt = Date.now();
  const promptResponse = await connection.prompt({
    sessionId: newSessionResponse.sessionId,
    prompt: [{ type: "text", text: promptText }],
  });
  write("connection.prompt.response", {
    elapsedMs: Date.now() - promptStartedAt,
    response: promptResponse,
  });

  write("probe.waitForBackground", { waitMs: 90000 });
  await new Promise((resolveWait) => setTimeout(resolveWait, 90000));
  write("probe.doneWaiting");
} catch (error) {
  write("probe.error", { message: error.message, stack: error.stack });
  process.exitCode = 1;
} finally {
  child.kill();
  logClosed = true;
  log.end();
  console.log(logPath);
}
