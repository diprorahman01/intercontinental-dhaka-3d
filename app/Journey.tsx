"use client";
import { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  Play,
  Pause,
  Mouse,
  Compass,
  ChevronDown,
} from "lucide-react";
const shots = [
  ["drive", "Minto Road", "InterContinental", "Dhaka", 0],
  ["hero", "The approach", "A first glimpse", "at dusk", 0],
  ["doors", "The entrance", "Step", "inside", 1],
  ["hall", "The lobby", "Under the", "chandeliers", 1],
  ["lounge", "The lounge", "Tea for", "two", 1],
  ["pool", "The terrace", "Above the", "city", 7],
  ["suite", "Classic King", "Your room", "awaits", 2],
] as const;
const last = shots.length - 1;
export default function Journey({
  visit,
  book,
  header,
}: {
  visit: (n: number) => void;
  book: () => void;
  header: React.ReactNode;
}) {
  const track = useRef<HTMLDivElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [index, setIndex] = useState(0),
    [playing, play] = useState(false);
  const step = () =>
    ((track.current?.offsetHeight || 0) - (canvas.current?.offsetHeight || 0)) /
    (last + 0.85);
  const jump = (n: number) => {
    play(false);
    window.scrollTo({
      top: n * step(),
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  };
  useEffect(() => {
    let closed = false,
      dispose: () => void = () => {};
    const el = canvas.current!,
      root = track.current!;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let pos = 0;
    function update() {
      const p = Math.max(0, Math.min(last + 0.85, scrollY / step()));
      pos = p;
      setIndex(Math.min(last, Math.floor(p + 0.13)));
      root.style.setProperty("--done", String(p / (last + 0.85)));
    }
    update();
    addEventListener("scroll", update);
    addEventListener("resize", update);
    import("./Stage")
      .then(({ stage }) => {
        if (closed || reduced) return;
        dispose = stage(
          el,
          shots.map((s) => s[0]),
          () => pos,
        );
      })
      .catch(() => {
        el.style.opacity = "0";
      });
    return () => {
      closed = true;
      dispose();
      removeEventListener("scroll", update);
      removeEventListener("resize", update);
    };
  }, []);
  useEffect(() => {
    if (!playing) return;
    if (scrollY >= step() * (last + 0.8)) window.scrollTo(0, 0);
    let t = performance.now(),
      y = scrollY,
      id = 0;
    function tick(now: number) {
      if (document.querySelector("dialog[open]") || document.hidden) {
        play(false);
        return;
      }
      y += (Math.min(80, now - t) * step()) / 5100;
      t = now;
      window.scrollTo(0, Math.min(y, (last + 0.84) * step()));
      if (y < (last + 0.84) * step()) id = requestAnimationFrame(tick);
      else play(false);
    }
    const stop = () => play(false);
    addEventListener("wheel", stop);
    addEventListener("touchstart", stop);
    addEventListener("keydown", stop);
    id = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener("wheel", stop);
      removeEventListener("touchstart", stop);
      removeEventListener("keydown", stop);
    };
  }, [playing]);
  const [file, label, title, accent, place] = shots[index];
  return (
    <div className="journey" ref={track}>
      <div
        className="stage"
        style={{ backgroundImage: "url(/" + file + ".webp)" }}
      >
        {header}
        <canvas ref={canvas} aria-hidden="true" />
        <div className="caption" key={file}>
          <small>
            <b /> {label} &nbsp; / &nbsp; {index === 0 ? "Bangladesh" : "Dhaka"}
          </small>
          <h1>
            {title}
            <br />
            <i>{accent}</i>
          </h1>
          <div className="actions">
            <button
              className="gold"
              onClick={() => (index === last ? book() : jump(index + 1))}
            >
              {index === last
                ? "Book this room"
                : index === 2
                  ? "Enter the lobby"
                  : index === 0
                    ? "Start virtual tour"
                    : "Continue"}{" "}
              <ArrowRight size={17} />
            </button>
            <button className="look" onClick={() => visit(place)}>
              <Compass size={19} /> Explore in 3D
            </button>
          </div>
        </div>
        <div className="chapters">
          {shots.map((s, k) => (
            <button
              key={s[0]}
              aria-label={s[1]}
              aria-current={index === k}
              onClick={() => jump(k)}
            >
              <span>{s[1]}</span>
              <b />
            </button>
          ))}
        </div>
        <div className="transport">
          <div>
            <button
              aria-label={playing ? "Pause tour" : "Play tour"}
              onClick={() => play(!playing)}
            >
              {playing ? (
                <Pause size={16} />
              ) : (
                <Play size={16} fill="currentColor" />
              )}
            </button>
            <button
              aria-label="Previous stop"
              disabled={!index}
              onClick={() => jump(index - 1)}
            >
              <ArrowLeft size={17} />
            </button>
            <span>0{index + 1} &nbsp; / &nbsp; 07</span>
            <button
              aria-label="Next stop"
              onClick={() =>
                index === last
                  ? document.getElementById("discover")?.scrollIntoView()
                  : jump(index + 1)
              }
            >
              <ArrowRight size={17} />
            </button>
          </div>
          <button onClick={() => jump(index + 1)} className="scrollhint">
            <Mouse size={18} /> Scroll to travel
          </button>
          <button
            onClick={() => {
              play(false);
              document.getElementById("discover")?.scrollIntoView();
            }}
          >
            Rooms & suites <ChevronDown size={15} />
          </button>
        </div>
        <div className="demotag">Independent concept · Demo bookings</div>
        <div className="filmline" />
      </div>
    </div>
  );
}
