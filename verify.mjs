import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
const base = "http://127.0.0.1:3000/api";
let cookie = "";
async function send(action, data = {}, status = 200) {
  const r = await fetch(base, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify({ ...data, action }),
  });
  const body = await r.json();
  if (status) assert.equal(r.status, status, JSON.stringify(body));
  if (r.headers.has("set-cookie"))
    cookie = r.headers.get("set-cookie").split(";")[0];
  return { status: r.status, ...body };
}
const user = {
  name: "Sample",
  email: randomUUID() + "@example.org",
  password: randomUUID(),
};
const q = {
  room: 4,
  start: "2099-02-01",
  end: "2099-02-03",
  adults: 2,
  count: 1,
  children: 0,
};
await send("register", user);
await send("edit", {}, 403);
await send("quote", { ...q, end: q.start }, 400);
const bill = await send("quote", q);
assert.equal(bill.total, 207000);
const payment = {
  ...bill,
  fullName: user.name,
  email: user.email,
  phone: "01234567890",
  country: "Bangladesh",
  requests: "",
  outcome: "approved",
  key: randomUUID(),
};
await send("pay", { ...payment, outcome: "declined" }, 402);
await send("pay", { ...payment, total: 1 }, 409);
const results = await Promise.all([
  send("pay", payment, 0),
  send("pay", { ...payment, key: randomUUID() }, 0),
]);
assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
const ref = results.find((x) => x.status === 200).ref;
await send("quote", { ...q, start: q.end, end: "2099-02-04" });
await send("logout");
await send("cancel", { ref }, 403);
await send("login", user);
assert.equal((await send("state")).history[0].ref, ref);
await send("cancel", { ref });
await send("quote", q);
await send("logout");
console.log(
  "Passed: auth, permissions, dates, pricing, decline, overlap race, adjacent stay, cancellation, history",
);
