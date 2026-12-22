import { Events, ChannelType, PermissionFlagsBits } from "discord.js";

const DEFAULT_STORAGE_GUILD_ID = "1567006531738804224";
const STORAGE_TOPIC_PREFIX = "BIXIE_STORAGE_V1|";
const STORAGE_CHANNELS = new Set(["user-storage", "server-storage", "storage-backups"]);
const REQUIRED_PERMISSIONS = [
  PermissionFlagsBits.ViewChannel,
  PermissionFlagsBits.ReadMessageHistory,
  PermissionFlagsBits.SendMessages,
  PermissionFlagsBits.AttachFiles,
  PermissionFlagsBits.ManageMessages
];

function isStorageChannel(channel) {
  if (!channel || channel.type !== ChannelType.GuildText || !STORAGE_CHANNELS.has(channel.name)) return false;
  return String(channel.topic || "").startsWith(STORAGE_TOPIC_PREFIX);
}

async function cleanStorageChannel(channel, botId) {
  let before;
  let scanned = 0;
  let deleted = 0;
  while (true) {
    const batch = await channel.messages.fetch({ limit: 100, ...(before ? { before } : {}) });
    if (!batch.size) break;
    const messages = [...batch.values()];
    scanned += messages.length;
    const foreign = messages.filter(message => message.author?.id !== botId);
    for (let offset = 0; offset < foreign.length; offset += 5) {
      const group = foreign.slice(offset, offset + 5);
      const outcomes = await Promise.all(group.map(message =>
        message.delete().then(() => true).catch(error => {
          console.warn("[BIXIE][STORAGE-GUARD] No se pudo eliminar un mensaje ajeno:", {
            channelId: channel.id,
            code: error?.code || null,
            status: error?.status || null
          });
          return false;
        })
      ));
      deleted += outcomes.filter(Boolean).length;
    }
    if (batch.size < 100) break;
    before = messages.reduce((oldest, message) =>
      !oldest || BigInt(message.id) < BigInt(oldest.id) ? message : oldest, null)?.id;
    if (!before) break;
  }
  return { scanned, deleted };
}

/**
 * Protects the private Discord attachment-storage channels.
 * Only messages authored by the actual Bixie bot account are retained.
 */
