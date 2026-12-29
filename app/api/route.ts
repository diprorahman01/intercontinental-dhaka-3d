import { stripe, hosted, notifyGuest } from "./services";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { promisify } from "node:util";
const derive = promisify(scrypt);
import mongoose from "mongoose";
import { z } from "zod";
import { day, rooms } from "../data";
const id = () => randomBytes(24).toString("hex");
const digest = (x: string) => createHash("sha256").update(x).digest("hex");
const seed = () => ({
  v: 0,
  users: [],
  sessions: [],
  bookings: [],
  stock: rooms.map((name, i) => ({
    name,
    rate: [18000, 22500, 31000, 45000, 90000][i],
    units: [6, 5, 4, 3, 1][i],
    open: true,
  })),
});
// Single compare-and-swap boundary for a small demo property.
async function store() {
  if (process.env.MONGODB_URI) {
    if (mongoose.connection.readyState !== 1)
      await mongoose.connect(process.env.MONGODB_URI, {
        dbName: process.env.HOTEL_DB_NAME || "intercontinental_demo",
      });
    const collection = mongoose.connection.collection("demoHotels");
    await collection.createIndex({ key: 1 }, { unique: true });
    await collection.updateOne(
      { key: "dhaka" },
      { $setOnInsert: seed() },
      { upsert: true },
    );
    return {
      read: () => collection.findOne({ key: "dhaka" }),
      save: async (s: any) =>
        (
          await collection.updateOne(
            { key: "dhaka", v: s.v },
            { $set: { ...s, v: s.v + 1 } },
          )
        ).matchedCount === 1,
    };
  }
  check(
    !process.env.VERCEL,
    "Configure the dedicated demo database before booking.",
    503,
  );
  const db = new DatabaseSync("dhaka.sqlite");
  db.exec(
    "PRAGMA busy_timeout=5000; CREATE TABLE IF NOT EXISTS hotel (k INTEGER PRIMARY KEY, v INTEGER, data TEXT)",
  );
  db.prepare("INSERT OR IGNORE INTO hotel VALUES(1,0,?)").run(
    JSON.stringify(seed()),
  );
  return {
    read: () =>
      JSON.parse(db.prepare("SELECT data FROM hotel").get()!.data as string),
    save: (s: any) =>
      db
        .prepare("UPDATE hotel SET v=v+1,data=? WHERE v=?")
        .run(JSON.stringify({ ...s, v: s.v + 1 }), s.v).changes === 1,
    close: () => db.close(),
  };
}
const short = z.string().trim().min(1).max(100),
  idx = z.number().int().min(0).max(4),
  email = z.email().max(180);
