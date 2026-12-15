import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// PNG version of brand/logos/1-tuldok/icon-light.svg for iOS home screens.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", background: "#0e1116", display: "flex", position: "relative" }}>
        <div
          style={{
            position: "absolute",
            left: 44,
            top: 54,
            width: 82,
            height: 82,
            borderRadius: 999,
            border: "20px solid #ffffff",
          }}
        />
        <div style={{ position: "absolute", left: 115, top: 34, width: 31, height: 31, borderRadius: 999, background: "#5ee6c3" }} />
      </div>
    ),
    size,
  );
}
