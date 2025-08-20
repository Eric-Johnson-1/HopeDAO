import { ImageResponse } from "next/og";

// Route segment config
export const size = { width: 32, height: 32 };
export const contentType = "image/png";

/**
 * Dynamically generated favicon for HopeDAO.
 * Renders a green heart on a dark rounded-rect background.
 */
export default function Icon() {
    return new ImageResponse(
        (
            <div
                style={{
                    fontSize: 22,
                    background: "linear-gradient(135deg, #059669, #10b981)",
                    width: "100%",
                    height: "100%",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    borderRadius: 8,
                    color: "white",
                }}
            >
                ♥
            </div>
        ),
        { ...size },
    );
}
