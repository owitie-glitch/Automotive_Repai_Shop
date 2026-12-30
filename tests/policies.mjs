import { PGlite } from "@electric-sql/pglite";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const db = new PGlite();
await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
create schema storage; create schema auth;
create table auth.users(invited_at timestamptz, raw_app_meta_data jsonb, raw_user_meta_data jsonb);
create function auth.jwt() returns jsonb language sql stable as $$ select current_setting('test.claims',true)::jsonb $$;
grant usage on schema auth to anon,authenticated;
create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text);
alter table storage.objects enable row level security;`);
await db.exec(
  readFileSync("supabase/migrations/202612260001_workshop.sql", "utf8"),
);
await db.exec(
  readFileSync("supabase/migrations/202612270001_invoices.sql", "utf8"),
);
await db.exec(
  readFileSync("supabase/migrations/202612270002_quotations.sql", "utf8"),
);
await db.exec(
  readFileSync(
    "supabase/migrations/202612270003_staff_registration.sql",
    "utf8",
  ),
);
await assert.rejects(db.exec("insert into auth.users default values"), {
  code: "42501",
});
await assert.rejects(
  db.exec(
    `insert into auth.users(raw_user_meta_data) values('{"workshop_role":"admin"}')`,
  ),
  { code: "42501" },
);
await db.exec(`insert into auth.users(invited_at) values(now());
  insert into auth.users(raw_app_meta_data) values('{"workshop_role":"staff"}')`);
console.log("Registration restricted to staff provisioning and invitations");
// Exercise storage policies in the isolated database. Mock the API roles'
// table grants so that object visibility is decided by the row policies.
assert.deepEqual(
  (
    await db.query(`select id, public, file_size_limit, allowed_mime_types
    from storage.buckets order by id`)
  ).rows,
  ["gallery", "requests"].map((id) => ({
    id,
    public: id === "gallery",
    file_size_limit: 1500000,
    allowed_mime_types: ["image/jpeg"],
  })),
);
await db.exec(`
  grant usage on schema storage to anon, authenticated;
  grant select, insert, update, delete on storage.objects to anon, authenticated;
  insert into storage.objects(bucket_id) values ('requests'), ('gallery');
`);
const visibleBuckets = async () =>
  (
    await db.query("select bucket_id from storage.objects order by bucket_id")
  ).rows.map((row) => row.bucket_id);
const publish = "insert into storage.objects(bucket_id) values ('gallery')";
for (const role of ["anon", "authenticated"]) {
  await db.exec("set role " + role);
  assert.deepEqual(await visibleBuckets(), []);
  await assert.rejects(db.exec(publish), { code: "42501" });
  await assert.rejects(db.exec("select * from intake_limits"), {
    code: "42501",
  });
  await assert.rejects(db.exec("select allow_intake('test')"), {
    code: "42501",
  });
}
await db.exec(`set test.claims='{"app_metadata":{"workshop_role":"staff"}}'`);
assert.deepEqual(await visibleBuckets(), ["requests"]);
await assert.rejects(db.exec(publish), { code: "42501" });
await db.exec(`set test.claims='{"app_metadata":{"workshop_role":"admin"}}'`);
assert.deepEqual(await visibleBuckets(), ["gallery", "requests"]);
await db.exec(publish);
assert.equal(
  (await db.query("delete from storage.objects returning bucket_id")).rows
    .length,
  2,
);
assert.deepEqual(await visibleBuckets(), ["requests"]);
await db.exec(`reset role; set test.claims='{}'`);
console.log(
  "Storage configuration, photo access, gallery management and limiter permissions passed",
);
const issue = `insert into invoices(id,issued,due,bill) values(gen_random_uuid(),'2030-01-01','2030-01-02',
'{"shop":{"name":"Workshop","phone":"","address":"","email":""},"customer":"Test","phone":"","email":"","vehicle":"","registration":"","notes":"","items":[{"description":"Service","price":12500,"quantity":2}],"discount":0,"taxRate":0}') returning number`;
const quote = issue.replace("into invoices", "into quotations");
const insert =
  'insert into requests(kind,details) values(\'booking\',\'{"date":"2030-01-01","time":"10:00"}\')';
await db.exec("set role service_role;" + insert);
await assert.rejects(db.exec(insert), { code: "23505" });
for (let i = 1; i <= 21; i++)
  assert.equal(
    (await db.query("select allow_intake('ip') ok")).rows[0].ok,
    i <= 20,
  );
await db.exec("set role anon");
await assert.rejects(db.exec("select * from quotations"), { code: "42501" });
await assert.rejects(db.exec(quote), { code: "42501" });
await assert.rejects(db.exec("select * from invoices"), { code: "42501" });
await assert.rejects(db.exec(issue), { code: "42501" });
await assert.rejects(db.exec("select * from requests"), { code: "42501" });
await assert.rejects(db.exec(insert), { code: "42501" });
assert.deepEqual(
  (await db.query("select occupied('2030-01-01') times")).rows[0].times,
  ["10:00"],
);
await db.exec("set role authenticated");
assert.equal((await db.query("select * from requests")).rows.length, 0);
await db.exec(`set test.claims='{"app_metadata":{"workshop_role":"staff"}}';`);
assert.equal(
  (await db.query("update requests set status='Cancelled' returning id")).rows
    .length,
  1,
);
const admin = "insert into workshop values(1,'{}')";
await assert.rejects(db.exec(admin), { code: "42501" });
await db.exec(
  `set test.claims='{"app_metadata":{"workshop_role":"admin"}}';` + admin,
);
await assert.rejects(db.exec(issue.replace('"quantity":2', '"quantity":-1')), {
  code: "23514",
});
await assert.rejects(db.exec(quote.replace("2030-01-02", "2029-12-31")), {
  code: "23514",
});
await assert.rejects(db.exec(quote.replace('"price":12500', '"price":-1')), {
  code: "23514",
});
const quotation = (await db.query(quote)).rows[0];
assert.ok(quotation.number > 0);
assert.equal((await db.query("select * from invoices")).rows.length, 0);
assert.equal(
  (await db.query("select status from quotations")).rows[0].status,
  "Issued",
);
await assert.rejects(db.exec("delete from quotations"), { code: "42501" });
await assert.rejects(db.exec("update quotations set due='2030-02-01'"), {
  code: "42501",
});
const bill = (await db.query(issue)).rows[0];
assert.ok(bill.number > 0);
await db.exec(`set test.claims='{"app_metadata":{"workshop_role":"staff"}}';`);
assert.equal((await db.query("select * from invoices")).rows.length, 0);
await assert.rejects(db.exec(issue), { code: "42501" });
assert.equal((await db.query("select * from quotations")).rows.length, 0);
await assert.rejects(db.exec(quote), { code: "42501" });
console.log(
  "Quotation permissions, date and item validation, and invoice isolation passed",
);
assert.equal(
  (await db.query("update invoices set status='Paid' returning id")).rows
    .length,
  0,
);
await db.exec(`set test.claims='{"app_metadata":{"workshop_role":"admin"}}';`);
assert.equal(
  (await db.query("update invoices set status='Paid' returning id")).rows
    .length,
  1,
);
assert.equal(
  (await db.query("update invoices set status='Void' returning id")).rows
    .length,
  0,
);
await assert.rejects(db.exec("update invoices set bill='{}'"), {
  code: "42501",
});
await assert.rejects(db.exec("delete from invoices"), { code: "42501" });
console.log("Invoice permissions, validation and final statuses passed");
await db.exec("set role service_role;" + insert);
console.log(
  "Migration, duplicate booking guard, cancellation, role policies and limiter passed",
);
await db.close();