export async function startDiscordStorageGuard(client) {
  if (!client?.user?.id) throw new Error("El cliente de Discord todavía no está listo.");
  const guildId = String(process.env.BIXIE_STORAGE_GUILD_ID || DEFAULT_STORAGE_GUILD_ID);
  const guild = await client.guilds.fetch(guildId).catch(() => null);
  if (!guild) {
    console.warn("[BIXIE][STORAGE-GUARD] No se pudo acceder al servidor de almacenamiento:", guildId);
    return { active: false, reason: "guild-unavailable" };
  }
  const channels = await guild.channels.fetch();
  const targets = [...channels.values()].filter(isStorageChannel);
  if (!targets.length) {
    console.warn("[BIXIE][STORAGE-GUARD] No se encontraron canales BXF reconocidos. No se activó la limpieza.");
    return { active: false, reason: "channels-not-found" };
  }

  const guardedIds=new Set(targets.map(channel=>channel.id));
  const guardedChannels=new Map(targets.map(channel=>[channel.id,channel]));
  const reportPermissionState=async(channel,reason)=>{
    if(!guardedIds.has(channel?.id))return false;
    const permissions=channel.permissionsFor(client.user);
    const missing=REQUIRED_PERMISSIONS.filter(permission=>!permissions?.has(permission));
    const everyoneOverwrite=channel.permissionOverwrites.cache.get(guild.roles.everyone.id);
    const everyoneCanView=!everyoneOverwrite?.deny.has(PermissionFlagsBits.ViewChannel);
    if(!missing.length&&!everyoneCanView)return true;
    const botMember=guild.members.me||await guild.members.fetchMe().catch(()=>null);
    if(!botMember?.permissions.has(PermissionFlagsBits.ManageChannels)){
      console.error("[BIXIE][STORAGE-GUARD] La protección no puede garantizar la limpieza en #"+channel.name+".",{
        reason,
        missingPermissions:missing.map(value=>String(value)),
        everyoneCanView,
        repairUnavailable:true
      });
      return false;
    }
    try{
      if(everyoneCanView){
        await channel.permissionOverwrites.edit(guild.roles.everyone.id,{ViewChannel:false},{
          reason:"Mantener privados los canales de almacenamiento de Bixie"
        });
      }
      if(missing.length){
        await channel.permissionOverwrites.edit(client.user.id,{
          ViewChannel:true,ReadMessageHistory:true,SendMessages:true,AttachFiles:true,ManageMessages:true
        },{reason:"Restaurar permisos de almacenamiento y limpieza de Bixie"});
      }
      const verified=channel.permissionsFor(client.user);
      const stillMissing=REQUIRED_PERMISSIONS.filter(permission=>!verified?.has(permission));
      if(stillMissing.length){
        console.error("[BIXIE][STORAGE-GUARD] No se pudieron restaurar todos los permisos de #"+channel.name+".",{
          reason,missingPermissions:stillMissing.map(value=>String(value))
        });
        return false;
      }
      console.warn("[BIXIE][STORAGE-GUARD] Se repararon los permisos de privacidad/limpieza de #"+channel.name+".");
      return true;
    }catch(error){
      console.error("[BIXIE][STORAGE-GUARD] No se pudo reparar #"+channel.name+":",error.message);
      return false;
    }
  };
  const registerStorageChannel=async channel=>{
    if(!isStorageChannel(channel))return;
    guardedIds.add(channel.id);
    guardedChannels.set(channel.id,channel);
    await reportPermissionState(channel,"channel-added");
    try{
      const result=await cleanStorageChannel(channel,client.user.id);
      console.info("[BIXIE][STORAGE-GUARD] Canal nuevo revisado:",channel.name,result.scanned,"mensajes; eliminados:",result.deleted);
    }catch(error){
      console.error("[BIXIE][STORAGE-GUARD] No se pudo limpiar el canal nuevo #"+channel.name+":",error.message);
    }
  };
  client.on(Events.ChannelCreate,channel=>{
    registerStorageChannel(channel).catch(error=>console.error("[BIXIE][STORAGE-GUARD] ChannelCreate:",error.message));
  });
  client.on(Events.ChannelUpdate,(_oldChannel,newChannel)=>{
    if(!isStorageChannel(newChannel)){
      guardedIds.delete(newChannel.id);guardedChannels.delete(newChannel.id);return;
    }
    guardedIds.add(newChannel.id);guardedChannels.set(newChannel.id,newChannel);
    reportPermissionState(newChannel,"channel-update").catch(error=>console.error("[BIXIE][STORAGE-GUARD] ChannelUpdate:",error.message));
  });
  client.on(Events.GuildRoleUpdate,()=>{
    for(const channel of guardedChannels.values())reportPermissionState(channel,"role-permissions-update").catch(error=>console.error("[BIXIE][STORAGE-GUARD] GuildRoleUpdate:",error.message));
  });

  client.on(Events.MessageCreate, async message => {
    if (!guardedIds.has(message.channelId) || message.author?.id === client.user.id) return;
    try {
      await message.delete();
      console.warn("[BIXIE][STORAGE-GUARD] Se eliminó un mensaje que no era de Bixie:", {
        channelId: message.channelId,
        authorId: message.author?.id || null,
        webhook: Boolean(message.webhookId)
      });
    } catch (error) {
      console.error("[BIXIE][STORAGE-GUARD] No se pudo eliminar un mensaje ajeno:", {
        channelId: message.channelId,
        code: error?.code || null,
        status: error?.status || null,
        message: error?.message || String(error)
      });
    }
  });

  const results = [];
  for (const channel of targets) {
    await reportPermissionState(channel,"startup");
    const permissions = channel.permissionsFor(client.user);
    const missing = REQUIRED_PERMISSIONS.filter(permission => !permissions?.has(permission));
    if (missing.length) {
      console.error("[BIXIE][STORAGE-GUARD] Faltan permisos en #" + channel.name + ":", missing.map(value => String(value)).join(", "));
    }
    try {
      const result = await cleanStorageChannel(channel, client.user.id);
      results.push({ channel: channel.name, ...result, missingPermissions: missing.length });
      console.info("[BIXIE][STORAGE-GUARD] Canal revisado:", channel.name, result.scanned, "mensajes; eliminados:", result.deleted);
    } catch (error) {
      console.error("[BIXIE][STORAGE-GUARD] No se pudo revisar #" + channel.name + ":", error.message);
      results.push({ channel: channel.name, error: error.message, missingPermissions: missing.length });
    }
  }
  console.info("[BIXIE][STORAGE-GUARD] Protección activa para", guardedIds.size, "canales.");
  return { active: true, guildId, channels: results };
}
