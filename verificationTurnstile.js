const VERIFY_URL="https://challenges.cloudflare.com/turnstile/v0/siteverify";

export class TurnstileVerificationError extends Error {
  constructor(message,status=400,codes=[]){
    super(message);
    this.name="TurnstileVerificationError";
    this.status=status;
    this.codes=Array.isArray(codes)?codes:[];
  }
}

/**
 * Validates a Turnstile token from the server only.
 * The caller must bind expectedHostname, expectedAction and expectedCdata
 * to the current authenticated user/session and server-side challenge.
 */
export async function verifyTurnstileToken({
  token,
  secret,
  expectedHostname,
  expectedAction="bixie_verification",
  expectedCdata,
  remoteIp="",
  fetchImpl=globalThis.fetch,
  timeoutMs=8000
}={}){
  if(typeof secret!=="string"||secret.trim().length<10){
    throw new TurnstileVerificationError("Turnstile no está configurado en el servidor.",503);
  }
  if(typeof token!=="string"||token.length<20||token.length>2048){
    throw new TurnstileVerificationError("El token de verificación no es válido.",400);
  }
  if(typeof fetchImpl!=="function"){
    throw new TurnstileVerificationError("No está disponible el servicio de validación externa.",503);
  }
  const body=new URLSearchParams({secret:secret.trim(),response:token});
  if(remoteIp)body.set("remoteip",String(remoteIp).slice(0,64));
  let response;
  try{
    response=await fetchImpl(VERIFY_URL,{
      method:"POST",
      headers:{"content-type":"application/x-www-form-urlencoded"},
      body,
      signal:typeof AbortSignal!=="undefined"&&AbortSignal.timeout?AbortSignal.timeout(timeoutMs):undefined
    });
  }catch{
    throw new TurnstileVerificationError("No se pudo contactar el servicio de validación. Inténtalo de nuevo.",502);
  }
  if(!response?.ok){
    throw new TurnstileVerificationError("El servicio de validación no respondió correctamente.",502);
  }
  let result;
  try{result=await response.json();}
  catch{throw new TurnstileVerificationError("El servicio de validación devolvió una respuesta no válida.",502);}
  if(result?.success!==true){
    throw new TurnstileVerificationError("La comprobación de seguridad no fue aceptada. Completa un nuevo desafío.",400,result?.["error-codes"]||[]);
  }
  if(expectedHostname&&String(result.hostname||"").toLowerCase()!==String(expectedHostname).toLowerCase()){
    throw new TurnstileVerificationError("La comprobación se completó desde un dominio no autorizado.",400);
  }
  if(expectedAction&&result.action!==expectedAction){
    throw new TurnstileVerificationError("La acción de la comprobación no coincide.",400);
  }
  if(expectedCdata&&result.cdata!==expectedCdata){
    throw new TurnstileVerificationError("La comprobación no pertenece a este desafío.",400);
  }
  return {
    hostname:String(result.hostname||""),
    action:String(result.action||""),
    challengeTs:String(result.challenge_ts||""),
    cdata:String(result.cdata||"")
  };
}
