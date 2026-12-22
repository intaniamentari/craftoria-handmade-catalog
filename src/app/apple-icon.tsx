import { ImageResponse } from "next/og";
import { YarnBall } from "@/components/logo";

// The phone home-screen icon needs a PNG; this draws the same yarn ball. iOS rounds the corners itself.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#a00a3f" }}>
        <YarnBall px={180} />
      </div>
    ),
    size,
  );
}
