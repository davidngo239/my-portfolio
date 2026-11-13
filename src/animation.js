export function blinkScale(time, offset = 0) {
  const phase = ((time + offset) % 4.7 + 4.7) % 4.7;
  return phase < 0.18 ? Math.max(0.06, Math.abs(phase - 0.09) / 0.09) : 1;
}
export function windAngle(time, offset = 0, strength = 0.035) {
  return Math.sin(time * 1.4 + offset) * strength + Math.sin(time * 2.3 + offset) * strength * 0.3;
}
