// commands/infoban.js
const { PermissionsBitField, EmbedBuilder } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "infoban",
  description: "Affiche la liste des utilisateurs bannis.",
  async run(client, message, args) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.BanMembers) && !hasAllowedRole(message.member, ["Moyen Staff","Haut staff","Administrateur","owner"])) {
      return message.reply("❌ Tu n'as pas la permission d'utiliser cette commande.");
    }

    try {
      const bans = await message.guild.bans.fetch();
      if (bans.size === 0) return message.reply("✅ Aucun utilisateur banni.");

      const arr = Array.from(bans.values()).sort((a,b)=> b.user.id - a.user.id);
      const lines = arr.map(b=> `👤 **${b.user.tag}** | 🆔 ${b.user.id}\n📄 ${b.reason || "Aucune raison"}`);

      const pages = [];
      while (lines.length) pages.push(lines.splice(0,10));

      for (let i=0;i<pages.length;i++) {
        const embed = new EmbedBuilder()
          .setTitle(`📋 Bannis (page ${i+1}/${pages.length})`)
          .setDescription(pages[i].join("\n\n"))
          .setColor("DarkRed")
          .setTimestamp();
        await message.channel.send({ embeds: [embed] });
      }

      const log = new EmbedBuilder()
        .setTitle("🧾 Commande infoban utilisée")
        .setColor("Blue")
        .addFields(
          { name: "Par", value: `${message.author.tag} (${message.author.id})` },
          { name: "Nombre de bannis", value: `${bans.size}` }
        )
        .setTimestamp();
      await sendLog(client, log);
    } catch (e) {
      console.error("infoban error:", e);
      return message.reply("❌ Erreur lors de la récupération des bannis.");
    }
  }
};
