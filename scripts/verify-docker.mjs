import { request } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";

const origin = "http://localhost:3100";
const compose = [
  "compose",
  "-p",
  "vcraft-verify",
  "-f",
  "compose.yaml",
  "-f",
  "compose.verify.yaml",
];
const context = await request.newContext({
  baseURL: origin,
  extraHTTPHeaders: { Origin: origin },
});
const anonymous = await request.newContext({ baseURL: origin });
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");
async function json(path, data) {
  const response = await context.post(path, { data });
  if (!response.ok())
    throw Error(
      path + " returned " + response.status() + ": " + (await response.text()),
    );
  return response.json();
}
const result = {
  origin,
  status: "running",
  startedAt: new Date().toISOString(),
};
const evidenceDirectory = ".tools/phase4-docker";
async function saveResult() {
  await fs.mkdir(evidenceDirectory, { recursive: true });
  await fs.writeFile(
    evidenceDirectory + "/persistence.json",
    JSON.stringify(result, null, 2),
  );
}
async function png(response, label) {
  if (
    !response.ok() ||
    !response.headers()["content-type"]?.includes("image/png")
  )
    throw Error(label + " did not return a PNG successfully");
  const bytes = await response.body();
  if (
    !bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
  )
    throw Error(label + " has an invalid PNG signature");
  return bytes;
}
try {
  await saveResult();
  await json("/api/auth/sign-in/email", {
    email: "buyer@vcraft.local",
    password: "GomViet2026!",
  });
  const upload = await context.post("/api/v1/uploads", {
    multipart: {
      private: "true",
      files: {
        name: "persistence.webp",
        mimeType: "image/webp",
        buffer: await fs.readFile("public/images/cup.webp"),
      },
    },
  });
  if (!upload.ok()) throw Error(await upload.text());
  const asset = (await upload.json()).data[0];
  const mediaPath = "/api/v1/media/" + asset.id;
  const before = await context.get(mediaPath);
  if (!before.ok()) throw Error("Upload could not be read");
  const qrPath = "/api/v1/qr/batch-0?download";
  const qrBefore = await anonymous.get(qrPath);
  result.mediaHash = hash(await before.body());
  result.qrHash = hash(await png(qrBefore, "Public QR before restart"));
  result.assetId = asset.id;
  const publicBefore = await anonymous.get("/api/v1/batch/bat-trang-demo-1");
  if (!publicBefore.ok())
    throw Error("Anonymous public provenance is unavailable before restart");
  if ((await anonymous.get(mediaPath)).status() !== 403)
    throw Error("Private upload is readable without a session");
  execFileSync("docker", [...compose, "restart", "db"], { stdio: "inherit" });
  for (let attempt = 0; attempt < 60; attempt++) {
    const state = execFileSync(
      "docker",
      ["inspect", "--format", "{{.State.Health.Status}}", "vcraft-verify-db-1"],
      { encoding: "utf8" },
    ).trim();
    if (state === "healthy") break;
    if (attempt === 59) throw Error("Database did not become healthy");
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  execFileSync("docker", [...compose, "restart", "app"], { stdio: "inherit" });
  let ready = false;
  for (let attempt = 0; attempt < 120; attempt++) {
    try {
      if ((await context.get("/api/v1/workspace", { timeout: 2000 })).ok()) {
        ready = true;
        break;
      }
    } catch {}
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  if (!ready) throw Error("Database session did not survive restart");
  const after = await context.get(mediaPath);
  const qrAfter = await anonymous.get(qrPath);
  if (!after.ok() || hash(await after.body()) !== result.mediaHash)
    throw Error("Upload changed or disappeared after restart");
  if (hash(await png(qrAfter, "Public QR after restart")) !== result.qrHash)
    throw Error("QR changed after restart");
  const batch = await anonymous.get("/api/v1/batch/bat-trang-demo-1");
  if (!batch.ok()) throw Error("Public provenance did not survive restart");
  if ((await anonymous.get(mediaPath)).status() !== 403)
    throw Error("Private upload became public after restart");
  result.sessionPersisted = true;
  result.mediaPersisted = true;
  result.qrStable = true;
  result.provenancePersisted = true;
  result.privateMediaProtected = true;
  result.publicAccessVerified = true;
  result.status = "passed";
  result.completedAt = new Date().toISOString();
  await fs.mkdir(".tools", { recursive: true });
  await fs.writeFile(
    ".tools/docker-persistence.json",
    JSON.stringify(result, null, 2),
  );
  await saveResult();
  console.log(result);
} catch (error) {
  result.status = "failed";
  result.error = error.message;
  result.completedAt = new Date().toISOString();
  await saveResult();
  throw error;
} finally {
  await context.dispose();
  await anonymous.dispose();
}
