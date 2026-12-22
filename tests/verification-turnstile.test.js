import test from "node:test";
import assert from "node:assert/strict";
import { verifyTurnstileToken, TurnstileVerificationError } from "../verificationTurnstile.js";

const valid={
  success:true,
  hostname:"bixie.example",
  action:"bixie_verification",
  cdata:"challenge-abc",
  challenge_ts:"2026-12-22T12:00:00.000Z"
};
function fakeFetch(result,status=200){
  return async (_url,options)=>{
    assert.equal(options.method,"POST");
    const params=new URLSearchParams(options.body);
    assert.equal(params.get("secret"),"test-secret");
    assert.equal(params.get("response"),"valid-turnstile-token");
    return {ok:status>=200&&status<300,json:async()=>result};
  };
}
const input={
  token:"valid-turnstile-token",
  secret:"test-secret",
  expectedHostname:"bixie.example",
  expectedAction:"bixie_verification",
  expectedCdata:"challenge-abc"
};

test("accepts a valid token bound to hostname, action and challenge",async()=>{
  const result=await verifyTurnstileToken({...input,fetchImpl:fakeFetch(valid)});
  assert.equal(result.hostname,"bixie.example");
  assert.equal(result.cdata,"challenge-abc");
});

test("rejects invalid or expired tokens returned by Siteverify",async()=>{
  await assert.rejects(
    verifyTurnstileToken({...input,fetchImpl:fakeFetch({success:false,"error-codes":["timeout-or-duplicate"]})}),
    error=>error instanceof TurnstileVerificationError&&error.status===400
  );
});

test("rejects a valid token from an unexpected hostname",async()=>{
  await assert.rejects(
    verifyTurnstileToken({...input,fetchImpl:fakeFetch({...valid,hostname:"attacker.example"})}),
    /dominio no autorizado/
  );
});

test("rejects a token with an unexpected action",async()=>{
  await assert.rejects(
    verifyTurnstileToken({...input,fetchImpl:fakeFetch({...valid,action:"other_action"})}),
    /acción de la comprobación/
  );
});

test("rejects a token bound to a different challenge",async()=>{
  await assert.rejects(
    verifyTurnstileToken({...input,fetchImpl:fakeFetch({...valid,cdata:"other-challenge"})}),
    /no pertenece a este desafío/
  );
});

test("fails closed when the secret is missing or the token is malformed",async()=>{
  await assert.rejects(verifyTurnstileToken({...input,secret:""}),error=>error.status===503);
  await assert.rejects(verifyTurnstileToken({...input,token:"bad"}),error=>error.status===400);
});

test("rejects upstream errors rather than issuing access",async()=>{
  await assert.rejects(
    verifyTurnstileToken({...input,fetchImpl:fakeFetch({},503)}),
    error=>error.status===502
  );
});
