import { spawn, type ChildProcess } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createServer } from "node:net";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

function loadDevEnv(): Record<string, string> {
  const envPath = path.resolve(process.cwd(), ".env.development");
  if (!existsSync(envPath)) {
    return {};
  }

  const parsed: Record<string, string> = {};
  const lines = readFileSync(envPath, "utf8").split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }
    const separatorIndex = trimmed.indexOf("=");
    if (separatorIndex === -1) {
      continue;
    }
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    if (key) {
      parsed[key] = value;
    }
  }

  return parsed;
}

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
    const devEnv = loadDevEnv();

    serverProcess = spawn(
      nextBin,
      ["start", "-p", String(port), "-H", "127.0.0.1"],
      {
        stdio: "ignore",
        env: { ...devEnv, ...process.env, NODE_ENV: "production" },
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

  it("retorna 200, data/hora atual e status real do banco em /api/v1/status", async () => {
    const response = await fetch(`${baseUrl}/api/v1/status`);
    const body = (await response.json()) as {
      updated_at: string;
      dependencies: {
        database: {
          version: string;
          max_connections: number;
          opened_connections: number;
        };
      };
    };
    const parsedDate = new Date(body.updated_at);

    expect(response.status).toBe(200);
    expect(typeof body.updated_at).toBe("string");
    expect(parsedDate.toISOString()).toBe(body.updated_at);

    expect(body.dependencies.database.version).toMatch(/^19\.0/);
    expect(Number.isInteger(body.dependencies.database.max_connections)).toBe(
      true,
    );
    expect(body.dependencies.database.max_connections).toBeGreaterThan(0);
    expect(
      Number.isInteger(body.dependencies.database.opened_connections),
    ).toBe(true);
    expect(
      body.dependencies.database.opened_connections,
    ).toBeGreaterThanOrEqual(1);
    expect(body.dependencies.database.opened_connections).toBeLessThanOrEqual(
      body.dependencies.database.max_connections,
    );
  });

  it("retorna 200 ao consultar /api/v1/status", async () => {
    const response = await fetch(`${baseUrl}/api/v1/status`);

    expect(response.status).toBe(200);
  });
});
