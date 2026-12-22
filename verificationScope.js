/**
 * Shared keys for independent CAPTCHA verifiers.
 * The default cooldown key deliberately remains the legacy user ID so
 * existing cooldown records continue to work after this upgrade.
 */
export function getVerificationChallengeKey(guildId, userId, verifierId = "default") {
  return [
    String(guildId || ""),
    String(userId || ""),
    String(verifierId || "default")
  ].join(":");
}

export function getVerificationCooldownKey(userId, verifierId = "default") {
  const user = String(userId || "");
  const verifier = String(verifierId || "default");
  return verifier === "default" ? user : user + ":" + verifier;
}
