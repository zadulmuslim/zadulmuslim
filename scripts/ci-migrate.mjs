// Applies pending D1 migrations to the production database during a Cloudflare
// Workers Builds run (WORKERS_CI=1). Locally this does nothing.
import { execSync } from "node:child_process";

if (!process.env.WORKERS_CI) {
  console.log("ci-migrate: not in Workers Builds, skipping remote migrations");
  process.exit(0);
}
execSync("npx wrangler d1 migrations apply DB --remote", { stdio: "inherit", env: { ...process.env, CI: "true" } });
