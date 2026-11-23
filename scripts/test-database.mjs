import "dotenv/config";
import { randomUUID } from "node:crypto";
import { mkdir, rm } from "node:fs/promises";
import { spawn, spawnSync } from "node:child_process";
import { createServer } from "node:net";
import { openSync, closeSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";

// Each invocation owns its schema and storage directory, including failed tests.
const url = new URL(process.env.DATABASE_URL);
if (
  !["localhost", "127.0.0.1", "db"].includes(url.hostname) ||
  process.env.NODE_ENV === "production"
) {
  throw new Error(
    "Run the integration tests against a local development PostgreSQL instance.",
  );
}
const schema = "vcraft_test_" + randomUUID().replaceAll("-", "");
const storageDir = path.resolve(".data", schema);
const admin = new PrismaClient();
url.searchParams.set("schema", schema);
const e2e = process.argv[2] === "browser";
const port = await new Promise((resolve) => {
  const probe = createServer().listen(0, "127.0.0.1", () => {
    const number = probe.address().port;
    probe.close(() => resolve(number));
  });
});
const env = {
  ...process.env,
  DATABASE_URL: url.href,
  STORAGE_DIR: storageDir,
  DEMO_SEED: "true",
  APP_URL: "http://localhost:" + port,
  BETTER_AUTH_URL: "http://localhost:" + port,
  VCRAFT_TEST_PORT: String(port),
  VCRAFT_TEST_BUILD: String(port),
  VCRAFT_TEST_SERVER_MANAGED: "true",
};
let server;
let serverLog;
function run(script, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script, ...args], {
      env,
      stdio: "inherit",
    });
    child.once("error", reject);
    child.once("exit", (code) =>
      code === 0
        ? resolve()
        : reject(new Error("Command failed with exit code " + code)),
    );
  });
}
try {
  await mkdir(storageDir, { recursive: true });
  await run("node_modules/prisma/build/index.js", ["migrate", "deploy"]);
  await run("node_modules/tsx/dist/cli.mjs", ["prisma/seed.ts"]);
  if (e2e) {
    await mkdir("test-results", { recursive: true });
    serverLog = openSync(".tools-test-server.log", "a");
    server = spawn(
      process.execPath,
      [
        "node_modules/next/dist/bin/next",
        "dev",
        "-p",
        String(port),
        "-H",
        "127.0.0.1",
      ],
      { env, stdio: ["ignore", serverLog, serverLog], windowsHide: true },
    );
    server.unref();
    let ready = false;
    for (let attempt = 0; attempt < 120; attempt++) {
      try {
        const response = await fetch(env.APP_URL, {
          signal: AbortSignal.timeout(2000),
        });
        if (response.ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
    if (!ready) throw new Error("Test server did not become ready.");
    await run("node_modules/@playwright/test/cli.js", [
      "test",
      ...process.argv.slice(3),
    ]);
  } else
    await run("node_modules/vitest/vitest.mjs", [
      "run",
      ...process.argv.slice(3),
    ]);
} finally {
  if (server?.pid) {
    if (process.platform === "win32") {
      const stopped=spawnSync("taskkill", ["/PID", String(server.pid), "/T", "/F"], {
        stdio: "ignore",
        windowsHide: true,
      });
      if(stopped.status!==0)server.kill("SIGTERM");
    } else server.kill("SIGTERM");
  }
  if (serverLog) closeSync(serverLog);
  await admin.$executeRawUnsafe(
    'DROP SCHEMA IF EXISTS "' + schema + '" CASCADE',
  );
  await admin.$disconnect();
  await rm(storageDir, { recursive: true, force: true });
}
