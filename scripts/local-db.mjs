import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";
const root = path.resolve(".data/postgres");
const pg = new EmbeddedPostgres({
  databaseDir: root,
  user: "vcraft",
  password: "vcraft_dev",
  port: 15432,
  persistent: true,
  authMethod: "scram-sha-256",
  initdbFlags: ["--encoding=UTF8", "--locale=C"],
  postgresFlags: ["-h", "127.0.0.1"],
});
if (!fs.existsSync(path.join(root, "PG_VERSION"))) await pg.initialise();
await pg.start();
const client = pg.getPgClient();
await client.connect();
if (
  !(await client.query("SELECT 1 FROM pg_database WHERE datname='vcraft'"))
    .rowCount
)
  await client.query("CREATE DATABASE vcraft");
await client.end();
console.log(
  "PostgreSQL ready on 127.0.0.1:15432; persistent data in .data/postgres",
);
const close = async () => {
  await pg.stop();
  process.exit(0);
};
process.on("SIGINT", close);
process.on("SIGTERM", close);
setInterval(() => {}, 60000);
