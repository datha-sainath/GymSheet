const record = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const date = (v) =>
  typeof v === "string" &&
  /^\d{4}-\d\d-\d\d$/.test(v) &&
  Number.isFinite(Date.parse(v));
const id = (v) => typeof v === "string" && /^(?:[0-9]+|[a-f0-9-]{36})$/.test(v);
const map = (v, check) =>
  record(v) && Object.entries(v).every(([k, x]) => check(k, x));
function workout(w) {
  return (
    record(w) &&
    typeof w.name === "string" &&
    typeof w.duration === "string" &&
    Array.isArray(w.items) &&
    w.items.length <= 100 &&
    w.items.every(
      (item) =>
        Array.isArray(item) &&
        typeof item[0] === "string" &&
        Number.isInteger(item[1]) &&
        item[1] > 0 &&
        item[1] <= 100 &&
        typeof item[2] === "string" &&
        [null, "", "bw", "side", "sec", "assist"].includes(item[3]) &&
        id(item[4]),
    )
  );
}
function entry(key, value) {
  if (key === "workout") return workout(value);
  if (key === "routine" || key === "walks")
    return map(value, (k, v) => id(k) && typeof v === "boolean");
  if (key === "sets")
    return map(
      value,
      (k, rows) =>
        id(k) &&
        Array.isArray(rows) &&
        rows.length <= 500 &&
        rows.every((row) =>
          map(row, (field, v) =>
            field === "done"
              ? typeof v === "boolean"
              : ["reps", "kg"].includes(field) && typeof v === "string",
          ),
        ),
    );
  return (
    ["steps", "minutes", "weight", "waist", "sleep", "notes"].includes(key) &&
    typeof value === "string"
  );
}
export function validJournal(data) {
  return (
    record(data) &&
    data.version === 1 &&
    date(data.start) &&
    typeof data.full === "boolean" &&
    map(data.logs, (key, v) => date(key) && map(v, entry)) &&
    (!data.templates ||
      map(data.templates, (key, w) => date(key) && workout(w)))
  );
}
