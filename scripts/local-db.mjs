// Starts a real, persistent local Postgres instance for development — no
// Docker, no cloud signup. Data lives in .local-db/ (gitignored) and
// survives between runs. See "Running a live database locally" in the
// README for the full workflow.
import EmbeddedPostgres from "embedded-postgres";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const DB_DIR = path.join(ROOT, ".local-db", "pgdata");

const PORT = Number(process.env.LOCAL_DB_PORT) || 5433;
const USER = "kanzwan";
const PASSWORD = "kanzwan_local";
const DB_NAME = "kanzwan";
const CONNECTION_URL = `postgresql://${USER}:${PASSWORD}@127.0.0.1:${PORT}/${DB_NAME}`;

function isPortOpen(port, host = "127.0.0.1") {
  return new Promise((resolve) => {
    const socket = new net.Socket();
    socket.setTimeout(500);
    socket.once("connect", () => {
      socket.destroy();
      resolve(true);
    });
    socket.once("timeout", () => {
      socket.destroy();
      resolve(false);
    });
    socket.once("error", () => resolve(false));
    socket.connect(port, host);
  });
}

function printConnectionInfo() {
  console.log(`\nDATABASE_URL="${CONNECTION_URL}"`);
  console.log(`DIRECT_URL="${CONNECTION_URL}"`);
  console.log("\nPaste both into your .env, then in another terminal:");
  console.log("  npm run prisma:migrate");
  console.log("  npm run db:seed");
  console.log("  npm run dev");
}

async function main() {
  // Already running (this same command in another terminal, most likely) —
  // reuse it instead of failing with a confusing "port already in use" or
  // "lock file exists" error from Postgres itself.
  if (await isPortOpen(PORT)) {
    console.log(`A local Postgres instance is already listening on port ${PORT}.`);
    console.log("Reusing it — this is almost certainly `npm run db:local` already running elsewhere.");
    printConnectionInfo();
    console.log("\nThis terminal isn't managing that instance, so Ctrl+C here won't stop it.");
    await new Promise(() => {}); // idle so the command "runs" the same way either way
    return;
  }

  const pg = new EmbeddedPostgres({
    databaseDir: DB_DIR,
    user: USER,
    password: PASSWORD,
    port: PORT,
    persistent: true,
    // Every real Postgres host defaults to UTF8; force it here too so
    // non-ASCII data (the Arabic product/category names) doesn't break —
    // Windows' initdb otherwise falls back to the system codepage.
    initdbFlags: ["--encoding=UTF8", "--locale=C"],
    onLog: () => {},
    onError: (err) => console.error("[postgres]", err),
  });

  try {
    // Throws if a cluster already exists in databaseDir — expected on every
    // run after the first, since persistent:true keeps it around.
    await pg.initialise();
  } catch {
    // already initialised, nothing to do
  }

  try {
    await pg.start();
  } catch (err) {
    console.error(`\nCouldn't start Postgres on port ${PORT}.`);
    console.error(err?.message ?? err);
    console.error(
      `\nIf nothing else printed "already listening" above, something unrelated on your machine ` +
        `is using port ${PORT}. Pick another one with:\n  LOCAL_DB_PORT=5434 npm run db:local`
    );
    process.exitCode = 1;
    return;
  }

  await pg.createDatabase(DB_NAME).catch(() => {
    // already exists from a previous run — fine
  });

  printConnectionInfo();
  console.log("\nPostgres is running. Press Ctrl+C to stop it.");

  let shuttingDown = false;
  const shutdown = async () => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log("\nStopping Postgres...");
    await pg.stop();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await new Promise(() => {}); // stay alive until Ctrl+C
}

main().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
