import React, { useState } from "react";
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
import {
  dateKey,
  add,
  days,
  format,
  monday,
  summary,
  plan,
  weekday,
} from "./plan";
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
  const now = new Date();
  if (stored) return JSON.parse(stored);
  const initial = {
    version: 1,
    start: dateKey(weekday(now) > 4 ? add(monday(now), 7) : monday(now)),
    logs: {},
    full: false,
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(initial));
  } catch {
    initial.unsaved = true;
  }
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
                <Dumbbell />7 exercises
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
            <span>{plan[i % 7].label}</span>
            {s.percent > 0 && <i>{s.percent === 100 && <Check size={11} />}</i>}
          </button>
        );
      })}
    </div>
  );
}
function App() {
  const [data, setData] = useState(load),
    [date, setDate] = useState(() => new Date()),
    [page, setPage] = useState("Workout"),
    [modal, show] = useState(""),
    [error, setError] = useState(Boolean(data.unsaved));
  const session = summary(date, data),
    month = page === "Calendar";
  function save(next) {
    setData(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setError(false);
    } catch {
      setError(true);
    }
  }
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
                onClick={() => setPage(tab)}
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
          </div>
        </div>
      </header>
      <main className="wrap">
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
                      update={update}
                      previous={data.logs[dateKey(add(date, -7))]}
                    />
                  ) : (
                    <Walking {...{ session, update }} />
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
            {error ? "Unsaved changes" : "Saved on this device"}
          </span>
          <button onClick={() => show("Training plan")}>
            <BookOpen />
            Training plan · {data.full ? "Full sets" : "Week " + session.week}
          </button>
        </footer>
      </main>
      {modal && (
        <Dialog title={modal} close={() => show("")}>
          {modal === "Settings" ? <Settings {...{ data, save }} /> : <Guide />}
        </Dialog>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
