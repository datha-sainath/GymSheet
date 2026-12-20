import React, { useState, useEffect, useRef } from "react";
import { X, Download, Upload, Timer, ChevronRight } from "lucide-react";
import {
  dateKey,
  parseDate,
  short,
  summary,
  days,
  plan,
  add,
  monday,
} from "./plan";
export function Dialog({ title, close, children }) {
  const ref = useRef();
  useEffect(() => {
    ref.current.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
      aria-label={title}
    >
      <div className="inside">
        <div className="heading">
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function RestTimer() {
  const [open, setOpen] = useState(false),
    [duration, setDuration] = useState(90),
    [end, setEnd] = useState(0),
    [seconds, setSeconds] = useState(90);
  useEffect(() => {
    if (!end) return;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((end - Date.now()) / 1000));
      setSeconds(left);
      if (!left) setEnd(0);
    }, 250);
    return () => clearInterval(id);
  }, [end]);
  const clock =
    Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  return (
    <>
      <button
        className="timer"
        aria-label="Rest timer"
        onClick={() => setOpen(true)}
      >
        <Timer />
        {seconds === 0 ? (
          "Time’s up"
        ) : end || seconds !== duration ? (
          clock
        ) : (
          <span>Rest timer</span>
        )}
      </button>
      {open && (
        <Dialog title="Rest timer" close={() => setOpen(false)}>
          <h1 className="clock">{clock}</h1>
          <div className="options">
            {[45, 60, 90, 120].map((t) => (
              <button
                key={t}
                className={duration === t ? "active" : ""}
                onClick={() => {
                  setEnd(0);
                  setDuration(t);
                  setSeconds(t);
                }}
              >
                {t}s
              </button>
            ))}
          </div>
          <div className="options">
            <button
              onClick={() => {
                setEnd(0);
                setSeconds(duration);
              }}
            >
              Reset
            </button>
            <button
              className="primary"
              onClick={() => {
                if (end) setEnd(0);
                else {
                  setEnd(Date.now() + (seconds || duration) * 1000);
                  setSeconds(seconds || duration);
                }
              }}
            >
              {end ? "Pause" : "Start"}
            </button>
          </div>
          <p>
            Presses, rows and pulldowns · 90–120s
            <br />
            Arms and lateral raises · 60–90s
            <br />
            Abs · 45–60s
          </p>
        </Dialog>
      )}
    </>
  );
}
export function Guide() {
  return (
    <>
      <p>
        Follow the training plan only after medical clearance. Build volume
        gradually as you recover.
      </p>
      {plan.slice(0, 5).map(({ name, items }, i) => (
        <details key={name}>
          <summary>
            {days[i]} · {name}
          </summary>
          {items.map(([title, n, target, mode]) => (
            <p key={title}>
              {title} · {n} × {target}{" "}
              {mode === "sec" ? "sec" : mode === "side" ? "per side" : "reps"}
            </p>
          ))}
        </details>
      ))}
      <details>
        <summary>Beginner progression</summary>
        <p>
          Week 1 · 1 very light set per exercise
          <br />
          Week 2 · 2 light sets
          <br />
          Weeks 3–4 · 2 moderate sets
          <br />
          Weeks 5–8 · Full sets if recovered
          <br />
          Weeks 9–12 · Increase gradually
        </p>
        <p>
          Leave 2–3 clean reps in reserve. Increase by the smallest increment
          once you reach the top of the rep range on every set with good
          technique.
        </p>
      </details>
      <details>
        <summary>Push-up progression</summary>
        <p>
          Wall 2 × 15 → High incline 2 × 12 → Bench 2 × 12 → Low incline 2 × 10
          → Normal 2 × 5 → Normal 2 × 15
        </p>
      </details>
      <details>
        <summary>Pull-up progression</summary>
        <p>
          Supported hang 20s → Dead hang 30s → Assisted 3 × 10 → Reduced
          assistance 3 × 8 → Controlled negatives 3 × 3 → Normal 1–5 reps
        </p>
      </details>
      <p>Weekends · Rest and easy walking</p>
    </>
  );
}
export function Settings({ data, save }) {
  const input = useRef();
  async function restore(file) {
    if (!file) return;
    try {
      const next = JSON.parse(await file.text());
      if (
        next.version !== 1 ||
        dateKey(parseDate(next.start)) !== next.start ||
        !next.logs ||
        typeof next.logs !== "object" ||
        Array.isArray(next.logs)
      )
        throw Error();
      for (const [key, log] of Object.entries(next.logs)) {
        if (dateKey(parseDate(key)) !== key || !log || typeof log !== "object")
          throw Error();
        for (const [field, value] of Object.entries(log)) {
          if (field === "sets") {
            for (const rows of Object.values(value))
              if (
                !Array.isArray(rows) ||
                rows.some(
                  (s) =>
                    !s ||
                    typeof s !== "object" ||
                    Object.values(s).some((x) => typeof x === "object"),
                )
              )
                throw Error();
          } else if (
            typeof value === "object" &&
            !["routine", "walks"].includes(field)
          )
            throw Error();
        }
      }
      if (confirm("Replace local records and settings with this backup?"))
        save(next);
    } catch {
      alert("Choose a valid GymSheet backup.");
    }
  }
  return (
    <>
      <label>
        Program start
        <input
          type="date"
          value={data.start}
          onChange={(e) => {
            if (e.target.value) save({ ...data, start: e.target.value });
          }}
        />
      </label>
      <label>
        Set targets
        <select
          value={data.full ? "full" : "gradual"}
          onChange={(e) => save({ ...data, full: e.target.value === "full" })}
        >
          <option value="gradual">Beginner ramp-up</option>
          <option value="full">Full prescribed sets</option>
        </select>
      </label>
      <p>
        Week 1 starts on the Monday of your chosen week. Existing set entries
        are kept when targets change.
      </p>
      <h3>Local backup</h3>
      <p>
        Logs are saved only in this browser. Export a backup before changing
        devices or clearing site data.
      </p>
      <div className="options">
        <a
          download={"gymsheet-" + dateKey(new Date()) + ".json"}
          href={
            "data:application/json;charset=utf-8," +
            encodeURIComponent(JSON.stringify(data))
          }
        >
          <Download />
          Export
        </a>
        <button onClick={() => input.current.click()}>
          <Upload />
          Restore
        </button>
      </div>
      <input
        hidden
        ref={input}
        type="file"
        accept=".json"
        onChange={(e) => {
          restore(e.target.files[0]);
          e.target.value = "";
        }}
      />
    </>
  );
}
export function Progress({ data, date, select }) {
  const week = Array.from({ length: 7 }, (_, i) =>
    summary(add(monday(date), i), data),
  );
  const sets = week.reduce((a, s) => a + s.done, 0);
  const history = Object.keys(data.logs)
    .sort()
    .reverse()
    .map(parseDate)
    .filter((d) => {
      const s = summary(d, data);
      return (
        s.done ||
        s.steps ||
        Object.values(s.log).some((v) => typeof v === "string" && v)
      );
    });
  return (
    <>
      <div className="card report">
        <h2>Weekly progress</h2>
        <p>
          {short(monday(date))} – {short(add(monday(date), 6))}
        </p>
        <p>
          {week.filter((s) => s.total && s.done >= s.total).length} / 5 workouts
          completed · {sets} {sets === 1 ? "set" : "sets"} ·{" "}
          {week.reduce((a, s) => a + s.steps, 0).toLocaleString("en-US")} steps
        </p>
        {week.map((s, i) => (
          <button key={i} onClick={() => select(add(monday(date), i))}>
            <b>{days[i].slice(0, 3)}</b>
            <progress value={s.percent} max="100" />
            {s.total ? s.done + "/" + s.total + " sets" : s.steps + " steps"}
          </button>
        ))}
      </div>
      <h2>Log history</h2>
      <div className="card report">
        {!history.length && (
          <p>Complete a set or enter your daily stats to start your history.</p>
        )}
        {history.map((d) => {
          const s = summary(d, data);
          return (
            <button key={dateKey(d)} onClick={() => select(d)}>
              <span className="grow">
                {short(d)}, {d.getFullYear()} · {s.name}
                <small>
                  {s.done} {s.done === 1 ? "set" : "sets"} · {s.steps} steps{" "}
                  {s.log.weight && " · " + s.log.weight + " kg"}{" "}
                  {s.log.waist && " · " + s.log.waist + " cm"}
                </small>
              </span>
              <ChevronRight />
            </button>
          );
        })}
      </div>
    </>
  );
}
