import test from "node:test";
import assert from "node:assert/strict";
import {
  babelTowerSlashCommands,
  getBabelTowerCooldownRemaining,
  normalizeBabelBlockMessage,
  sortBabelTowerBlocks,
  removeBabelTestBlock
} from "../babelTowerFeatures.js";
import {
  buildBabelMasonryCourses,
  getBabelMasonryPattern,
  getBabelMasonryUnitCount
} from "../web/public/babelMasonry.js";

test("the Babel Tower command is public and supports optional direct contributions", () => {
  const command = babelTowerSlashCommands[0];
  assert.equal(command.name, "babel");
  assert.ok(command.default_member_permissions == null);
  assert.equal(command.options[0].name, "message");
  assert.equal(command.options[0].required, false);
  assert.equal(command.options[0].max_length, 180);
});

test("Babel Tower messages are sanitized without breaking ordinary custom text", () => {
  assert.equal(
    normalizeBabelBlockMessage("Un pequeño mensaje para todos"),
    "Un pequeño mensaje para todos"
  );
  assert.equal(
    normalizeBabelBlockMessage("  Hola   @everyone\n<@123456789012345678>  "),
    "Hola everyone [usuario]"
  );
  assert.equal(
    normalizeBabelBlockMessage("Mira <@&123456789012345678> en <#123456789012345678>"),
    "Mira [rol] en [canal]"
  );
  assert.equal(normalizeBabelBlockMessage("   "), "");
});

test("Babel Tower block messages respect the 180 character limit", () => {
  assert.equal(normalizeBabelBlockMessage("A".repeat(220)).length, 180);
});

test("Babel Tower cooldown is global-hour based and expires at 60 minutes", () => {
  const now = 10_000_000;
  assert.equal(getBabelTowerCooldownRemaining(0, now), 0);
  assert.equal(getBabelTowerCooldownRemaining(now - 59 * 60 * 1000, now), 60 * 1000);
  assert.equal(getBabelTowerCooldownRemaining(now - 60 * 60 * 1000, now), 0);
  assert.equal(getBabelTowerCooldownRemaining(now - 61 * 60 * 1000, now), 0);
});

test("legacy Babel blocks are ordered by number so older messages settle at the foundation", () => {
  const unordered = [
    { number: 7, message: "nuevo" },
    { number: 2, message: "antiguo" },
    { number: 5, message: "medio" }
  ];
  assert.deepEqual(
    sortBabelTowerBlocks(unordered).map(block => block.number),
    [2, 5, 7]
  );
  assert.deepEqual(
    sortBabelTowerBlocks(unordered, true, 2).map(block => block.number),
    [7, 5]
  );
  assert.deepEqual(
    unordered.map(block => block.number),
    [7, 2, 5],
    "Sorting the tower must not mutate the saved block array."
  );
});

test("the test message block #1 is removed without changing the remaining block numbers", () => {
  const source = [
    { number: 1, message: "mensaje de prueba" },
    { number: 2, message: "mensaje real" },
    { number: 3, message: "otro mensaje" }
  ];
  const result = removeBabelTestBlock(source, 1);
  assert.equal(result.removedCount, 1);
  assert.deepEqual(result.blocks.map(block => block.number), [2, 3]);
  assert.equal(result.blocks[0].message, "mensaje real");
  assert.deepEqual(source.map(block => block.number), [1, 2, 3]);
});



test("Babel masonry uses twelve modular units and alternating real running-bond courses", () => {
  const base = getBabelMasonryPattern(0, 12);
  const alternate = getBabelMasonryPattern(1, 12);
  assert.deepEqual(base, [2, 3, 2, 3, 2]);
  assert.deepEqual(alternate, [1, 2, 3, 2, 3, 1]);
  assert.equal(base.reduce((sum, span) => sum + span, 0), 12);
  assert.equal(alternate.reduce((sum, span) => sum + span, 0), 12);
  const joints = pattern => pattern.slice(0, -1).reduce((out, span) => {
    out.push((out.at(-1) || 0) + span);
    return out;
  }, []);
  assert.deepEqual(joints(base).filter(value => joints(alternate).includes(value)), [],
    "Vertical joints must not align in adjacent courses.");
});

test("Babel masonry builds five full bricks then four stretchers and two small closures", () => {
  const blocks = Array.from({ length: 11 }, (_, index) => ({ number: index + 1 }));
  const courses = buildBabelMasonryCourses(blocks, 12);
  assert.equal(courses.length, 2);
  assert.equal(courses[0].bricks.length, 5);
  assert.equal(courses[1].bricks.length, 6);
  assert.deepEqual(courses[0].spans, [2, 3, 2, 3, 2]);
  assert.deepEqual(courses[1].bricks.map(brick => brick.kind),
    ["closure", "stretcher", "stretcher", "stretcher", "stretcher", "closure"]);
  assert.deepEqual(courses.flatMap(course => course.bricks).map(brick => brick.block.number),
    blocks.map(block => block.number));
});

test("Babel masonry has a compact ten-unit mobile bond and keeps the top course partial", () => {
  assert.equal(getBabelMasonryUnitCount(760), 10);
  assert.equal(getBabelMasonryUnitCount(761), 12);
  assert.deepEqual(getBabelMasonryPattern(0, 10), [2, 2, 2, 2, 2]);
  assert.deepEqual(getBabelMasonryPattern(1, 10), [1, 2, 2, 2, 2, 1]);
  const courses = buildBabelMasonryCourses(
    Array.from({ length: 7 }, (_, index) => ({ number: index + 1 })), 10
  );
  assert.equal(courses[0].isComplete, true);
  assert.equal(courses[1].isComplete, false);
  assert.deepEqual(courses[1].spans, [1, 2]);
});
