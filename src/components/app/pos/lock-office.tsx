"use client";

import { useEffect } from "react";
import { closeBackOffice } from "@/server/actions/owner-pin";

/** On every visit to the register the back office closes, so getting back in always takes the owner PIN. */
export function LockOffice() {
  useEffect(() => {
    navigator.serviceWorker?.controller?.postMessage("clear-pages");
    closeBackOffice().catch(() => {}); // offline: the PIN check still expires on its own
  }, []);
  return null;
}
