import { spawn, type ChildProcess } from "node:child_process";
import { createServer } from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

function getFreePort(): Promise<number> {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.unref();
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Não foi possível obter uma porta livre."));
        return;
      }
      const { port } = address;
      server.close((err) => {
        if (err) reject(err);
        else resolve(port);
      });
    });
  });
}

async function waitForServer(
  url: string,
  proc: ChildProcess,
  timeoutMs = 15_000,
) {
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    if (proc.exitCode !== null) {
      throw new Error(
        `Servidor Next.js encerrou prematuramente (código ${proc.exitCode}).`,
      );
    }
    try {
      const response = await fetch(url);
      if (response.status > 0) {
        return;
      }
    } catch {
      // Server still starting
    }
    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  throw new Error(`Tempo esgotado aguardando servidor em ${url}.`);
}

function stopServer(proc: ChildProcess): Promise<void> {
  if (proc.exitCode !== null || proc.killed) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    const forceKillTimer = setTimeout(() => {
      proc.kill("SIGKILL");
    }, 3000);

    proc.once("close", () => {
      clearTimeout(forceKillTimer);
      resolve();
    });

    proc.kill("SIGTERM");
  });
}

describe("Servidor de produção", () => {
  let serverProcess: ChildProcess;
  let baseUrl: string;

  beforeAll(async () => {
    const port = await getFreePort();
    baseUrl = `http://127.0.0.1:${port}`;
    const nextBin = path.resolve(process.cwd(), "node_modules/.bin/next");

    serverProcess = spawn(
      nextBin,
      ["start", "-p", String(port), "-H", "127.0.0.1"],
      {
        stdio: "ignore",
        env: { ...process.env, NODE_ENV: "production" },
      },
    );

    await waitForServer(baseUrl, serverProcess);
  });

  afterAll(async () => {
    if (serverProcess) {
      await stopServer(serverProcess);
    }
  });

  it("retorna 200 e exibe 'Em Construção' na página inicial", async () => {
    const response = await fetch(`${baseUrl}/`);
    const html = await response.text();

    expect(response.status).toBe(200);
    expect(html).toMatch(/em construção/i);
  });

  it("retorna 404 para um endereço que não existe", async () => {
    const response = await fetch(`${baseUrl}/rota-que-nao-existe`);

    expect(response.status).toBe(404);
  });
});
