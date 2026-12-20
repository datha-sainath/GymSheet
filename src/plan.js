export const days = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];
export const dateKey = (d) =>
  [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
export const parseDate = (s) => new Date(s + "T12:00:00");
export function add(d, n) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
}
export const weekday = (d) => (d.getDay() + 6) % 7;
export const monday = (d) => add(d, -weekday(d));
export const format = (d, options) => d.toLocaleDateString("en-US", options);
export const short = (d) => format(d, { month: "short", day: "numeric" });
export const walks = [
  ["Morning walk", 2500],
  ["Warm-up walk", 500],
  ["Walking breaks", 2000],
  ["After lunch", 1500],
  ["Evening walk", 1500],
  ["After dinner", 2000],
];
// Exercise, full sets, target, optional tracking mode
const row = ["Seated Cable Row", 2, "10–12"],
  shoulder = ["Machine Shoulder Press", 2, "10–12"],
  curls = ["Dumbbell Bicep Curls", 2, "10–12"],
  rope = ["Rope Tricep Pushdown", 2, "10–12"],
  legCurl = ["Seated Leg Curl", 3, "10–12"],
  plank = ["Plank", 2, "15–30", "sec"];
const rest = {
  name: "Rest Day",
  label: "Rest",
  tip: "Keep your walk easy and take breaks as needed.",
  items: [],
};
export const plan = [
  {
    name: "Upper Body",
    label: "Upper",
    duration: "50–60",
    tip: "Use manageable weights and controlled movements.",
    items: [
      ["Machine Chest Press", 3, "8–12"],
      ["Lat Pulldown", 3, "10–12"],
      row,
      shoulder,
      ["Dumbbell Lateral Raises", 2, "12–15"],
      curls,
      rope,
    ],
  },
  {
    name: "Lower Body + Abs",
    label: "Lower",
    duration: "40–50",
    tip: "Try a knee plank if a regular plank is difficult.",
    items: [
      ["Leg Press", 3, "10–12"],
      legCurl,
      ["Leg Extension", 2, "12–15"],
      ["Bodyweight Glute Bridge", 2, "12–15", "bw"],
      ["Standing Calf Raises", 3, "12–15"],
      plank,
      ["Dead Bug", 2, "8", "side"],
    ],
  },
  {
    name: "Push",
    label: "Push",
    duration: "40–50",
    tip: "Start push-ups on a wall or a high, stable support.",
    items: [
      ["Incline Push-ups", 2, "6–12", "bw"],
      ["Incline Dumbbell Press", 3, "8–12"],
      ["Pec Deck Machine", 2, "12–15"],
      shoulder,
      ["Dumbbell Lateral Raises", 3, "12–15"],
      rope,
      ["Overhead Cable Tricep Extension", 2, "10–12"],
    ],
  },
  {
    name: "Pull",
    label: "Pull",
    duration: "40–50",
    tip: "Keep your feet supported during hangs. Neutral-grip pulldowns can replace assisted pull-ups.",
    items: [
      ["Assisted Pull-ups", 3, "6–10", "assist"],
      ["Seated Cable Row", 3, "10–12"],
      ["Lat Pulldown", 2, "10–12"],
      ["Reverse Pec Deck", 2, "12–15"],
      curls,
      ["Hammer Curls", 2, "10–12"],
      ["Supported Dead Hang", 2, "10–20", "sec"],
    ],
  },
  {
    name: "Legs + Abs",
    label: "Legs",
    duration: "40–50",
    tip: "Once bench squats are comfortable, try goblet squats.",
    items: [
      ["Bodyweight Squat to Bench", 3, "10–12", "bw"],
      ["Leg Press", 2, "10–12"],
      legCurl,
      ["Glute Bridge", 3, "12–15"],
      ["Seated Calf Raises", 3, "12–15"],
      ["Machine Ab Crunch", 2, "12–15"],
      plank,
    ],
  },
  rest,
  rest,
];
export function summary(date, data) {
  const index = weekday(date),
    base = plan[index],
    log = data.logs[dateKey(date)] || {};
  const key = dateKey(date);
  const template = Object.keys(data.templates || {})
    .filter((k) => k <= key && weekday(parseDate(k)) === index)
    .sort()
    .at(-1);
  const custom = log.workout || data.templates?.[template];
  const workout = custom
    ? {
        ...custom,
        label: custom.items.length ? custom.name.slice(0, 6) : "Rest",
        tip: "",
      }
    : {
        ...base,
        items: base.items.map(([a, b, c, d], i) => [
          a,
          b,
          c,
          d || "",
          String(i),
        ]),
      };
  const week = Math.max(
    1,
    1 + Math.round((monday(date) - monday(parseDate(data.start))) / 604800000),
  );
  const limit = data.full || week >= 5 ? Infinity : week === 1 ? 1 : 2;
  const targets = workout.items.map(([, n, , , , manual]) =>
    manual ? n : Math.min(limit, n),
  );
  const counts = targets.map((target, i) =>
    Math.max(target, log.sets?.[workout.items[i][4]]?.length || 0),
  );
  const done = workout.items
    .map((item) => log.sets?.[item[4]] || [])
    .flat()
    .filter((s) => s?.done).length;
  const steps = Number(log.steps || 0);
  const total = counts.reduce((a, b) => a + b, 0);
  return {
    ...workout,
    index,
    log,
    week,
    targets,
    counts,
    done,
    total,
    steps,
    percent: Math.min(
      100,
      Math.round(total ? (100 * done) / total : Math.floor(steps / 100)),
    ),
  };
}
