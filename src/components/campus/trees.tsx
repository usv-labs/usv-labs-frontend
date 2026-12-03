import { useLayoutEffect, useRef } from "react";
import { type InstancedMesh, Object3D } from "three";

import type { Palette } from "@/components/campus/campus-palette";
import { BASE_THICKNESS } from "@/components/campus/scene-constants";
import { TREES } from "@/components/campus/tree-positions";

/** All trees as two instanced meshes (crowns and trunks): one draw call each. */
export function Trees({ palette }: { palette: Palette }) {
  const crowns = useRef<InstancedMesh>(null);
  const trunks = useRef<InstancedMesh>(null);

  useLayoutEffect(() => {
    const dummy = new Object3D();
    TREES.forEach(({ position: [x, z], scale }, index) => {
      dummy.scale.setScalar(scale);
      dummy.position.set(x, BASE_THICKNESS + 0.08 * scale, z);
      dummy.updateMatrix();
      trunks.current?.setMatrixAt(index, dummy.matrix);
      dummy.position.set(x, BASE_THICKNESS + 0.26 * scale, z);
      dummy.updateMatrix();
      crowns.current?.setMatrixAt(index, dummy.matrix);
    });
    if (crowns.current) crowns.current.instanceMatrix.needsUpdate = true;
    if (trunks.current) trunks.current.instanceMatrix.needsUpdate = true;
  }, []);

  return (
    <group>
      <instancedMesh
        ref={crowns}
        args={[undefined, undefined, TREES.length]}
        castShadow
        raycast={() => null}
      >
        <icosahedronGeometry args={[0.13, 1]} />
        <meshStandardMaterial
          color={palette.tree}
          roughness={0.9}
          flatShading
        />
      </instancedMesh>
      <instancedMesh
        ref={trunks}
        args={[undefined, undefined, TREES.length]}
        raycast={() => null}
      >
        <cylinderGeometry args={[0.02, 0.025, 0.16, 6]} />
        <meshStandardMaterial color={palette.trunk} roughness={1} />
      </instancedMesh>
    </group>
  );
}
