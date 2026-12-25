import test from "node:test";
import fs from "node:fs";
import assert from "node:assert/strict";
import {
  babelTowerSlashCommands,
  getBabelTowerCooldownRemaining,
  normalizeBabelBlockMessage,
  sortBabelTowerBlocks,
  normalizeBabelLetterShape,
  normalizeBabelLetterColor,
  rebaseBabelNumberingState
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
  assert.equal(command.options[1].name, "shape");
  assert.deepEqual(command.options[1].choices.map(choice => choice.value),
    ["sheet", "heart", "circle", "puppy", "flower"]);
  assert.equal(command.options[2].name, "color");
  assert.equal(command.options[2].min_length, 7);
  assert.equal(command.options[2].max_length, 7);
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

test("Babel letter design defaults to a white paper sheet and validates user choices", () => {
  assert.equal(normalizeBabelLetterShape(undefined), "sheet");
  assert.equal(normalizeBabelLetterShape("HEART"), "heart");
  assert.equal(normalizeBabelLetterShape("unknown-shape"), "sheet");
  assert.equal(normalizeBabelLetterColor(undefined), "#ffffff");
  assert.equal(normalizeBabelLetterColor("#D9B8FF"), "#d9b8ff");
  assert.equal(normalizeBabelLetterColor("red"), "#ffffff");
});

test("Babel numbering migration moves the former block #2 to #1 when test #1 was already removed", () => {
  const source = {
    totalBlocks: 5,
    nextNumber: 6,
    blocks: [2, 3, 4, 5].map(number => ({
      number, userId: "123456789012345678", username: "Persona",
      message: "Mensaje " + number, createdAt: number * 1000
    })),
    cooldowns: { "123456789012345678": 5000 },
    panels: {}
  };
  const result = rebaseBabelNumberingState(source);
  assert.equal(result.migrated, true);
  assert.equal(result.shiftedBlocks, 4);
  assert.deepEqual(result.state.blocks.map(block => block.number), [1, 2, 3, 4]);
  assert.equal(result.state.blocks[0].message, "Mensaje 2");
  assert.equal(result.state.totalBlocks, 4);
  assert.equal(result.state.nextNumber, 5);
  assert.equal(result.state.numberingVersion, 2);
  assert.equal(result.state.cooldowns["123456789012345678"], 5000);
  assert.deepEqual(source.blocks.map(block => block.number), [2, 3, 4, 5],
    "Numbering migration must not mutate the source snapshot.");
});

test("Babel numbering migration removes the old test #1 and closes the numbering gap", () => {
  const source = {
    totalBlocks: 3,
    nextNumber: 4,
    blocks: [1, 2, 3].map(number => ({
      number, userId: "123456789012345678", username: "Persona",
      message: number === 1 ? "Mensaje de prueba" : "Mensaje real " + number,
      createdAt: number * 1000
    }))
  };
  const result = rebaseBabelNumberingState(source);
  assert.deepEqual(result.state.blocks.map(block => block.number), [1, 2]);
  assert.equal(result.state.blocks[0].message, "Mensaje real 2");
  assert.equal(result.state.totalBlocks, 2);
  assert.equal(result.state.nextNumber, 3);
});

test("Babel numbering migration is idempotent after its version marker is stored", () => {
  const first = rebaseBabelNumberingState({
    totalBlocks: 2,
    nextNumber: 3,
    blocks: [{ number: 2, userId: "123456789012345678", username: "Persona", message: "Primero" }]
  });
  const second = rebaseBabelNumberingState(first.state);
  assert.equal(second.migrated, false);
  assert.equal(second.state.blocks[0].number, 1);
  assert.equal(second.state.totalBlocks, 1);
  assert.equal(second.state.nextNumber, 2);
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


test("Babel letter animations dismiss the envelope and fold the letter before closing", () => {
  const script = fs.readFileSync("web/public/babel.js", "utf8");
  const styles = fs.readFileSync("web/public/babel.css", "utf8");
  assert.ok(script.includes("function finishBlockCardClose()"));
  assert.ok(script.includes('event.animationName !== "babel-letter-fold"'));
  assert.ok(styles.includes(".babel-letter-overlay.is-paper-visible .babel-envelope"));
  assert.ok(styles.includes("@keyframes babel-envelope-disappear"));
  assert.ok(styles.includes("@keyframes babel-envelope-return"));
  assert.ok(styles.includes("@keyframes babel-envelope-close-flap"));
  assert.ok(styles.includes("@keyframes babel-letter-fold"));
});

test("Babel share links publish a large image preview", () => {
  const page = fs.readFileSync("web/public/babel.html", "utf8");
  assert.ok(page.includes('property="og:image" content="https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project.jpg/960px-Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project.jpg"'));
  assert.ok(page.includes('name="twitter:card" content="summary_large_image"'));
  assert.ok(page.includes('name="twitter:image" content="https://thumb.wikimedia.org/wikipedia/commons/thumb/5/50/Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project.jpg/960px-Pieter_Bruegel_the_Elder_-_The_Tower_of_Babel_%28Vienna%29_-_Google_Art_Project.jpg"'));
  assert.equal((page.match(/property="og:site_name"/g) || []).length, 1);
  assert.equal((page.match(/property="og:type"/g) || []).length, 1);
});
