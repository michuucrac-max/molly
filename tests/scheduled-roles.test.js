import test from "node:test";
import assert from "node:assert/strict";
import {
  isScheduledRoleDue,
  parseScheduledRoleDate,
  scheduledRoleSlashCommands
} from "../scheduledRoleFeatures.js";
import { PermissionFlagsBits } from "discord.js";

test("role schedule command is available to members with Manage Roles", () => {
  const command = scheduledRoleSlashCommands[0];
  assert.equal(command.name, "role-schedule");
  assert.equal(command.default_member_permissions, String(PermissionFlagsBits.ManageRoles));
  assert.deepEqual(command.options.map(option => option.name), ["add", "list", "remove"]);
});

test("DD-MM dates are stored as annual recurring dates", () => {
  assert.deepEqual(parseScheduledRoleDate("12-12"), {
    date: "12-12",
    repeatYearly: true,
    day: 12,
    month: 12
  });
  assert.deepEqual(parseScheduledRoleDate("3-7"), {
    date: "03-07",
    repeatYearly: true,
    day: 3,
    month: 7
  });
});

test("YYYY-MM-DD dates are stored as one-time dates", () => {
  assert.deepEqual(parseScheduledRoleDate("2027-12-12"), {
    date: "2027-12-12",
    repeatYearly: false,
    day: 12,
    month: 12,
    year: 2027
  });
});

test("invalid dates and impossible calendar days are rejected", () => {
  for (const value of ["", "12/12", "31-04", "00-12", "12-00", "2027-02-29", "2027-13-01", "2027-00-10", "2027-12-32"]) {
    assert.equal(parseScheduledRoleDate(value), null, value);
  }
  assert.ok(parseScheduledRoleDate("29-02"), "29 February can recur in leap years");
  assert.ok(parseScheduledRoleDate("2028-02-29"), "2028 is a leap year");
});

test("annual role schedules are due once on their month and day", () => {
  const schedule = { date: "12-12", repeatYearly: true, lastRunDate: null };
  assert.equal(isScheduledRoleDue(schedule, "2026-12-11"), false);
  assert.equal(isScheduledRoleDue(schedule, "2026-12-12"), true);
  assert.equal(isScheduledRoleDue(schedule, "2026-12-13"), true, "recovers a missed annual date later in the same year");
  assert.equal(isScheduledRoleDue({ ...schedule, lastRunDate: "2026-12-12" }, "2026-12-13"), false);
  assert.equal(isScheduledRoleDue(schedule, "2027-12-11"), false);
  assert.equal(isScheduledRoleDue(schedule, "2027-12-12"), true);
  assert.equal(isScheduledRoleDue(schedule, "2027-12-13"), true);
});

test("annual DD-MM comparison uses the correct month and day order", () => {
  const schedule = { date: "03-07", repeatYearly: true, lastRunDate: null };
  assert.equal(isScheduledRoleDue(schedule, "2027-07-02"), false);
  assert.equal(isScheduledRoleDue(schedule, "2027-07-03"), true);
  assert.equal(isScheduledRoleDue(schedule, "2027-07-04"), true);
});

test("annual leap-day roles are only due on leap years", () => {
  const schedule = { date: "29-02", repeatYearly: true, lastRunDate: null };
  assert.equal(isScheduledRoleDue(schedule, "2027-02-28"), false);
  assert.equal(isScheduledRoleDue(schedule, "2028-02-29"), true);
  assert.equal(isScheduledRoleDue(schedule, "2028-03-01"), true, "recovers a missed leap-day task in the same leap year");
  assert.equal(isScheduledRoleDue(schedule, "2027-03-01"), false);
});

test("one-time assignments run on or after their date until completed", () => {
  const schedule = { date: "2027-12-12", repeatYearly: false, completedAt: null };
  assert.equal(isScheduledRoleDue(schedule, "2027-12-11"), false);
  assert.equal(isScheduledRoleDue(schedule, "2027-12-12"), true);
  assert.equal(isScheduledRoleDue(schedule, "2027-12-13"), true);
  assert.equal(isScheduledRoleDue({ ...schedule, completedAt: 123 }, "2027-12-13"), false);
});
