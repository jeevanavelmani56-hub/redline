export const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
export const intersects = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
export const formatScore = value => String(Math.max(0, Math.floor(value))).padStart(6, "0");
export const approach = (value, target, amount) =>
  value < target ? Math.min(target, value + amount) : Math.max(target, value - amount);
export const isPressed = (input, ...aliases) => aliases.some(key => Boolean(input[key]));
