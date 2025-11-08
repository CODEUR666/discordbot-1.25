// commands/ban.js
const { PermissionsBitField, EmbedBuilder } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "ban",
  description: "Bannit un membre du serveur. Usage: !ban @membre [raison]",
  async run(client, message, args) {
    // perms check (owner/roles OR BanMembers)
    if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers) && !hasAllowedRole(message.member, ["Haut staff", "Moyen Staff", "Administrateur", "owner"])) {
      return message.reply("❌ Tu n'as pas la permission d'utiliser cette commande.");
    }
    if (!message.guild.members.me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
      return message.reply("❌ Je n'ai pas la permission de bannir !");
    }

    const target = message.mentions.members.first();
    if (!target) return message.reply("❌ Mentionne un membre à bannir. Usage: `!ban @membre [raison]`");
    if (!target.bannable) return message.reply("❌ Je ne peux pas bannir ce membre (rôle trop haut ou hiérarchie).");

    const reason = args.slice(1).join(" ") || "Aucune raison fournie";

    try {
      // try DM first
      try { await target.send(`⚠️ Tu as été banni du serveur **${message.guild.name}**.\nRaison : ${reason}`).catch(()=>{}); } catch {}

      await target.ban({ reason });

      // confirmation (short)
      const confirm = await message.channel.send(`✅ ${target.user.tag} a été banni. Raison : ${reason}`);
      setTimeout(() => confirm.delete().catch(()=>{}), 4000);

      // log embed
      const embed = new EmbedBuilder()
        .setTitle("🔨 Bannissement")
        .setColor("Red")
        .addFields(
          { name: "Membre", value: `${target.user.tag} (${target.id})`, inline: false },
          { name: "Par", value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: "Raison", value: reason, inline: false }
        )
        .setThumbnail(target.user.displayAvatarURL({ dynamic: true }))
        .setTimestamp();

      await sendLog(client, embed);
    } catch (e) {
      console.error("ban error:", e);
      return message.reply("❌ Une erreur est survenue lors du bannissement.");
    }
  }
};
