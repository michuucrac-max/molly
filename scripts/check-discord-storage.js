import "dotenv/config";
import { createHash, randomBytes } from "node:crypto";
import {
  Client,
  GatewayIntentBits,
  PermissionFlagsBits,
  Events,
  ChannelType
} from "discord.js";

const DEFAULT_GUILD_ID="1567006531738804224";
const PREFIX="BIXIE_STORAGE_V1|";
const CHANNELS=["user-storage","server-storage","storage-backups"];
const REQUIRED=[
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.ManageMessages
];

function hash(value){return createHash("sha256").update(value).digest("hex");}
function findChannel(guild,channels,name){
  return [...channels.values()].find(channel=>
    channel?.type===ChannelType.GuildText &&
    channel.name===name &&
    String(channel.topic||"").startsWith(PREFIX)
  )||null;
}
function checkChannel(channel,guild,botMember){
  const bot=channel.permissionsFor(botMember);
  const missing=REQUIRED.filter(permission=>!bot?.has(permission));
  const everyone=channel.permissionOverwrites.cache.get(guild.id);
  const botOverwrite=channel.permissionOverwrites.cache.get(botMember.id);
  const problems=[];
  if(missing.length)problems.push("Faltan permisos del bot: "+missing.join(", "));
  if(!everyone?.deny.has(PermissionFlagsBits.ViewChannel))problems.push("@everyone no tiene denegado Ver canal.");
  if(!botOverwrite?.allow.has(PermissionFlagsBits.ManageMessages))problems.push("El permiso Administrar mensajes no está concedido explícitamente al bot.");
  return problems;
}
async function main(){
  const token=process.env.TOKEN||process.env.DISCORD_TOKEN;
  if(!token)throw new Error("Falta TOKEN o DISCORD_TOKEN.");
  const guildId=String(process.env.BIXIE_STORAGE_GUILD_ID||DEFAULT_GUILD_ID);
  const client=new Client({intents:[GatewayIntentBits.Guilds]});
  const probeMessages=[];
  try{
    const ready=new Promise((resolve,reject)=>{
      client.once(Events.ClientReady,resolve);
      client.once(Events.Error,reject);
      client.login(token).catch(reject);
    });
    await ready;
    const guild=await client.guilds.fetch(guildId);
    const channels=await guild.channels.fetch();
    const botMember=await guild.members.fetchMe();
    const results={};
    const found={};
    for(const name of CHANNELS){
      const channel=findChannel(guild,channels,name);
      if(!channel){results[name]={ok:false,error:"No se encontró el canal privado identificado por BXF."};continue;}
      found[name]=channel;
      const problems=checkChannel(channel,guild,botMember);
      results[name]={ok:problems.length===0,channelId:channel.id,problems};
    }
    const roundTrips={};
    for(const name of CHANNELS){
      const channel=found[name];
      if(!channel){roundTrips[name]={ok:false,error:"Canal no disponible."};continue;}
      const probe={
        format:"BIXIE_DISCORD_STORAGE_HEALTHCHECK",
        version:1,
        channel:name,
        nonce:randomBytes(16).toString("hex"),
        timestamp:new Date().toISOString()
      };
      const bytes=Buffer.from(JSON.stringify(probe)+"\n","utf8");
      const digest=hash(bytes);
      const marker="BIXIE_STORAGE_HEALTHCHECK_V1|"+name+"|"+digest;
      let message=null;
      try{
        message=await channel.send({
          content:marker,
          files:[{attachment:bytes,name:"bixie-storage-healthcheck.json"}],
          allowedMentions:{parse:[]}
        });
        probeMessages.push(message);
        const fetched=await channel.messages.fetch(message.id);
        const attachment=fetched.attachments.first();
        if(fetched.author.id!==client.user.id||fetched.content!==marker||!attachment){
          throw new Error("Discord no devolvió el mensaje o adjunto esperado.");
        }
        const response=await fetch(attachment.url,{signal:AbortSignal.timeout(30000)});
        if(!response.ok)throw new Error("No se pudo descargar el adjunto (HTTP "+response.status+").");
        const downloaded=Buffer.from(await response.arrayBuffer());
        if(downloaded.length!==bytes.length||hash(downloaded)!==digest){
          throw new Error("La lectura no coincide con la escritura (tamaño/hash).");
        }
        const decoded=JSON.parse(downloaded.toString("utf8"));
        if(decoded.nonce!==probe.nonce||decoded.channel!==name||decoded.format!=="BIXIE_DISCORD_STORAGE_HEALTHCHECK"){
          throw new Error("El registro leído no coincide con el registro de prueba.");
        }
        await fetched.delete();
        probeMessages.splice(probeMessages.indexOf(message),1);
        message=null;
        roundTrips[name]={ok:true,bytes:downloaded.length,sha256:digest,writeReadDelete:true};
      }catch(error){
        roundTrips[name]={ok:false,error:error.message};
        if(message)await message.delete().catch(()=>{});
        if(message){
          const index=probeMessages.indexOf(message);
          if(index>=0)probeMessages.splice(index,1);
        }
      }
    }
    const output={
      guildId,
      channels:results,
      attachmentRoundTrips:roundTrips,
      runtimeDatabase:"PostgreSQL",
      discordStorageRole:"Adjuntos de respaldo; el adaptador de ejecución de la base de datos todavía no está conectado.",
      overall:Object.values(results).every(item=>item.ok)&&Object.values(roundTrips).length===CHANNELS.length&&Object.values(roundTrips).every(item=>item.ok)?"OK":"FAILED"
    };
    console.log("[BIXIE][STORAGE-DISCORD-CHECK] Resultado:");
    console.log(JSON.stringify(output,null,2));
    if(output.overall!=="OK")process.exitCode=1;
  }finally{
    for(const message of probeMessages)await message.delete().catch(()=>{});
    client.destroy();
  }
}
main().catch(error=>{
  console.error("[BIXIE][STORAGE-DISCORD-CHECK]",error.message);
  process.exitCode=1;
});
