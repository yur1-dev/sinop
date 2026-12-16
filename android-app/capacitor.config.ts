import type { CapacitorConfig } from "@capacitor/cli";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";

// The app is a thin shell: it opens the Sinop web app (so every update ships instantly, no store review)
// and adds what a browser can't do: Bluetooth receipt printing and push notifications.
//
//   SINOP_APP_URL   where the web app lives, e.g. https://app.sinop.ph  (required)
//   SINOP_APP_MODE  "owner" = opens the back office (default; the register opens from Registers > Use this device)
//                   "pos" = opens the register straight away (a dedicated counter tablet)
const base = (process.env.SINOP_APP_URL ?? "").replace(/\/+$/, "");
if (!base) throw new Error("Set SINOP_APP_URL first, e.g.  $env:SINOP_APP_URL='https://app.sinop.ph'");
const url = new URL(base);
const isLocal = url.protocol === "http:";
if (isLocal && !["localhost", "10.0.2.2", "127.0.0.1"].includes(url.hostname) && !/^192\.168\./.test(url.hostname)) {
  throw new Error("Plain http is only allowed for local testing. Use https for anything real.");
}
const mode = process.env.SINOP_APP_MODE === "pos" ? "pos" : "owner";

const startPage = `${base}${mode === "owner" ? "/app" : "/pos"}`;

// Without Firebase's config file the push plugin crashes the app when the site asks it to register,
// so it is only put in the app once that file exists.
const hasFirebase = existsSync("android/app/google-services.json");

// The screen shown when the site cannot be reached. Written here so it knows the address.
mkdirSync("www", { recursive: true });
writeFileSync("www/offline.html", readFileSync("offline.template.html", "utf8").replaceAll("__START__", startPage).replaceAll("__REGISTER__", `${base}/pos`));

const config: CapacitorConfig = {
  // One app, one name, whatever the start page. (The native project must say the same: see android/app/build.gradle and strings.xml.)
  appId: "ph.sinop.app",
  appName: "Sinop",
  webDir: "www",
  server: {
    url: startPage,
    errorPath: "offline.html",
    cleartext: isLocal,
    // The app may only ever show our own site; anything else opens in the phone's browser.
    allowNavigation: [url.host],
  },
  // Keep the page out from under the status bar (time, signal, battery) and the gesture bar.
  android: {
    allowMixedContent: false,
    adjustMarginsForEdgeToEdge: "force",
    includePlugins: ["@capacitor/app", "@capacitor/browser", "capacitor-thermal-printer", ...(hasFirebase ? ["@capacitor/push-notifications"] : [])],
  },
  plugins: {
    PushNotifications: { presentationOptions: ["badge", "sound", "alert"] },
  },
};

export default config;
