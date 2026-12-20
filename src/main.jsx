import Editor from "./Editor";
import { Account, useJournal } from "./Cloud";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  Dumbbell,
  CalendarDays,
  ChartNoAxesColumn,
  Settings2,
  ChevronLeft,
  ChevronRight,
  BookOpen,
  Footprints,
  Clock3,
  Layers,
  Leaf,
  CloudCheck,
  Check,
} from "lucide-react";
import "@fontsource-variable/inter/index.css";
import "./style.css";
import "./mobile.css";
import { dateKey, add, days, format, monday, summary, weekday } from "./plan";
import { landscape } from "./Landscape";
import { Daily, ExerciseLog, Walking } from "./Log";
import { Dialog, Guide, Progress, RestTimer, Settings } from "./Tools";

const storageKey = "gym-sheet-v1";
function load() {
  let stored;
  try {
    stored = localStorage.getItem(storageKey);
  } catch {
    /* Keep tracking in memory when browser storage is unavailable. */
  }
  if (stored) return JSON.parse(stored);
  const initial = empty();
  try {
    localStorage.setItem(storageKey, JSON.stringify(initial));
  } catch {
    initial.unsaved = true;
  }
  return initial;
}
function empty() {
  const now = new Date();
  const initial = {
    version: 1,
    start: dateKey(weekday(now) > 4 ? add(monday(now), 7) : monday(now)),
    logs: {},
    full: false,
  };
  return initial;
}
function Banner({ session, date }) {
  const { name, total, steps, percent, done, duration, index } = session;
  return (
    <section className="banner">
      {landscape}
      <div className="copy">
        <div className="eyebrow">
          <i />
          {days[index]}, {format(date, { month: "long", day: "numeric" })}
        </div>
        <h1>{name}</h1>
        <div className="meta">
          {total ? (
            <>
              <span>
                <Dumbbell />
                {session.items.length} exercises
              </span>
              <span>
                <Layers />
                {total} sets
              </span>
              <span>
                <Clock3 />
                {duration} min
              </span>
            </>
          ) : (
            <>
              <span>
                <Leaf />
                Easy walking
              </span>
              <span>
                <Footprints />
                10,000 steps
              </span>
            </>
          )}
        </div>
      </div>
      <div className="ringbox">
        <div className="ring" style={{ "--angle": percent * 3.6 + "deg" }}>
          <b>{percent}%</b>
        </div>
        {total
          ? done + " / " + total + " sets"
          : steps.toLocaleString("en-US") + " / 10,000 steps"}
      </div>
    </section>
  );
}
function Dates({ date, data, select, month }) {
  const first = month
    ? monday(new Date(date.getFullYear(), date.getMonth(), 1))
    : monday(date);
  return (
    <div className={"dates " + (month ? "month" : "")}>
      {month && days.map((day) => <b key={day}>{day.slice(0, 3)}</b>)}
      {Array.from({ length: month ? 42 : 7 }, (_, i) => {
        const d = add(first, i),
          key = dateKey(d),
          s = summary(d, data),
          today = dateKey(new Date()) === key;
        return (
          <button
            key={key}
            aria-label={key + " " + s.name}
            aria-pressed={dateKey(date) === key}
            className={
              (dateKey(date) === key ? "chosen " : "") +
              (today ? "today " : "") +
              (month && date.getMonth() !== d.getMonth() ? "outside" : "")
            }
            onClick={() => select(d)}
          >
            {!month && <small>{days[i].slice(0, 3)}</small>}
            <b>{d.getDate()}</b>
            <span>{s.label}</span>
            {s.percent > 0 && <i>{s.percent === 100 && <Check size={11} />}</i>}
          </button>
        );
      })}
    </div>
  );
}
function App() {
  // Only hide tabs while the software keyboard occupies the viewport.
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;
    const resize = () =>
      document.body.classList.toggle(
        "keyboard-open",
        window.innerHeight - viewport.height > 120 && viewport.scale === 1,
      );
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, []);
  const { data, save, account, status, problem, resolve, logout } = useJournal(
    load,
    empty,
  );
  const [date, setDate] = useState(() => new Date()),
    [page, setPage] = useState("Workout"),
    [modal, show] = useState("");
  const error = status === "Unsaved changes" || data.unsaved;
  const session = summary(date, data),
    month = page === "Calendar";
  const key = dateKey(date);
  function clear() {
    const logs = { ...data.logs };
    delete logs[key];
    save({ ...data, logs });
  }
  function apply(workout, repeat) {
    const ids = new Set(workout.items.map((x) => x[4]));
    const sets = Object.fromEntries(
      Object.entries(session.log.sets || {}).filter(([id]) => ids.has(id)),
    );
    const logs = { ...data.logs, [key]: { ...session.log, sets, workout } };
    if (repeat) {
      for (const k of Object.keys(logs)) {
        if (
          k > key &&
          weekday(new Date(k + "T12:00:00")) === session.index &&
          logs[k].sets &&
          !logs[k].workout
        ) {
          const { items, name, duration } = summary(
            new Date(k + "T12:00:00"),
            data,
          );
          logs[k] = {
            ...logs[k],
            workout: { items, name, duration: duration || "30" },
          };
        }
      }
    }
    save({
      ...data,
      logs,
      ...(repeat ? { templates: { ...data.templates, [key]: workout } } : {}),
    });
  }
  const editor = (
    <Editor
      key={key + String(account?.user)}
      {...{ session, date, apply, clear }}
    />
  );
  function update(patch) {
    save({
      ...data,
      logs: { ...data.logs, [dateKey(date)]: { ...session.log, ...patch } },
    });
  }
  function select(d) {
    setDate(d);
    setPage("Workout");
    window.scrollTo(0, 0);
  }
  function move(n) {
    setDate(
      month
        ? new Date(date.getFullYear(), date.getMonth() + n, 1)
        : add(date, 7 * n),
    );
  }
  return (
    <>
      <header>
        <div className="wrap bar">
          <button className="brand" onClick={() => select(new Date())}>
            <img src="/mark.svg" alt="" />
            GymSheet
          </button>
          <nav>
            {[
              ["Workout", Dumbbell],
              ["Calendar", CalendarDays],
              ["Progress", ChartNoAxesColumn],
            ].map(([tab, Icon]) => (
              <button
                key={tab}
                className={page === tab ? "selected" : ""}
                aria-current={page === tab ? "page" : undefined}
                onClick={() => {
                  setPage(tab);
                  window.scrollTo(0, 0);
                }}
              >
                <Icon />
                {tab}
              </button>
            ))}
          </nav>
          <div className="utility">
            <RestTimer />
            <button aria-label="Settings" onClick={() => show("Settings")}>
              <Settings2 />
            </button>
            <Account {...{ account, status, logout }} />
          </div>
        </div>
      </header>
      <main className="wrap">
        {account?.unavailable && location.hostname !== "127.0.0.1" && (
          <p role="alert">
            Account service unavailable. You’re viewing guest records on this
            device.
          </p>
        )}
        {problem && (
          <div role="alert">
            {problem}
            <div className="options">
              <button onClick={() => resolve(false)}>Load cloud version</button>
              <button onClick={() => resolve(true)}>Keep this copy</button>
            </div>
          </div>
        )}
        {status.startsWith("Sync failed") && (
          <p role="alert">{status} · Keep this page open.</p>
        )}
        {error && (
          <p role="alert">
            Unable to save. Export your records in Settings before leaving.
          </p>
        )}
        <div className="toolbar">
          <h2>{format(date, { month: "long", year: "numeric" })}</h2>
          <div>
            <button aria-label="Previous" onClick={() => move(-1)}>
              <ChevronLeft />
            </button>
            <button onClick={() => setDate(new Date())}>Today</button>
            <button aria-label="Next" onClick={() => move(1)}>
              <ChevronRight />
            </button>
          </div>
        </div>
        {page === "Progress" ? (
          <Progress data={data} date={date} select={select} />
        ) : (
          <>
            <Dates {...{ data, date, select, month }} />
            {month ? (
              <p>
                Select a date to view or log the day. Orange dots mark progress
                and checks mark completed goals.
              </p>
            ) : (
              <>
                <Banner {...{ session, date }} />
                <div className="columns">
                  {session.total ? (
                    <ExerciseLog
                      key={dateKey(date)}
                      session={session}
                      editor={editor}
                      update={update}
                      previous={data.logs[dateKey(add(date, -7))]}
                    />
                  ) : (
                    <Walking {...{ session, update, editor }} />
                  )}
                  <Daily {...{ session, update, date, select }} />
                </div>
              </>
            )}
          </>
        )}
        <footer>
          <span>
            <CloudCheck />
            {error
              ? "Unsaved changes"
              : account?.user
                ? status
                : "Saved on this device"}
          </span>
          <button onClick={() => show("Training plan")}>
            <BookOpen />
            Training plan · {data.full ? "Full sets" : "Week " + session.week}
          </button>
        </footer>
      </main>
      {modal && (
        <Dialog title={modal} close={() => show("")}>
          {modal === "Settings" ? (
            <Settings {...{ data, save }} />
          ) : (
            <Guide data={data} date={date} />
          )}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
