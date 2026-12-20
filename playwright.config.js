export default {
  webServer: process.env.TEST_URL
    ? undefined
    : {
        command: "vite preview --host 127.0.0.1",
        url: "http://127.0.0.1:4173",
        timeout: 12000,
      },
  use: {
    ...(process.env.IPHONE
      ? { browserName: "webkit", isMobile: true, hasTouch: true }
      : { channel: "chrome" }),
    baseURL: process.env.TEST_URL || "http://127.0.0.1:4173",
  },
  timeout: 25000,
  expect: { timeout: 3500 },
};
