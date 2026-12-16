import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import path from "node:path";

export const alt = "Sinop — A tidier business, starting today.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OgImage() {
  const dir = path.join(process.cwd(), "src/assets/fonts");
  const [semi, regular] = await Promise.all([
    readFile(path.join(dir, "InstrumentSans-SemiBold.woff")),
    readFile(path.join(dir, "InstrumentSans-Regular.woff")),
  ]);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(160deg, #e9fbf5 0%, #f4f9e3 50%, #ffffff 100%)",
          fontFamily: "Instrument Sans",
          color: "#0e1116",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: 18,
              background: "#0e1116",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              position: "relative",
            }}
          >
            <div style={{ width: 34, height: 34, borderRadius: 999, border: "8px solid #fff", marginTop: 6, marginLeft: -4 }} />
            <div style={{ position: "absolute", top: 14, right: 14, width: 14, height: 14, borderRadius: 999, background: "#5ee6c3" }} />
          </div>
          <div style={{ fontSize: 56, fontWeight: 600, letterSpacing: -2 }}>sinop</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 88, fontWeight: 600, letterSpacing: -4, lineHeight: 1 }}>A tidier business,</div>
          <div style={{ fontSize: 88, fontWeight: 600, letterSpacing: -4, lineHeight: 1.05, color: "#0f7a65" }}>starting today.</div>
          <div style={{ marginTop: 28, fontSize: 30, fontWeight: 400, color: "#2a313b" }}>
            POS · Inventory · Website & Google listing, set up for you in one day.
          </div>
        </div>
        <div style={{ display: "flex", gap: 12, fontSize: 22, color: "#5b6470" }}>
          <span>For Philippine small businesses</span>
          <span>·</span>
          <span>Free to start</span>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: "Instrument Sans", data: semi, weight: 600, style: "normal" },
        { name: "Instrument Sans", data: regular, weight: 400, style: "normal" },
      ],
    },
  );
}
