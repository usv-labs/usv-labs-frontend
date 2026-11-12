/**
 * Isometric lab block from the prototype. Static placeholder until the
 * Three.js scene (glTF model of the room) is built.
 */
export function LabIllustration({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 360 320"
      className={className}
      role="img"
      aria-label="Ilustrație izometrică a unui laborator"
    >
      {/* left, right and top faces */}
      <polygon points="0,95 180,190 180,310 0,215" fill="#a81f2b" />
      <polygon points="180,190 360,95 360,215 180,310" fill="#7a1720" />
      <polygon points="0,95 180,0 360,95 180,190" fill="#dd323f" />
      {/* workstations on top */}
      <polygon points="82,70 110,55 138,70 110,85" fill="#f7d5d8" />
      <polygon points="132,96 160,81 188,96 160,111" fill="#f7d5d8" />
      <polygon points="182,122 210,107 238,122 210,137" fill="#f7d5d8" />
    </svg>
  );
}
