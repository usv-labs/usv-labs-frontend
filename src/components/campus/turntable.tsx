import { useFrame } from "@react-three/fiber";
import { type ReactNode, useRef } from "react";
import type { Group } from "three";

/** Slowly turns its children around the vertical axis. */
export function Turntable({
  spinning,
  children,
}: {
  spinning: boolean;
  children: ReactNode;
}) {
  const group = useRef<Group>(null);
  useFrame((_, delta) => {
    if (spinning && group.current) group.current.rotation.y += delta * 0.06;
  });
  return <group ref={group}>{children}</group>;
}
