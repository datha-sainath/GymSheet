import React from "react";
// Seeded ridge and tree outlines stay identical across renders.
let seed = 372;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
function ridge(points, color, forest = 0) {
  let path = "M0 250";
  for (let i = 1; i < points.length; i++) {
    const [x, y] = points[i - 1],
      [end, h] = points[i];
    for (let j = x; j < end; j += 2) {
      const height =
        y +
        ((h - y) * (j - x)) / (end - x) +
        Math.sin(j * 0.12) * 1.8 +
        random() * 4;
      path += "L" + j + " " + Math.round(height);
      if (forest && random() > 0.45)
        path +=
          "l1 -" +
          Math.round(random() * forest + 2) +
          " 1 " +
          Math.round(forest / 2);
    }
  }
  return <path fill={color} d={path + "L1200 250Z"} />;
}
function pine(x, y, h) {
  let d = "M-1 0V-90H1V0";
  for (let i = 0; i < 17; i++) {
    const w = 2 + i * 0.93,
      top = -100 + i * 5;
    d += "M0 " + top;
    for (const side of [1, -1]) {
      for (let j = 1; j <= 6; j++)
        d += "L" + (side * w * j) / 6 + " " + (top + 2 * j + random() * 4);
      d += "L0 " + (top + 10) + "M0 " + top;
    }
  }
  return (
    <path
      key={x}
      transform={`translate(${x} ${y}) scale(${h / 100})`}
      d={d}
      fill="#171918"
    />
  );
}
export const landscape = (
  <svg
    className="art"
    viewBox="0 0 1200 240"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <defs>
      <radialGradient
        id="sunset"
        cx="63%"
        cy="48%"
        r="48%"
        gradientTransform="translate(0 -0.72) scale(1 2.5)"
      >
        <stop stopColor="#ffae54" />
        <stop offset=".25" stopColor="#fc7534" />
        <stop offset=".54" stopColor="#94432a" />
        <stop offset=".9" stopColor="#24201e" />
      </radialGradient>
      <linearGradient id="shade">
        <stop stopColor="#191a19" />
        <stop offset=".23" stopColor="#191a19" stopOpacity=".97" />
        <stop offset=".53" stopColor="#191a19" stopOpacity="0" />
        <stop offset=".68" stopColor="#191a19" stopOpacity="0" />
        <stop offset=".93" stopColor="#191a19" stopOpacity=".98" />
      </linearGradient>
      <filter id="grain">
        <feTurbulence baseFrequency=".52" numOctaves="3" stitchTiles="stitch" />
      </filter>
    </defs>
    <path fill="url(#sunset)" d="M0 0H1200V240H0Z" />
    <circle cx="748" cy="97" r="55" fill="#ffdb86" />
    {ridge(
      [
        [0, 120],
        [370, 90],
        [520, 110],
        [610, 66],
        [647, 88],
        [674, 85],
        [775, 121],
        [870, 62],
        [901, 76],
        [947, 39],
        [1200, 65],
      ],
      "#c85b2b",
    )}
    {ridge(
      [
        [0, 100],
        [413, 77],
        [513, 118],
        [574, 92],
        [646, 128],
        [700, 106],
        [760, 134],
        [814, 104],
        [843, 100],
        [924, 65],
        [1200, 100],
      ],
      "#994126",
    )}
    {ridge(
      [
        [0, 50],
        [430, 66],
        [522, 97],
        [571, 119],
        [604, 112],
        [735, 165],
        [858, 119],
        [963, 100],
        [1200, 100],
      ],
      "#662e20",
      5,
    )}
    {ridge(
      [
        [0, 100],
        [460, 140],
        [583, 168],
        [646, 161],
        [730, 185],
        [818, 140],
        [871, 133],
        [980, 71],
        [1200, 100],
      ],
      "#3d231c",
      10,
    )}
    {ridge(
      [
        [0, 140],
        [405, 93],
        [501, 150],
        [580, 163],
        [676, 194],
        [732, 210],
        [844, 178],
        [946, 134],
        [1200, 120],
      ],
      "#241e1b",
      16,
    )}
    {ridge(
      [
        [0, 156],
        [470, 149],
        [570, 199],
        [700, 226],
        [827, 210],
        [920, 166],
        [1200, 100],
      ],
      "#171918",
      12,
    )}
    {[
      420, 437, 455, 469, 490, 509, 550, 793, 836, 859, 875, 901, 930, 956, 981,
    ].map((x, i) =>
      pine(
        x,
        244,
        [160, 118, 180, 115, 131, 93, 71, 50, 74, 105, 81, 159, 130, 180, 124][
          i
        ],
      ),
    )}
    <path
      d="M624 52q6 -2 10 3q2 -6 9 -7M660 37q5 -1 8 3q3 -6 8 -6M651 64q4 -1 7 3q1 -4 6 -5"
      stroke="#40271c"
      strokeWidth="2"
      fill="none"
    />
    <path fill="url(#shade)" d="M0 0H1200V240H0Z" />
    <rect width="100%" height="100%" opacity=".09" filter="url(#grain)" />
  </svg>
);
