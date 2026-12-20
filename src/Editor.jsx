import React, { useState } from "react";
import { ArrowUp, ArrowDown, Trash2, Plus, Pencil } from "lucide-react";
import { Dialog } from "./Tools";
import { days, dateKey, short, plan } from "./plan";

export default function Editor({ session, date, apply, clear }) {
  const [draft, set] = useState(null),
    [repeat, setRepeat] = useState(false),
    [focus, edit] = useState(-1);
  const items = draft?.items || [];
  function start() {
    setRepeat(false);
    edit(-1);
    set({
      name: session.name,
      duration: session.duration || "30",
      items: session.items,
    });
  }
  function change(i, patch) {
    const next = items.slice();
    next[i] = Object.assign([...next[i]], patch, { 5: true });
    set({ ...draft, items: next });
  }
  function move(i, j) {
    const next = items.slice();
    next.splice(j, 0, ...next.splice(i, 1));
    edit(j);
    set({ ...draft, items: next });
  }
  function remove(i) {
    const next = items.filter((_, k) => k !== i);
    set({ ...draft, items: next });
    edit(-1);
  }
  function submit(e) {
    e.preventDefault();
    const invalid = items.findIndex(
      ([name, n, target]) =>
        !name.trim() ||
        !Number.isInteger(n) ||
        n < 1 ||
        n > 100 ||
        !target.trim(),
    );
    if (invalid >= 0) {
      edit(invalid);
      return alert("Enter a name, 1–100 sets and a target.");
    }
    const lost = session.items.some(
      (item) =>
        session.log.sets?.[item[4]]?.length &&
        !items.some((x) => x[4] === item[4]),
    );
    if (
      lost &&
      !confirm(
        "Delete removed exercises and their recorded sets for " +
          short(date) +
          "?",
      )
    )
      return;
    apply(
      {
        ...draft,
        name: items.length
          ? draft.name.trim() === "Rest Day"
            ? "Workout"
            : draft.name.trim() || "Workout"
          : "Rest Day",
      },
      repeat,
    );
    set(null);
  }
  return (
    <>
      <button className="customize" aria-label="Edit workout" onClick={start}>
        <Pencil />
        Edit<span>workout</span>
      </button>
      {draft && (
        <Dialog title={"Edit · " + short(date)} close={() => set(null)}>
          <form onSubmit={submit}>
            <div className="work-fields">
              <label>
                Workout name
                <input
                  required
                  maxLength={45}
                  value={draft.name}
                  onChange={(e) => set({ ...draft, name: e.target.value })}
                />
              </label>
              <label>
                Minutes
                <input
                  required
                  maxLength={12}
                  value={draft.duration}
                  onChange={(e) => set({ ...draft, duration: e.target.value })}
                />
              </label>
            </div>
            {items.map(([name, n, target, mode, id], i) => (
              <div className="edit-row" key={id}>
                <div className="edit-title">
                  <button
                    type="button"
                    onClick={() => edit(focus === i ? -1 : i)}
                  >
                    <Pencil />
                    {name || "New exercise"}
                  </button>
                  <button
                    type="button"
                    aria-label={"Move up " + name}
                    disabled={!i}
                    onClick={() => move(i, i - 1)}
                  >
                    <ArrowUp />
                  </button>
                  <button
                    type="button"
                    aria-label={"Move down " + name}
                    disabled={i === items.length - 1}
                    onClick={() => move(i, i + 1)}
                  >
                    <ArrowDown />
                  </button>
                  <button
                    type="button"
                    aria-label={"Delete " + name}
                    onClick={() => remove(i)}
                  >
                    <Trash2 />
                  </button>
                </div>
                {focus === i && (
                  <>
                    <input
                      aria-label="Exercise name"
                      autoFocus
                      placeholder="Exercise name"
                      maxLength={70}
                      value={name}
                      onChange={(e) => change(i, { 0: e.target.value })}
                    />
                    <div className="work-fields">
                      <label>
                        Tracking
                        <select
                          value={mode || ""}
                          onChange={(e) => change(i, { 3: e.target.value })}
                        >
                          <option value="">Weight + reps</option>
                          <option value="bw">Bodyweight</option>
                          <option value="assist">Assisted kg</option>
                          <option value="sec">Seconds</option>
                          <option value="side">Reps per side</option>
                        </select>
                      </label>
                      <label>
                        Sets
                        <input
                          type="number"
                          min="1"
                          max="100"
                          value={n || ""}
                          onChange={(e) =>
                            change(i, { 1: Number(e.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Target
                        <input
                          maxLength={20}
                          value={target}
                          onChange={(e) => change(i, { 2: e.target.value })}
                        />
                      </label>
                    </div>
                  </>
                )}
              </div>
            ))}
            <button
              type="button"
              className="accent add"
              disabled={items.length >= 100}
              onClick={() => {
                set({
                  ...draft,
                  items: [
                    ...items,
                    ["", 3, "8–12", "", crypto.randomUUID(), true],
                  ],
                });
                edit(items.length);
              }}
            >
              <Plus />
              Add exercise
            </button>
            <label>
              Apply changes to
              <select
                value={repeat ? "weekly" : "once"}
                onChange={(e) => setRepeat(e.target.value === "weekly")}
              >
                <option value="once">Only {short(date)}</option>
                <option value="weekly">
                  This and future {days[session.index]}s
                </option>
              </select>
            </label>
            <p>
              Edited exercises use your set targets. Existing logged sets are
              kept. Remove all exercises to make this a rest day.
            </p>
            <div className="options">
              <button
                type="button"
                onClick={() => {
                  edit(-1);
                  const base = plan[session.index];
                  set({
                    name: base.name,
                    duration: base.duration || "30",
                    items: base.items.map(([a, b, c, d], i) => [
                      a,
                      b,
                      c,
                      d || "",
                      String(i),
                    ]),
                  });
                }}
              >
                Reset plan
              </button>
              <button className="primary">Save workout</button>
            </div>
            <button
              type="button"
              className="delete-day"
              onClick={() => {
                if (
                  confirm(
                    "Clear all logs and one-day edits for " +
                      dateKey(date) +
                      "? Weekly templates will remain.",
                  )
                ) {
                  clear();
                  set(null);
                }
              }}
            >
              Clear this day’s log
            </button>
          </form>
        </Dialog>
      )}
    </>
  );
}
