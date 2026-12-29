"use client";
import dynamic from "next/dynamic";
import { useState, useEffect, useRef } from "react";
import {
  ArrowRight,
  ChevronDown,
  UserRound,
  Menu,
  X,
  MapPin,
  Box,
  ArrowLeft,
  CalendarDays,
  MoveUpRight,
} from "lucide-react";
import { places, rooms, copy, money, day } from "./data";
const Tour = dynamic(() => import("./Tour"), {
  ssr: false,
  loading: () => <div className="loading">Preparing 3D…</div>,
});
async function api(action: string, data = {}) {
  const r = await fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...data, action }),
  });
  const v = await r.json();
  if (!r.ok) throw Error(v.error);
  return v;
}
export default function Page() {
  const [scene, S] = useState(-1),
    [panel, P] = useState(""),
    [state, D] = useState<any>({ stock: [], history: [] }),
    [error, F] = useState(""),
    [busy, B] = useState(false),
    [room, U] = useState(0),
    [quote, Q] = useState<any>({}),
    [receipt, C] = useState<any>(),
    [message, M] = useState(""),
    [filter, L] = useState("All"),
    [search, Search] = useState(""),
    [slide, A] = useState(0);
  const { me, stock, history } = state;
  const drawer = useRef<HTMLDialogElement>(null);
  function show(v: string) {
    P(v);
    Search("");
    L("All");
    F("");
    M("");
    drawer.current?.scrollTo(0, 0);
  }
  async function sync() {
    D(await api("state"));
  }
  async function run(fn: () => Promise<void>) {
    if (busy) return;
    B(true);
    F("");
    M("");
    try {
      await fn();
    } catch (e: any) {
      F(e.message);
      requestAnimationFrame(() =>
        drawer.current
          ?.querySelector("[role=alert]")
          ?.scrollIntoView({ block: "nearest" }),
      );
    } finally {
      B(false);
    }
  }
  useEffect(() => {
    function nav() {
      let k = Number(location.hash.slice(1));
      S(location.hash && Number.isInteger(k) && places[k] ? k : -1);
      show("");
      window.scrollTo(0, 0);
    }
    nav();
    const params = new URLSearchParams(location.search);
    const session = params.get("session"),
      key = params.get("cancel");
    run(async () => {
      await sync();
      if (session || key) {
        show("Payment status");
        if (session) {
          C(await api("verify", { session }));
          show("Stay confirmed");
        } else {
          await api("release", { key });
          M("Test checkout cancelled.");
        }
        window.history.replaceState(null, "", "/");
        await sync();
      }
    });
    window.addEventListener("hashchange", nav);
    return () => window.removeEventListener("hashchange", nav);
  }, []);
  useEffect(() => {
    if (panel) drawer.current?.showModal();
    else drawer.current?.close();
  }, [panel]);
  function visit(k: number) {
    show("");
    location.hash = k < 0 ? "home" : String(k);
    S(k);
    window.scrollTo(0, 0);
  }
  function book(k = 0) {
    U(k);
    Q({});
    show("Find a stay");
    if (!stock.length) run(sync);
  }
  const account = () => show(me ? "My stays" : "Sign in");
  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f: any = Object.fromEntries(new FormData(e.currentTarget));
    run(async () => {
      if (panel === "Find a stay") {
        const data = await api("quote", {
          ...f,
          room,
          count: +f.count,
          adults: +f.adults,
          children: +f.children,
        });
        Q({ ...data, key: crypto.randomUUID() });
        show("Checkout");
      } else if (panel === "Checkout") {
        const result = await api("pay", { ...quote, ...f });
        if (result.redirect) {
          location.assign(result.redirect);
          return;
        }
        C(result);
        show("Stay confirmed");
        await sync();
      } else if (panel === "Sign in" || panel === "Create account") {
        await api(panel === "Sign in" ? "login" : "register", f);
        await sync();
        show("My stays");
      } else if (panel === "Manage hotel") {
        await api("edit", {
          ...f,
          room,
          units: +f.units,
          rate: +f.rate,
          open: f.open === "on",
        });
        await sync();
        M("Inventory updated.");
      }
    });
  }
  function summary(v: any) {
    return (
      <div className="summary">
        <h3>{v.name}</h3>
        <p>
          {v.start} → {v.end}
        </p>
        <p>
          {v.adults} adult(s) · {v.children} child(ren) · {v.count} room(s)
        </p>
        <hr />
        <p>
          {money(v.rate)} × {v.count} × {v.nights} night(s){" "}
          <b>{money(v.subtotal)}</b>
        </p>
        <p>
          Demo taxes & fees (15%) <b>{money(v.charges)}</b>
        </p>
        <hr />
        <p>
          Total <b>{money(v.total)}</b>
        </p>
      </div>
    );
  }
  function records(admin = false) {
    const items = history.filter(
      (v: any) =>
        [v.ref, v.fullName, v.email, v.name, v.payment, v.start]
          .join(" ")
          .toLowerCase()
          .includes(search.trim().toLowerCase()) &&
        (filter === "All" ||
          (filter === "Cancelled"
            ? v.cancelled
            : !v.cancelled &&
              (filter === "Upcoming" ? v.end > day() : v.end <= day()))),
    );

    return (
      <>
        <input
          type="search"
          aria-label="Search reservations"
          placeholder="Guest, room, reference or date"
          value={search}
          onChange={(e) => Search(e.target.value)}
        />
        {
          <div className="rail">
            {["All", "Upcoming", "Previous", "Cancelled"].map((v) => (
              <button
                key={v}
                className={filter === v ? "active" : ""}
                onClick={() => L(v)}
              >
                {v}
              </button>
            ))}
          </div>
        }
        {!items.length && <p>No matching stays.</p>}
        {items.map((v: any) => (
          <details key={v.ref}>
            <summary>
              {v.name} · {v.start} · {v.cancelled ? "Cancelled" : "Confirmed"}
            </summary>
            <p>
              {v.ref} · {v.payment} <br />
              Transaction {v.transaction}
              <br />
              Demo units {v.assigned.join(", ")}
            </p>
            {summary(v)}
            <p>
              {v.fullName} · {v.email} · {v.phone} · {v.country}
            </p>
            <p>{v.requests}</p>
            {!v.cancelled && v.start >= day() && (
              <button
                onClick={() =>
                  confirm("Cancel this demo stay?") &&
                  run(async () => {
                    await api("cancel", { ref: v.ref });
                    await sync();
                  })
                }
              >
                Cancel stay
              </button>
            )}
          </details>
        ))}
      </>
    );
  }
  const roomPicker = (
    <label>
      Room category
      <select value={room} onChange={(e) => U(+e.target.value)}>
        {stock.map((s: any, k: number) => (
          <option key={k} value={k}>
            {s.name} · {money(s.rate)}
          </option>
        ))}
      </select>
    </label>
  );
  const action = (label: string) => (
    <button disabled={busy} className="solid" type="submit">
      {busy ? "Please wait…" : label}
      <ArrowRight size={17} />
    </button>
  );
  const header = (
    <header>
      <button className="brand" onClick={() => visit(-1)}>
        <i>I</i>
        <span>
          INTERCONTINENTAL<em>DHAKA</em>
        </span>
      </button>
      <nav>
        {scene >= 0 ? (
          <button onClick={() => visit(-1)}>
            <ArrowLeft size={16} /> Overview
          </button>
        ) : (
          <button onClick={() => visit(0)}>3D tour</button>
        )}
        <button onClick={() => show("Rooms & suites")}>Rooms & suites</button>
        <button onClick={() => show("Explore the hotel")}>Experiences</button>
        <button onClick={() => show("Hotel information")}>Hotel info</button>
      </nav>
      <div className="row">
        <button aria-label="Account" onClick={account}>
          <UserRound size={21} />
          {me?.name.split(" ")[0]}
        </button>
        <button
          className="gold topbook"
          onClick={() => book(scene >= 2 && scene <= 6 ? scene - 2 : 0)}
        >
          Book your stay <MoveUpRight size={16} />
        </button>
        <button aria-label="Menu" className="menu" onClick={() => show("Menu")}>
          <Menu />
        </button>
      </div>
    </header>
  );
  return (
    <main>
      {header}
      {scene < 0 ? (
        <>
          <section
            className="hero"
            style={{
              backgroundImage:
                "url(/" + ["hero", "hall", "suite"][slide] + ".webp)",
            }}
          >
            <div className="intro" key={slide}>
              <small>
                <span className="dash" />
                {
                  [
                    "1 Minto Road · Dhaka, Bangladesh",
                    "Arrival · The lobby",
                    "Accommodation · Classic King",
                  ][slide]
                }
              </small>
              <h1>
                {
                  [
                    <>
                      An icon of luxury
                      <br />
                      in the heart of <i>Dhaka</i>
                    </>,
                    <>
                      A warm welcome
                      <br />
                      on <i>Minto Road</i>
                    </>,
                    <>
                      A quiet retreat
                      <br />
                      above the <i>city</i>
                    </>,
                  ][slide]
                }
              </h1>
              <p>
                {
                  [
                    "Discover an extraordinary stay through an immersive journey into InterContinental Dhaka.",
                    copy[1],
                    copy[2],
                  ][slide]
                }
              </p>
              <div className="row">
                <button className="gold" onClick={() => visit(slide)}>
                  <Box size={20} /> Explore the hotel
                </button>
                <button className="line" onClick={() => book()}>
                  Book your stay <ArrowRight size={17} />
                </button>
              </div>
            </div>
            <div className="foot">
              <div className="row">
                {["Exterior", "Lobby", "Room"].map((n, k) => (
                  <button
                    key={n}
                    className={slide === k ? "selected" : ""}
                    onClick={() => A(k)}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <a
                href="#discover"
                onClick={(e) => {
                  e.preventDefault();
                  document
                    .getElementById("discover")
                    ?.scrollIntoView({ behavior: "smooth" });
                }}
              >
                Discover <ChevronDown size={17} />
              </a>
              <span>Concept visualization · Demo bookings</span>
            </div>
          </section>
          <section id="discover">
            <small>STAY AT MINTO ROAD</small>
            <h2>Rooms & suites</h2>
            <div className="split">
              <img src="/suite.webp" alt="King room concept" />
              <div>
                {rooms.map((v, k) => (
                  <button className="item" key={v} onClick={() => visit(k + 2)}>
                    {stock[k]?.name || v}
                    <MoveUpRight />
                  </button>
                ))}
                <button
                  className="solid"
                  onClick={() => show("Rooms & suites")}
                >
                  Compare rooms
                </button>
              </div>
            </div>
            <h2>Beyond your room</h2>
            <div className="cards">
              {places.slice(7).map((v, k) => (
                <button key={v} onClick={() => visit(k + 7)}>
                  <img loading="lazy" src={"/view" + (k + 7) + ".jpg"} alt="" />
                  {v}
                  <MoveUpRight size={17} />
                </button>
              ))}
            </div>
            <footer>
              Independent concept · 1 Minto Road, Dhaka{" "}
              <a href="https://www.ihg.com/intercontinental/hotels/us/en/dhaka/dachb/hoteldetail">
                Official reservations ↗
              </a>
            </footer>
          </section>
        </>
      ) : (
        <Tour
          key={scene}
          i={scene}
          visit={visit}
          book={book}
          menu={() => show("Explore the hotel")}
        />
      )}
      <dialog
        ref={drawer}
        onCancel={() => show("")}
        onClick={(e) => {
          if (e.target === drawer.current) show("");
        }}
      >
        <article className={panel === "Manage hotel" ? "manage" : ""}>
          <button className="close" aria-label="Close" onClick={() => show("")}>
            <X />
          </button>
          <small>INTERCONTINENTAL · DHAKA</small>
          <h2>{panel}</h2>
          {panel === "Menu" && (
            <>
              {[
                "Overview",
                "Explore the hotel",
                "Rooms & suites",
                "Hotel information",
                "Account",
                "Book your stay",
              ].map((v, k) => (
                <button
                  className="item"
                  key={v}
                  onClick={() =>
                    k === 0
                      ? visit(-1)
                      : k === 4
                        ? account()
                        : k === 5
                          ? book()
                          : show(v)
                  }
                >
                  {v}
                  <ArrowRight />
                </button>
              ))}
            </>
          )}
          {panel === "Hotel information" && (
            <>
              <img src="/hall.webp" alt="Lobby concept" />
              <h3>1 Minto Road, Dhaka</h3>
              <p>
                226 rooms and suites · Five dining venues · Outdoor pool · Spa
                and fitness centre
              </p>
              <p>
                Check-in from 3 PM · Check-out by noon · Minimum check-in age 18
              </p>
              <p>
                This independent project uses original conceptual renderings and
                approximate 3D layouts. All inventory, prices and payments are
                simulated.
              </p>
              <a
                className="solid"
                href="https://www.ihg.com/intercontinental/hotels/us/en/dhaka/dachb/hoteldetail"
              >
                Visit IHG for real bookings ↗
              </a>
            </>
          )}
          {panel === "Explore the hotel" && (
            <>
              <p>Choose a destination · Conceptual layouts</p>
              {places.map((v, k) => (
                <button className="item" key={v} onClick={() => visit(k)}>
                  {v}
                  <MoveUpRight size={18} />
                </button>
              ))}
            </>
          )}
          {panel === "Rooms & suites" && (
            <>
              <p>Sample rates per night · 2 adults and 1 child per demo room</p>
              {rooms.map((v, k) => (
                <section key={v}>
                  <img src={"/view" + (k + 2) + ".jpg"} alt={v} />
                  <h3>{stock[k]?.name || v}</h3>
                  <p>{copy[k + 2]}</p>
                  <p>King bed · Workspace · Bathroom · Wi-Fi</p>
                  <b>
                    {stock[k] &&
                      (stock[k].open ? money(stock[k].rate) : "Unavailable")}
                  </b>
                  <div className="row">
                    <button className="solid" onClick={() => visit(k + 2)}>
                      Explore 3D
                    </button>
                    <button onClick={() => book(k)}>Check dates →</button>
                  </div>
                </section>
              ))}
            </>
          )}
          {[
            "Find a stay",
            "Checkout",
            "Stay confirmed",
            "Manage hotel",
          ].includes(panel) && (
            <p className="notice">
              Demo only · No real reservation or charge. Use sample details.
            </p>
          )}
          {panel === "Find a stay" && (
            <form onSubmit={submit}>
              {roomPicker}
              <div className="pair">
                {["start", "end"].map((v, k) => (
                  <label key={v}>
                    {k ? "Check-out" : "Check-in"}
                    <input
                      type="date"
                      name={v}
                      min={day(k)}
                      defaultValue={quote[v] || day(k + 1)}
                      required
                    />
                  </label>
                ))}
              </div>
              <div className="pair">
                {["adults", "children", "count"].map((v, k) => (
                  <label key={v}>
                    {["Adults", "Children", "Rooms"][k]}
                    <input
                      name={v}
                      type="number"
                      min={k === 1 ? 0 : 1}
                      max={[40, 20, 10][k]}
                      required
                      defaultValue={quote[v] ?? [2, 0, 1][k]}
                    />
                  </label>
                ))}
              </div>
              <p>1–2 adults and up to 1 child per room. Maximum 30 nights.</p>
              {action("Check availability")}
            </form>
          )}
          {panel === "Checkout" && (
            <form onSubmit={submit}>
              <button type="button" onClick={() => show("Find a stay")}>
                ← Edit dates
              </button>
              <b>{quote.available} demo room(s) available</b>
              {summary(quote)}
              {["fullName", "email", "phone", "country"].map((v, k) => (
                <label key={v}>
                  {["Guest full name", "Email", "Phone", "Country"][k]}
                  <input
                    required
                    type={k === 1 ? "email" : k === 2 ? "tel" : "text"}
                    name={v}
                    defaultValue={[me?.name, me?.email, "", "Bangladesh"][k]}
                  />
                </label>
              ))}
              <label>
                Special requests
                <textarea name="requests" maxLength={600} />
              </label>
              <label>
                Payment simulator
                <select name="outcome">
                  {state.hosted && (
                    <option value="stripe">Stripe Checkout (test mode)</option>
                  )}
                  <option value="approved">Test payment — approve</option>
                  <option value="declined">Test payment — decline</option>
                </select>
              </label>
              {action("Pay " + money(quote.total) + " · Demo")}
            </form>
          )}
          {panel === "Stay confirmed" && (
            <>
              <h3>{receipt.ref}</h3>
              <p>
                {receipt.fullName} · {receipt.payment}
              </p>
              {summary(receipt)}
              <p>Transaction {receipt.transaction}</p>
              <p>{receipt.mail}</p>
              <button className="solid" onClick={() => window.print()}>
                Print confirmation
              </button>
            </>
          )}
          {["Sign in", "Create account"].includes(panel) && (
            <form onSubmit={submit}>
              {panel === "Create account" && (
                <>
                  <label>
                    Name
                    <input name="name" required />
                  </label>
                  <details>
                    <summary>Administrator invitation</summary>
                    <input
                      type="password"
                      name="adminCode"
                      placeholder="Optional invitation code"
                    />
                  </details>
                </>
              )}
              <label>
                Email
                <input name="email" type="email" required />
              </label>
              <label>
                Password
                <input type="password" name="password" minLength={8} required />
              </label>
              {action(panel)}
              <button
                type="button"
                onClick={() =>
                  show(panel === "Sign in" ? "Create account" : "Sign in")
                }
              >
                {panel === "Sign in" ? "Create account" : "Sign in"}
              </button>
            </form>
          )}
          {panel === "My stays" && me && (
            <>
              <div className="profile">
                <h3>{me.name}</h3>
                <span>
                  {me.admin ? "Hotel administrator" : "Guest account"}
                </span>
              </div>
              <p>{me.email}</p>
              {me.admin && (
                <button className="solid" onClick={() => show("Manage hotel")}>
                  Manage hotel
                </button>
              )}
              <button className="line profileBooking" onClick={() => book()}>
                Plan another stay
              </button>
              {records()}
              <button
                onClick={() =>
                  run(async () => {
                    await api("logout");
                    await sync();
                    show("");
                  })
                }
              >
                Sign out
              </button>
            </>
          )}
          {panel === "Manage hotel" && me?.admin && (
            <>
              <div className="metrics">
                {[
                  ["Reservations", history.length],
                  [
                    "Arrivals today",
                    history.filter(
                      (v: any) => !v.cancelled && v.start === day(),
                    ).length,
                  ],
                  [
                    "Occupied today",
                    history.reduce(
                      (n: number, v: any) =>
                        n +
                        (!v.cancelled && v.start <= day() && v.end > day()
                          ? v.count
                          : 0),
                      0,
                    ),
                  ],
                  [
                    "Open inventory",
                    stock.reduce(
                      (n: number, r: any) => n + (r.open ? r.units : 0),
                      0,
                    ),
                  ],
                ].map(([name, n]) => (
                  <div key={name}>
                    <strong>{n}</strong>
                    {name}
                  </div>
                ))}
              </div>
              <p>
                Demo revenue ·{" "}
                {money(
                  history.reduce(
                    (a: number, x: any) => a + (x.cancelled ? 0 : x.total),
                    0,
                  ),
                )}
              </p>
              <details>
                <summary>Registered guests</summary>
                {state.guests.map((g: any) => (
                  <p key={g.email}>
                    {g.name} · {g.email}
                  </p>
                ))}
              </details>
              <h3>Inventory</h3>
              {roomPicker}
              <form key={room} onSubmit={submit}>
                <label>
                  Display name
                  <input name="name" defaultValue={stock[room].name} required />
                </label>
                <div className="pair">
                  <label>
                    BDT / night
                    <input
                      name="rate"
                      type="number"
                      min={1}
                      defaultValue={stock[room].rate}
                    />
                  </label>
                  <label>
                    Room inventory
                    <input
                      name="units"
                      type="number"
                      min={0}
                      defaultValue={stock[room].units}
                    />
                  </label>
                </div>
                <label>
                  <input
                    type="checkbox"
                    name="open"
                    defaultChecked={stock[room].open}
                  />{" "}
                  Open for bookings
                </label>
                {action("Save inventory")}
              </form>
              <h3>Reservations</h3>
              {records(true)}
            </>
          )}
          {error && <p role="alert">{error}</p>}
          {message && <p>{message}</p>}
        </article>
      </dialog>
    </main>
  );
}
