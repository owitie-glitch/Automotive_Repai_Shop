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
    readFileSync(
      "supabase/migrations/202612280001_temporary_access.sql",
      "utf8",
    ),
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
        user_metadata: {
          workshop_role: "admin",
          workshop_expires_at: now + 600,
        },
      };
      await db.query("select set_config('test.claims',$1,false)", [
        JSON.stringify(claims),
      ]);
      const result = await db.query("select public.workshop_role() as role");
      assert.equal(result.rows[0].role, expected);
    }
  }
  console.log(
    "Permanent, temporary, expired and invalid workshop access verified",
  );
  await db.exec(`create role anon; create role authenticated;
    create table auth.users (
      id serial primary key, invited_at timestamptz,
      raw_app_meta_data jsonb, raw_user_meta_data jsonb
    );`);
  for (const file of [
    "202612270003_staff_registration",
    "202612280002_staff_provisioning",
  ]) {
    await db.exec(readFileSync(`supabase/migrations/${file}.sql`, "utf8"));
  }
  await assert.rejects(db.exec("insert into auth.users default values"), {
    code: "42501",
  });
  await assert.rejects(
    db.exec(`insert into auth.users(raw_user_meta_data)
      values ('{"workshop_role":"admin"}')`),
    { code: "42501" },
  );
  await db.exec(`begin;
    insert into auth.users(id) values (10), (11);
    update auth.users set raw_app_meta_data='{"workshop_role":"admin"}' where id=10;
    update auth.users set invited_at=now() where id=11;
    commit;`);
  assert.equal((await db.query("select * from auth.users")).rows.length, 2);
  console.log("Validated staff provisioning and rejection of public signups");
} finally {
  await db.close();
}
