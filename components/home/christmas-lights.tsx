import type { CSSProperties } from "react";
import styles from "./home.module.css";

const colors = ["#ff8736", "#f03943", "#ffd94a", "#42c779"];
const lights = [
  { position: 11, depth: .63, angle: -14 },
  { position: 30, depth: .92, angle: -7 },
  { position: 50, depth: 1, angle: 0 },
  { position: 70, depth: .92, angle: 7 },
  { position: 89, depth: .63, angle: 14 },
];

export function ChristmasLights() {
  return (
    <div className={styles.christmasLights} aria-hidden="true">
      {[0, 1, 2].map((strand) => (
        <div key={strand} className={styles.christmasWire}>
          {lights.map(({ position, depth, angle }, index) => (
            <span key={position} className={styles.christmasBulb} style={{
              left: `${position}%`,
              "--bulb-drop": depth,
              "--bulb-angle": `${angle}deg`,
              "--bulb-color": colors[(index + strand) % colors.length],
              "--bulb-delay": `${((index * 2 + strand) % 5) * 100}ms`,
            } as CSSProperties} />
          ))}
        </div>
      ))}
    </div>
  );
}
