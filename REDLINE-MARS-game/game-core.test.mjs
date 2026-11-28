import test from "node:test";
import assert from "node:assert/strict";
import { clamp, intersects, formatScore, approach, isPressed } from "./game-core.mjs";

test("clamp keeps values within inclusive bounds", () => {
  assert.equal(clamp(-2, 0, 10), 0);
  assert.equal(clamp(12, 0, 10), 10);
  assert.equal(clamp(4, 0, 10), 4);
});
test("rectangle collision detects overlap but not edge-only contact", () => {
  assert.equal(intersects({x:0,y:0,w:10,h:10},{x:9,y:9,w:4,h:4}), true);
  assert.equal(intersects({x:0,y:0,w:10,h:10},{x:10,y:0,w:4,h:4}), false);
});
test("score formatting pads and floors non-negative values", () => {
  assert.equal(formatScore(42.9), "000042");
  assert.equal(formatScore(-3), "000000");
});
test("approach moves toward target without overshooting", () => {
  assert.equal(approach(2, 5, 1), 3);
  assert.equal(approach(4, 1, 9), 1);
});

test("input lookup accepts keyboard and touch-control aliases", () => {
  assert.equal(isPressed({left:true}, "ArrowLeft", "a", "left"), true);
  assert.equal(isPressed({boost:true}, "Shift", "boost"), true);
  assert.equal(isPressed({}, "jump", "Space"), false);
});
