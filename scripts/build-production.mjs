import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";

// Route collection evaluates the server auth module before Compose supplies
// runtime secrets. This process-only value is never written to the image ENV.
const result = spawnSync(
  process.execPath,
  ["node_modules/next/dist/bin/next", "build"],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      BETTER_AUTH_SECRET:
        process.env.BETTER_AUTH_SECRET || randomBytes(48).toString("hex"),
    },
  },
);
if (result.error) throw result.error;
process.exit(result.status ?? 1);
