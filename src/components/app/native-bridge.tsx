"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { registerPushToken } from "@/server/actions/push";
import { isNative } from "@/lib/native";

type PushPlugin = {
  checkPermissions(): Promise<{ receive: string }>;
  requestPermissions(): Promise<{ receive: string }>;
  register(): Promise<void>;
  createChannel(c: { id: string; name: string; importance: number; sound?: string; vibration?: boolean }): Promise<void>;
  addListener(ev: string, fn: (e: never) => void): Promise<{ remove: () => void }>;
};

// OFF until Firebase is set up. Calling register() in an APK without google-services.json kills the whole app
// (a native crash that try/catch cannot stop), so this stays opt-in.
const PUSH_ENABLED = process.env.NEXT_PUBLIC_PUSH_ENABLED === "1";

/**
 * Inside the Android app only: asks for notification permission, sends this phone's push token to Sinop,
 * and opens the right page when the owner taps a notification. Renders nothing; does nothing in a normal browser.
 */
export function NativeBridge() {
  const router = useRouter();
  useEffect(() => {
    if (!PUSH_ENABLED || !isNative()) return;
    const push = (window as unknown as { Capacitor?: { Plugins?: { PushNotifications?: PushPlugin } } }).Capacitor?.Plugins?.PushNotifications;
    if (!push) return;
    const handles: { remove: () => void }[] = [];
    let alive = true;
    (async () => {
      try {
        await push.createChannel({ id: "orders", name: "New orders", importance: 5, vibration: true }).catch(() => {});
        let p = await push.checkPermissions();
        if (p.receive === "prompt") p = await push.requestPermissions();
        if (p.receive !== "granted" || !alive) return;
        handles.push(await push.addListener("registration", ((t: { value: string }) => void registerPushToken(t.value, "android")) as never));
        handles.push(
          await push.addListener("pushNotificationActionPerformed", ((a: { notification?: { data?: { path?: string } } }) => {
            const path = a.notification?.data?.path;
            // Only open pages inside our own back office.
            if (typeof path === "string" && /^\/app(\/[a-z-]*)?$/.test(path)) router.push(path);
          }) as never),
        );
        await push.register();
      } catch {
        /* push is optional: the app works without it */
      }
    })();
    return () => {
      alive = false;
      handles.forEach((h) => h.remove());
    };
  }, [router]);
  return null;
}
