const { EmbedBuilder } = require("discord.js");

// Vérifie si un membre a un rôle autorisé
function hasAllowedRole(member, roles) {
  // Convertit roles en minuscules pour comparer correctement
  const rolesLower = roles.map(r => r.toLowerCase());
  return member.roles.cache.some(r => rolesLower.includes(r.name.toLowerCase()));
}

// Envoie un log dans le salon défini dans .env
async function sendLog(client, embed) {
  try {
    const logChannelId = process.env.LOGS_CHANNEL_ID;
    if (!logChannelId) return console.warn("⚠️ LOGS_CHANNEL_ID manquant dans .env");

    // fetch pour être sûr que le salon existe même s'il n'est pas en cache
    const channel = await client.channels.fetch(logChannelId).catch(() => null);
    if (!channel) return console.warn("⚠️ Salon de logs introuvable !");
    
    await channel.send({ embeds: [embed] }).catch((e) => console.error("sendLog send error:", e));
  } catch (e) {
    console.error("sendLog error:", e);
  }
}

module.exports = { hasAllowedRole, sendLog };
