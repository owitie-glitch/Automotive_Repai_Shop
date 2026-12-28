import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

const db = new PGlite();
try {
  await db.exec(`create schema auth;
    create function auth.jwt() returns jsonb language sql stable as $$
      select current_setting('test.claims',true)::jsonb
    $$;`);
  await db.exec(
    readFileSync("supabase/migrations/202612280001_temporary_access.sql", "utf8"),
  );
  const now = Math.floor(Date.now() / 1000);
  for (const role of ["admin", "staff"]) {
    for (const [expiry, expected] of [
      [undefined, role],
      [now + 600, role],
      [now, null],
      [now - 600, null],
      [null, null],
      [String(now + 600), null],
      [true, null],
      [1e15, null],
    ]) {
      const claims = {
        app_metadata: { workshop_role: role, workshop_expires_at: expiry },
        user_metadata: { workshop_role: "admin", workshop_expires_at: now + 600 },
      };
      await db.query("select set_config('test.claims',$1,false)", [
        JSON.stringify(claims),
      ]);
      const result = await db.query("select public.workshop_role() as role");
      assert.equal(result.rows[0].role, expected);
    }
  }
  console.log("Permanent, temporary, expired and invalid workshop access verified");
} finally {
  await db.close();
}
