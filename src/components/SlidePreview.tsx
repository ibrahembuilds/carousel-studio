// Lightweight CSS-only slide renderer for thumbnails (no Konva needed).
import type { Slide } from "@/lib/templates/schema";

export function SlidePreview({
  slide,
  width,
  height,
  displayWidth,
}: {
  slide: Slide;
  width: number;
  height: number;
  displayWidth: number;
}) {
  const scale = displayWidth / width;
  return (
    <div
      className="relative overflow-hidden"
      style={{ width: displayWidth, height: height * scale, background: slide.background }}
    >
      {slide.layers.map((l) => {
        const base: React.CSSProperties = {
          position: "absolute",
          left: l.x * scale,
          top: l.y * scale,
          width: l.width * scale,
          height: l.height * scale,
          opacity: l.opacity,
          transform: l.rotation ? `rotate(${l.rotation}deg)` : undefined,
          transformOrigin: "top left",
        };
        if (l.type === "text") {
          return (
            <div
              key={l.id}
              style={{
                ...base,
                color: l.fill,
                fontFamily: `${l.fontFamily}, ${l.fontFamily === "Playfair Display" ? "Georgia, serif" : "Arial, sans-serif"}`,
                fontSize: Math.max(2, l.fontSize * scale),
                fontWeight: l.fontStyle.includes("bold") ? 700 : 400,
                fontStyle: l.fontStyle.includes("italic") ? "italic" : "normal",
                textAlign: l.align,
                lineHeight: l.lineHeight,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                overflow: "hidden",
              }}
            >
              {l.text}
            </div>
          );
        }
        if (l.type === "shape") {
          return (
            <div
              key={l.id}
              style={{
                ...base,
                background: l.fill,
                borderRadius:
                  l.shape === "circle" ? "50%" : Math.max(0, l.cornerRadius * scale),
                border: l.stroke ? `${Math.max(1, l.strokeWidth * scale)}px solid ${l.stroke}` : undefined,
              }}
            />
          );
        }
        return (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={l.id}
            src={l.src}
            alt=""
            style={{
              ...base,
              objectFit: "cover",
              borderRadius: Math.max(0, l.cornerRadius * scale),
            }}
          />
        );
      })}
    </div>
  );
}
