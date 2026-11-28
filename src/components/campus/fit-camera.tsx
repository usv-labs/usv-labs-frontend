import { useThree } from "@react-three/fiber";
import { useEffect } from "react";
import { PerspectiveCamera, Vector3 } from "three";

export const CAMERA_START = new Vector3(13, 16, 20);
export const CAMERA_TARGET = new Vector3(0, 0, 0);
/** Share of the card height the picture is moved up, clear of the caption. */
const LIFT = 0.1;

/**
 * Fits the campus in the card: moves the camera back on narrow (portrait)
 * cards and lifts the picture so the model sits above the caption.
 */
export function FitCamera() {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);

  useEffect(() => {
    const zoomOut = Math.max(1, 1.3 / (size.width / size.height));
    const offset = CAMERA_START.clone()
      .sub(CAMERA_TARGET)
      .multiplyScalar(zoomOut);
    camera.position.copy(CAMERA_TARGET).add(offset);
    camera.lookAt(CAMERA_TARGET);
    if (camera instanceof PerspectiveCamera) {
      const { width, height } = size;
      camera.setViewOffset(width, height, 0, height * LIFT, width, height);
      return () => camera.clearViewOffset();
    }
  }, [camera, size]);

  return null;
}
