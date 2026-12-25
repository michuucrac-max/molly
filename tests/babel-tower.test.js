import test from "node:test";
import assert from "node:assert/strict";
import {
  babelTowerSlashCommands,
  getBabelTowerCooldownRemaining,
  normalizeBabelBlockMessage,
  sortBabelTowerBlocks,
  removeBabelTestBlock
} from "../babelTowerFeatures.js";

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

