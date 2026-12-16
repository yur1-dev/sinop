import type { CapacitorConfig } from "@capacitor/cli";

// The app is a thin shell: it opens the Sinop web app (so every update ships instantly, no store review)
// and adds what a browser can't do: Bluetooth receipt printing and push notifications.
//
//   SINOP_APP_URL   where the web app lives, e.g. https://app.sinop.ph  (required)
//   SINOP_APP_MODE  "pos" = opens the register (for the counter tablet)   (default)
//                   "owner" = opens the back office (for the owner's phone)
const base = (process.env.SINOP_APP_URL ?? "").replace(/\/+$/, "");
if (!base) throw new Error("Set SINOP_APP_URL first, e.g.  $env:SINOP_APP_URL='https://app.sinop.ph'");
const url = new URL(base);
const isLocal = url.protocol === "http:";
if (isLocal && !["localhost", "10.0.2.2", "127.0.0.1"].includes(url.hostname) && !/^192\.168\./.test(url.hostname)) {
  throw new Error("Plain http is only allowed for local testing. Use https for anything real.");
}
const mode = process.env.SINOP_APP_MODE === "owner" ? "owner" : "pos";

const config: CapacitorConfig = {
  appId: mode === "owner" ? "ph.sinop.owner" : "ph.sinop.register",
  appName: mode === "owner" ? "Sinop Owner" : "Sinop Register",
  webDir: "www",
  server: {
    url: `${base}${mode === "owner" ? "/app" : "/pos"}`,
    cleartext: isLocal,
    // The app may only ever show our own site; anything else opens in the phone's browser.
    allowNavigation: [url.host],
  },
  android: { allowMixedContent: false },
  plugins: {
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};

export default config;
