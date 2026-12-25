import test from "node:test";
import assert from "node:assert/strict";
import {
  babelTowerSlashCommands,
  getBabelTowerCooldownRemaining,
  normalizeBabelBlockMessage
} from "../babelTowerFeatures.js";

test("the Babel Tower command is public and supports optional direct contributions", () => {
  const command = babelTowerSlashCommands[0];
  assert.equal(command.name, "babel");
  assert.equal(command.default_member_permissions, undefined);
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
