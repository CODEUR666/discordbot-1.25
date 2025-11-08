// commands/unban.js
const { PermissionsBitField, EmbedBuilder } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "unban",
  description: "Débannit un membre via son ID. Usage: !unban <userID>",
  async run(client, message, args) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers) && !hasAllowedRole(message.member, ["Administrateur","Haut STAFF","Moyen STAFF","owner"])) {
      return message.reply("❌ Tu n'as pas la permission d'utiliser cette commande.");
    }
    if (!message.guild.members.me.permissions.has(PermissionsBitField.Flags.BanMembers)) {
      return message.reply("❌ Je n'ai pas la permission de débannir !");
    }

    const userId = args[0];
    if (!userId) return message.reply("❌ Tu dois indiquer l'ID du membre à débannir. `!unban 123456789012345678`");

    try {
      const bans = await message.guild.bans.fetch();
      const banInfo = bans.get(userId);
      if (!banInfo) return message.reply("❌ Cet utilisateur n'est pas banni.");

      await message.guild.bans.remove(userId);

      const confirm = await message.channel.send(`✅ L'utilisateur ${banInfo.user.tag} (${userId}) a été débanni.`);
      setTimeout(() => confirm.delete().catch(()=>{}), 4000);

      const embed = new EmbedBuilder()
        .setTitle("🔓 Débannissement")
        .setColor("Green")
        .addFields(
          { name: "Utilisateur", value: `${banInfo.user.tag} (${userId})` },
          { name: "Par", value: `${message.author.tag} (${message.author.id})` }
        )
        .setTimestamp();

      await sendLog(client, embed);
    } catch (e) {
      console.error("unban error:", e);
      return message.reply("❌ Une erreur est survenue lors du débannissement.");
    }
  }
};

