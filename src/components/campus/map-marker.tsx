import { useEffect, useMemo } from "react";

import { canvasTexture } from "@/components/campus/canvas-texture";

const MARKER_HEIGHT = 0.55;
/** Canvas size of the marker: 128 px high, round for one or two letters. */
const SIZE = 128;
/** Space between the text and the edge of a pill marker (canvas px). */
const PADDING = 40;

function fontFor(text: string) {
  const fontSize = text.length > 1 ? 52 : 68;
  return `800 ${fontSize}px Inter, Arial, sans-serif`;
}

/** Canvas width: a circle for short markers, a padded pill for names. */
function widthFor(text: string) {
  if (text.length <= 2) return SIZE;
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return SIZE * 3;
  context.font = fontFor(text);
  return Math.ceil(context.measureText(text).width) + PADDING * 2;
}

/**
 * Round map marker with the building letter, floating over the building:
 * red for buildings with labs, dark for the rest. Long names get a pill.
 */
export function MapMarker({
  text,
  color,
  position,
}: {
  text: string;
  color: string;
  position: [number, number, number];
}) {
  const { texture, width } = useMemo(() => {
    const canvasWidth = widthFor(text);
    const result = canvasTexture(canvasWidth, SIZE, (context) => {
      context.fillStyle = color;
      context.strokeStyle = "#ffffff";
      context.lineWidth = 8;
      context.beginPath();
      context.roundRect(6, 6, canvasWidth - 12, SIZE - 12, (SIZE - 12) / 2);
      context.fill();
      context.stroke();
      context.fillStyle = "#ffffff";
      context.font = fontFor(text);
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(text, canvasWidth / 2, SIZE / 2 + 4);
    });
    return { texture: result, width: canvasWidth };
  }, [text, color]);

  useEffect(() => () => texture.dispose(), [texture]);

  return (
    <group position={position}>
      {/* thin stem down to the roof */}
      <mesh position={[0, -0.22, 0]} raycast={() => null}>
        <cylinderGeometry args={[0.01, 0.01, 0.3, 6]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.7} />
      </mesh>
      <sprite
        scale={[(MARKER_HEIGHT * width) / SIZE, MARKER_HEIGHT, 1]}
        raycast={() => null}
      >
        <spriteMaterial map={texture} transparent depthWrite={false} />
      </sprite>
    </group>
  );
}
