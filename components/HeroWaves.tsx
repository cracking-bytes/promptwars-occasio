"use client";

import SlicedWaves from "./SlicedWaves";
import { lowPowerDevice, useMotionReduced } from "@/lib/motionPref";

/** Rendered at 1× device pixels: the ribbons are soft-edged, so 2× costs 4× the fill-rate for no visible gain.
 * The hero's light ribbons (marigold, rani pink, indigo). Frozen into a still frame when motion is off or the device is low-power. */
export function HeroWaves({ className = "" }: { className?: string }) {
  const reduced = useMotionReduced();
  const still = reduced || lowPowerDevice();
  return (
    <SlicedWaves
      className={className}
      color1="#ffd9a8"
      color2="#ff5fa2"
      color3="#5b8cff"
      ribbons={3}
      spacing={28}
      perspective={0.45}
      blur={0.6}
      glow={1}
      position={0.78}
      mouseInteraction={!still}
      barWidth={0.5}
      ribbonHeight={0.26}
      spread={0.1}
      amplitude={0.1}
      frequency={1}
      curve={0.5}
      slices={0}
      speed={1}
      brightness={1.25}
      rotation={0}
      grain={0.08}
      fade={0}
      opacity={1}
      intro={!still}
      paused={still}
      lightMode={false}
      dpr={1}
    />
  );
}
