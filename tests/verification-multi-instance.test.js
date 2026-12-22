import test from "node:test";
import assert from "node:assert/strict";
import {
  getVerificationChallengeKey,
  getVerificationCooldownKey
} from "../verificationScope.js";

const GUILD_ID = "111111111111111111";
const USER_ID = "222222222222222222";
const SECOND_GUILD_ID = "333333333333333333";
const VERIFIER_A = "aaaaaaaaaaaaaaaa";
const VERIFIER_B = "bbbbbbbbbbbbbbbb";

test("challenge state is isolated by guild, user and verifier", () => {
  const first = getVerificationChallengeKey(GUILD_ID, USER_ID, VERIFIER_A);
  const second = getVerificationChallengeKey(GUILD_ID, USER_ID, VERIFIER_B);
  const otherGuild = getVerificationChallengeKey(SECOND_GUILD_ID, USER_ID, VERIFIER_A);
  const otherUser = getVerificationChallengeKey(GUILD_ID, SECOND_GUILD_ID, VERIFIER_A);

  assert.equal(first, GUILD_ID + ":" + USER_ID + ":" + VERIFIER_A);
  assert.notEqual(first, second);
  assert.notEqual(first, otherGuild);
  assert.notEqual(first, otherUser);
});

test("the default verifier retains its legacy cooldown key", () => {
  assert.equal(getVerificationCooldownKey(USER_ID), USER_ID);
  assert.equal(getVerificationCooldownKey(USER_ID, "default"), USER_ID);
});

test("additional verifiers have independent cooldown keys", () => {
  const first = getVerificationCooldownKey(USER_ID, VERIFIER_A);
  const second = getVerificationCooldownKey(USER_ID, VERIFIER_B);

  assert.equal(first, USER_ID + ":" + VERIFIER_A);
  assert.equal(second, USER_ID + ":" + VERIFIER_B);
  assert.notEqual(first, second);
});
