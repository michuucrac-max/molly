import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const source = fs.readFileSync(new URL("../ticketFeatures.js", import.meta.url), "utf8");

test("tickets provide participant invitations, support assignment and closure reason", () => {
  assert.match(source, /molly_ticket_add_member:/);
  assert.match(source, /molly_ticket_add_member_select:/);
  assert.match(source, /setMaxValues\(10\)/);
  assert.match(source, /molly_ticket_close_reason:/);
  assert.match(source, /setMinLength\(5\)\.setMaxLength\(500\)/);
});

test("closing tickets removes participant access and transcripts preserve closure details", () => {
  const closeStart = source.indexOf("async function closeTicket");
  const reopenStart = source.indexOf("async function reopenTicket", closeStart);
  assert.ok(closeStart >= 0 && reopenStart > closeStart);
  const closeBody = source.slice(closeStart, reopenStart);
  assert.match(closeBody, /record\.closureReason = String\(closureReason/);
  assert.match(closeBody, /record\.participantIds/);
  assert.match(closeBody, /ViewChannel: false, SendMessages: false/);
  assert.match(source, /Motivo de cierre:/);
  assert.match(source, /Participantes autorizados:/);
});

test("reopening tickets restores authorized participants and the claimed ticket keeps its controls", () => {
  const reopenStart = source.indexOf("async function reopenTicket");
  const setupStart = source.indexOf("const setupOptions", reopenStart);
  const reopenBody = source.slice(reopenStart, setupStart);
  assert.match(reopenBody, /ViewChannel: true, SendMessages: true, ReadMessageHistory: true/);
  assert.match(reopenBody, /molly_ticket_add_member:/);
  assert.match(source, /molly_ticket_close_reason:/);
  assert.match(source, /setLabel\("Añadir participante"\)/);
});