const query = z.object({
  room: idx,
  start: z.iso.date(),
  end: z.iso.date(),
  adults: z.int().min(1).max(40),
  children: z.int().min(0).max(20),
  count: z.int().min(1).max(10),
});
function check(ok: unknown, msg: string, status = 400) {
  if (!ok) throw Object.assign(new Error(msg), { status });
}
const hits = new Map<string, number[]>();
export async function POST(req: NextRequest) {
  let db: Awaited<ReturnType<typeof store>> | undefined;
  try {
    check(
      req.headers.get("content-type")?.split(";")[0] === "application/json" &&
        (!req.headers.get("origin") ||
          new URL(req.headers.get("origin")!).host === req.headers.get("host")),
      "Invalid request",
      403,
    );
    const now = Date.now(),
      ip = req.headers.get("x-real-ip") || "local",
      recent = (hits.get(ip) || []).filter((x) => x > now - 60000);
    check(recent.length < 100, "Please wait a minute.", 429);
    if (hits.size > 1000)
      for (const [k, t] of hits)
        if (t[t.length - 1] < now - 60000) hits.delete(k);
    hits.set(ip, [...recent, now]);
    check(
      Number(req.headers.get("content-length") || 0) < 24000,
      "Request too large",
      413,
    );
    const raw = await req.text();
    check(raw.length < 12000, "Input too long");
    const signature = req.headers.get("stripe-signature");
    let signed: any;
    if (signature) {
      check(
        stripe && process.env.STRIPE_WEBHOOK_SECRET,
        "Webhook disabled",
        403,
      );
      try {
        signed = stripe!.webhooks.constructEvent(
          raw,
          signature,
          process.env.STRIPE_WEBHOOK_SECRET!,
        );
      } catch {
        return NextResponse.json(
          { error: "Signature rejected" },
          { status: 400 },
        );
      }
      if (signed.type !== "checkout.session.completed")
        return NextResponse.json({ received: true });
    }
    const b = signed
        ? { action: "verify", session: signed.data.object.id }
        : JSON.parse(raw),
      a = b.action,
      token = req.cookies.get("stay")?.value || "";
    if (a === "login" || a === "register") {
      const bucket = "account:" + ip;
      const prev = (hits.get(bucket) || []).filter((t) => t > now - 60000);
      check(
        prev.length < 12,
        "Too many account requests. Try again in a minute.",
        429,
      );
      hits.set(bucket, [...prev, now]);
    }
    let paid: any;
    if (a === "verify") {
      check(
        stripe &&
          typeof b.session === "string" &&
          /^cs_test_[a-zA-Z0-9]+$/.test(b.session),
        "Invalid checkout session.",
      );
      paid = await stripe!.checkout.sessions.retrieve(b.session);
      check(
        !paid.livemode &&
          paid.payment_status === "paid" &&
          paid.currency === "bdt",
        "Payment is incomplete.",
        409,
      );
    }
    let checkout: any;
    db = await store();
    for (let i = 0; i < 10; i++) {
      const s: any = await db.read();
      delete s._id;
      s.holds = (s.holds || []).filter((h: any) => h.until > now);
      const occupied = [...s.bookings, ...s.holds];
      s.sessions = s.sessions.filter((t: any) => t.until > now);
      const me = s.users.find(
        (u: any) =>
          u.id === s.sessions.find((t: any) => t.hash === digest(token))?.user,
      );
      const admin = !!me?.admin;
      const mine = s.bookings.filter(
        (x: any) => admin || (me && me.id === x.user),
      );
      const profile = ({ name, email, admin }: any) => ({ name, email, admin });
      let cookie: string | undefined,
        result: any = {},
        write = true;
      if (a === "state")
        return NextResponse.json({
          stock: s.stock,
          hosted: !!stripe,
          me: me && profile(me),
          history: mine.map(
            ({ key, session, user, ...visible }: any) => visible,
          ),
          guests: admin ? s.users.map(profile) : [],
        });
      else if (a === "verify") {
        const done = s.bookings.find((v: any) => v.session === paid.id);
        if (done) {
          const { key, session, user, ...receipt } = done;
          return NextResponse.json(signed ? { received: true } : receipt);
        }
        const x = s.holds.find((v: any) => v.session === paid.id);
        check(
          x &&
            x.ref === paid.client_reference_id &&
            paid.amount_total === x.total * 100,
          "No matching active test hold.",
          409,
        );
        s.holds = s.holds.filter((v: any) => v !== x);
        result = {
          ...x,
          payment: "Stripe test paid",
          transaction: paid.payment_intent,
        };
        s.bookings.unshift(result);
      } else if (a === "release") {
        const x = s.holds.find((v: any) => v.key === b.key);
        if (!x) return NextResponse.json({});
        if (!checkout)
          checkout = await stripe!.checkout.sessions.expire(x.session);
        s.holds = s.holds.filter((v: any) => v !== x);
      } else if (a === "login" || a === "register") {
        const mail = email.parse(b.email).toLowerCase(),
          pw = z.string().min(8).max(128).parse(b.password);
        let u = s.users.find((x: any) => x.email === mail);
        if (a === "register") {
          check(!u, "Email already registered");
          const salt = id();
          u = {
            id: id(),
            name: short.parse(b.name),
            email: mail,
            salt,
            pw: ((await derive(pw, salt, 64)) as Buffer).toString("hex"),
            admin:
              !!process.env.ADMIN_CODE &&
              b.adminCode === process.env.ADMIN_CODE,
          };
          s.users.push(u);
        } else
          check(
            u &&
              timingSafeEqual(
                (await derive(pw, u.salt, 64)) as Buffer,
                Buffer.from(u.pw, "hex"),
              ),
            "Incorrect email or password",
            401,
          );
        cookie = id();
        s.sessions.push({
          hash: digest(cookie),
          until: now + 604800000,
          user: u.id,
        });
      } else if (a === "logout") {
        cookie = "";
        s.sessions = s.sessions.filter((t: any) => t.hash !== digest(token));
      } else if (a === "edit") {
        check(admin, "Admin only", 403);
        const { room, name, rate, units, open } = z
          .object({
            room: idx,
            name: short,
            rate: z.int().positive().max(10000000),
            units: z.int().min(0).max(100),
            open: z.boolean(),
          })
          .parse(b);
        check(
          !occupied.some(
            (x: any) =>
              x.room === room &&
              !x.cancelled &&
              x.end > day() &&
              Math.max(...x.assigned) > units,
          ),
          "A future reservation uses this room number.",
        );
        s.stock[room] = { name, rate, units, open };
      } else if (a === "cancel") {
        const x = mine.find((x: any) => x.ref === b.ref);
        check(
          x && !x.cancelled && x.start >= day(),
          "Cannot cancel this booking.",
          403,
        );
        x.cancelled = true;
        x.payment = x.session
          ? "Test stay cancelled (no gateway refund)"
          : "Demo reversed";
      } else if (a === "quote" || a === "pay") {
        const q = query.parse(b),
          r = s.stock[q.room],
          nights = (Date.parse(q.end) - Date.parse(q.start)) / 86400000;
        check(
          q.start >= day() && nights > 0 && nights <= 30,
          "Choose 1–30 nights, starting today or later.",
        );
        check(
          q.adults >= q.count &&
            q.adults <= 2 * q.count &&
            q.children <= q.count,
          "Demo limit per room is 1–2 adults and 1 child.",
        );
        const used = new Set(
          occupied
            .filter(
              (x: any) =>
                !x.cancelled &&
                x.room === q.room &&
                x.start < q.end &&
                x.end > q.start,
            )
            .flatMap((x: any) => x.assigned),
        );
        const available = Array.from(
          { length: r.units },
          (_, i) => i + 1,
        ).filter((n) => !used.has(n));
        check(
          r.open && available.length >= q.count,
          "Sold out for these dates. Try different dates or fewer rooms.",
          409,
        );
        const subtotal = nights * r.rate * q.count,
          charges = Math.round(subtotal * 0.15);
        result = {
          ...q,
          name: r.name,
          nights,
          rate: r.rate,
          subtotal,
          charges,
          total: subtotal + charges,
          available: available.length,
        };
        if (a === "quote") write = false;
        else {
          check(b.total === result.total, "Price changed. Search again.", 409);
          const guest = z
            .object({
              fullName: short,
              email,
              phone: z.string().regex(/^[+0-9 ()-]{7,24}$/),
              country: short,
              requests: z.string().max(600),
            })
            .parse(b);
          check(
            b.outcome === "approved" || (stripe && b.outcome === "stripe"),
            "Demo payment declined. No reservation created.",
            402,
          );
          const key = z.uuid().parse(b.key);
          check(
            !occupied.some((x: any) => x.key === key),
            "Already processed. Check your bookings.",
            409,
          );
          result = {
            ...result,
            ...guest,
            assigned: available.slice(0, q.count),
            ref: "DAC-" + id().slice(0, 10).toUpperCase(),
            transaction: id().slice(0, 16),
            payment: "Demo paid",
            user: me?.id,
            key,
          };
          if (b.outcome === "stripe") {
            if (!checkout) checkout = await hosted(result);
            s.holds.push({
              ...result,
              ref: checkout.client_reference_id,
              session: checkout.id,
              until: checkout.expires_at * 1000 + 60000,
            });
            result = { redirect: checkout.url };
          } else s.bookings.unshift(result);
        }
      } else check(false, "Unknown action");
      if (write && !(await db.save(s))) continue;
      if ((a === "pay" || a === "verify") && result.ref)
        await notifyGuest(result);
      if (result.ref) {
        result = { ...result };
        delete result.session;
        delete result.key;
        delete result.user;
      }
      const res = NextResponse.json(signed ? { received: true } : result);
      if (cookie !== undefined)
        res.cookies.set("stay", cookie, {
          httpOnly: true,
          sameSite: "lax",
          secure: !!process.env.VERCEL || req.nextUrl.protocol === "https:",
          path: "/",
          maxAge: cookie ? 604800 : 0,
        });
      return res;
    }
    throw new Error();
  } catch (e: any) {
    return NextResponse.json(
      {
        error: e.status
          ? e.message
          : e instanceof z.ZodError
            ? "Check the entered details. " + e.issues[0].message
            : "Storage unavailable. Please retry.",
      },
      { status: e.status || (e instanceof z.ZodError ? 400 : 503) },
    );
  } finally {
    if (db && "close" in db) db.close();
  }
}
