import React, { useState } from "react";
import {
  Check,
  ChevronDown,
  Plus,
  Minus,
  Sunrise,
  Sun,
  Footprints,
  Sunset,
  Moon,
  BriefcaseBusiness,
  Scale,
  NotebookPen,
  Ruler,
  ArrowRight,
  Clock3,
} from "lucide-react";
import { walks, add, short } from "./plan";
export function Numeric({
  value = "",
  onChange,
  label,
  decimal = false,
  placeholder = "—",
}) {
  return (
    <input
      aria-label={label}
      inputMode={decimal ? "decimal" : "numeric"}
      placeholder={placeholder}
      value={value}
      onChange={(e) => {
        const n = e.target.value.replace(",", ".");
        if (
          (decimal ? /^\d{0,4}(\.\d{0,2})?$/ : /^\d{0,7}$/).test(n) &&
          n !== "."
        )
          onChange(n);
      }}
    />
  );
}
function Tick({ done, label, onClick }) {
  return (
    <button
      className={"tick " + (done ? "checked" : "")}
      aria-label={label}
      aria-pressed={!!done}
      onClick={onClick}
    >
      <Check size={17} />
    </button>
  );
}
const icons = [Sunrise, Footprints, BriefcaseBusiness, Sun, Sunset, Moon];
export function Walking({ session, update, editor }) {
  const { steps, log } = session;
  return (
    <section>
      <div className="heading">
        <h2>Walking plan</h2>
        <b className="muted">
          {walks.filter((_, i) => log.walks?.[i]).length} / 6 done
        </b>
        {editor}
      </div>
      <div className="card">
        {walks.map(([name, target], i) => {
          const Icon = icons[i],
            done = log.walks?.[i];
          return (
            <div className="walk" key={name}>
              <span className="tile">
                <Icon />
              </span>
              <strong>{name}</strong>
              <span>{target.toLocaleString("en-US")} steps</span>
              <Tick
                label={name}
                done={done}
                onClick={() =>
                  update({
                    walks: { ...log.walks, [i]: !done },
                    steps: String(
                      Math.max(0, steps + (done ? -target : target)),
                    ),
                  })
                }
              />
            </div>
          );
        })}
      </div>
      <p>
        Checking a walk adds its steps to your daily total. Edit the total to
        match your pedometer.
      </p>
    </section>
  );
}
export function ExerciseLog({ session, update, previous, editor }) {
  const { items, counts, log, tip } = session;
  const [open, setOpen] = useState(0);
  return (
    <section>
      <div className="heading">
        <h2>Exercise log</h2>
        <b className="muted">
          {
            items.filter(
              (_, i) =>
                log.sets?.[items[i][4]]?.filter((s) => s.done).length ===
                counts[i],
            ).length
          }{" "}
          / {items.length} done
        </b>
        {editor}
      </div>
      <div className="card">
        {items.map(([name, full, target, mode, id], i) => {
          const saved = log.sets?.[id] || [],
            sets = Array.from({ length: counts[i] }, (_, j) => saved[j] || {});
          const completed = sets.filter((s) => s.done).length;
          const save = (rows) => update({ sets: { ...log.sets, [id]: rows } });
          const edit = (j, patch) =>
            save(sets.map((s, k) => (j === k ? { ...s, ...patch } : s)));
          const weighted = !mode || mode === "assist",
            unit =
              mode === "side" ? "reps/side" : mode === "sec" ? "sec" : "reps";
          const prior = previous?.sets?.[id];
          return (
            <article key={id}>
              <button
                className="exercise"
                aria-expanded={open === i}
                onClick={() => setOpen(open === i ? -1 : i)}
              >
                <span
                  className={
                    "tile " + (completed === sets.length ? "checked" : "")
                  }
                >
                  {completed === sets.length ? (
                    <Check />
                  ) : (
                    String(i + 1).padStart(2, "0")
                  )}
                </span>
                <span className="grow">
                  <strong>{name}</strong>
                  <small>
                    {sets.length} × {target} {unit}
                    {mode === "bw" ? " · Bodyweight" : ""}
                  </small>
                </span>
                <small>
                  {completed}/{sets.length}
                </small>
                <ChevronDown className={open === i ? "flip" : ""} />
              </button>
              {open === i && (
                <div className="rows">
                  <div className="set labels">
                    <span>Set</span>
                    <span>Last week</span>
                    <span>
                      {mode === "assist"
                        ? "Assist kg"
                        : weighted
                          ? "Kg"
                          : "Load"}
                    </span>
                    <span>{unit}</span>
                    <span>Done</span>
                  </div>
                  {sets.map((s, j) => {
                    const last = prior?.[j];
                    return (
                      <div className="set" key={j}>
                        <b>{j + 1}</b>
                        <small>
                          {last?.done && last.reps
                            ? (last.kg ? last.kg + " × " : "") + last.reps
                            : "—"}
                        </small>
                        {weighted ? (
                          <Numeric
                            label={"Set " + (j + 1) + " kg"}
                            decimal
                            value={s.kg}
                            onChange={(kg) => edit(j, { kg })}
                          />
                        ) : (
                          <small>BW</small>
                        )}
                        <Numeric
                          label={"Set " + (j + 1) + " " + unit}
                          value={s.reps}
                          onChange={(reps) => edit(j, { reps })}
                        />
                        <Tick
                          label={"Complete set " + (j + 1)}
                          done={s.done}
                          onClick={() => edit(j, { done: !s.done })}
                        />
                      </div>
                    );
                  })}
                  <div className="actions">
                    <button
                      className="accent"
                      onClick={() => save([...sets, {}])}
                    >
                      <Plus />
                      Add set
                    </button>
                    {sets.length > session.targets[i] && (
                      <button
                        onClick={() => {
                          if (
                            !Object.values(sets.at(-1)).some(Boolean) ||
                            confirm("Remove the last set and its entries?")
                          )
                            save(sets.slice(0, -1));
                        }}
                      >
                        <Minus />
                        Remove
                      </button>
                    )}
                    <small>Full plan · {full} sets</small>
                  </div>
                </div>
              )}
            </article>
          );
        })}
      </div>
      <p>{tip}</p>
    </section>
  );
}
const fields = [
  [Footprints, "Steps", "steps", "/ 10,000"],
  [Scale, "Body weight", "weight", "kg"],
  [Moon, "Sleep", "sleep", "hrs"],
  [Ruler, "Waist", "waist", "cm"],
  [Clock3, "Workout", "minutes", "min"],
];
export function Daily({ session, update, date, select }) {
  const { log, total, index } = session;
  return (
    <aside>
      <div className="heading">
        <h2>Daily stats</h2>
      </div>
      <div className="card stats">
        {fields.slice(0, total ? 5 : 4).map(([Icon, title, key, unit]) => (
          <label className="field" key={key}>
            <Icon />
            {title}
            <Numeric
              label={title}
              decimal={!["steps", "minutes"].includes(key)}
              value={log[key]}
              placeholder={key === "steps" ? "0" : "—"}
              onChange={(value) => update({ [key]: value })}
            />
            <small>{unit}</small>
          </label>
        ))}
        <label className="notes">
          <span>
            <NotebookPen />
            Notes
          </span>
          <textarea
            placeholder="How did you feel today?"
            value={log.notes || ""}
            onChange={(e) => update({ notes: e.target.value })}
          />
        </label>
      </div>
      {total > 0 && <Routine log={log} update={update} />}
      {!total && index >= 5 && (
        <button
          className="card next"
          onClick={() => select(add(date, 7 - index))}
        >
          <span>
            Up next · Mon, {short(add(date, 7 - index))}
            <strong>Upper Body</strong>
          </span>
          <ArrowRight />
        </button>
      )}
    </aside>
  );
}

const routine = [
  ["Treadmill warm-up", "5 min"],
  ["Dynamic mobility", "3–5 min"],
  ["Light practice sets", "5 min"],
  ["Weight training", "30–45 min"],
  ["Cooldown", "3–5 min"],
];
function Routine({ log, update }) {
  return (
    <div className="card routine">
      <h3>Gym routine</h3>
      {routine.map(([name, time], i) => (
        <div className="walk" key={name}>
          <strong>{name}</strong>
          <small>{time}</small>
          <Tick
            label={name}
            done={log.routine?.[i]}
            onClick={() =>
              update({ routine: { ...log.routine, [i]: !log.routine?.[i] } })
            }
          />
        </div>
      ))}
    </div>
  );
}
