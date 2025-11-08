// commands/kick.js
const { PermissionsBitField, EmbedBuilder } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "kick",
  description: "Expulse un membre. Usage: !kick @membre [raison]",
  async run(client, message, args) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.KickMembers) && !hasAllowedRole(message.member, ["Haut staff","Moyen Staff","Administrateur","owner"])) {
      return message.reply("❌ Tu n'as pas la permission d'utiliser cette commande.");
    }
    if (!message.guild.members.me.permissions.has(PermissionsBitField.Flags.KickMembers)) {
      return message.reply("❌ Je n'ai pas la permission d'expulser.");
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply("❌ Mentionne un membre à expulser. Usage: `!kick @membre [raison]`");
    if (!target.kickable) return message.reply("❌ Je ne peux pas expulser ce membre (rôle trop haut ou hiérarchie).");

    const reason = args.slice(1).join(" ") || "Aucune raison fournie";

    try {
      try { await target.send(`🚪 Tu as été expulsé du serveur **${message.guild.name}**.\nRaison : ${reason}`).catch(()=>{}); } catch {}

      await target.kick(reason);

      const confirm = await message.channel.send(`✅ ${target.user.tag} a été expulsé. Raison : ${reason}`);
      setTimeout(() => confirm.delete().catch(()=>{}), 4000);

      const embed = new EmbedBuilder()
        .setTitle("🚪 Expulsion")
        .setColor("Orange")
        .addFields(
          { name: "Membre", value: `${target.user.tag} (${target.id})`, inline: false },
          { name: "Par", value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: "Raison", value: reason, inline: false }
        )
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      await sendLog(client, embed);
    } catch (e) {
      console.error("kick error:", e);
      return message.reply("❌ Une erreur est survenue lors de l'expulsion.");
    }
  }
};
