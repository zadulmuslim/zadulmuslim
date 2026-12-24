// Applies pending D1 migrations to the production database during a Cloudflare
// Workers Builds run (WORKERS_CI=1). Locally this does nothing.
import { execSync } from "node:child_process";

if (!process.env.WORKERS_CI) {
  console.log("ci-migrate: not in Workers Builds, skipping remote migrations");
  process.exit(0);
}
for (const db of ["DB", "HADITH_DB"]) {
  try {
    execSync(`npx wrangler d1 migrations apply ${db} --remote`, { stdio: ["inherit", "inherit", "pipe"], env: { ...process.env, CI: "true" } });
  } catch (e) {
    const msg = String(e.stderr ?? "") + String(e.message ?? "");
    process.stderr.write(msg);
    // D1's daily row-read limit blocks even the migrations check. A code-only
    // release must still deploy then; migrations run on the next build.
    if (/7500|row read limit/i.test(msg)) {
      console.warn(`ci-migrate: D1 daily read limit reached, skipping ${db} migrations this build`);
      continue;
    }
    throw e;
  }
}
