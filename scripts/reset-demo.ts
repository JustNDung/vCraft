import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { spawnSync } from "node:child_process";
if (
  process.env.NODE_ENV === "production" ||
  process.env.DEMO_SEED !== "true" ||
  !process.argv.includes("--confirm-reset")
)
  throw new Error(
    "Requires development, DEMO_SEED=true, and --confirm-reset. This erases the configured database.",
  );
const url = new URL(process.env.DATABASE_URL!);
if (
  !["localhost", "127.0.0.1", "db"].includes(url.hostname) ||
  url.pathname !== "/vcraft"
)
  throw new Error("Reset allowed only for local vcraft database.");
async function reset() {
  const db = new PrismaClient();
  await db.$transaction(async (tx) => {
    await tx.$executeRawUnsafe("DROP SCHEMA public CASCADE");
    await tx.$executeRawUnsafe("CREATE SCHEMA public");
  });
  await db.$disconnect();
  const cli = process.platform === "win32" ? "npx.cmd" : "npx";
  const result = spawnSync(cli, ["prisma", "migrate", "deploy"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (result.status !== 0) process.exit(result.status || 1);
  await import("../prisma/seed");
}
reset().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
