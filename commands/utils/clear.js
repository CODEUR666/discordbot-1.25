// commands/clear.js
const { PermissionsBitField, EmbedBuilder } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "clear",
  description: "Supprime les messages récents du salon (10 dernières minutes) ou d'un utilisateur mentionné.",
  async run(client, message, args) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageMessages) && !hasAllowedRole(message.member, ["Bas STAFF","Moyen STAFF","Haut STAFF","Administrateur","owner"])) {
      return message.reply("❌ Tu n'as pas la permission de gérer les messages !");
    }

    try {
      const fetched = await message.channel.messages.fetch({ limit: 100 });
      const now = Date.now();
      const target = message.mentions.users.first();

      let toDelete;
      if (target) {
        toDelete = fetched.filter(m => m.author.id === target.id && now - m.createdTimestamp < 10 * 60 * 1000);
      } else {
        toDelete = fetched.filter(m => now - m.createdTimestamp < 10 * 60 * 1000);
      }

      if (!toDelete || toDelete.size === 0) {
        return message.channel.send(target ? `⚠️ Aucun message récent de ${target.tag} à supprimer.` : "⚠️ Aucun message récent à supprimer.");
      }

      await message.channel.bulkDelete(toDelete, true).catch(()=>{});

      const confirm = await message.channel.send(`✅ ${toDelete.size} message(s) supprimé(s)${target ? ` de ${target.tag}` : ""}.`);
      setTimeout(() => confirm.delete().catch(()=>{}), 2000);

      const embed = new EmbedBuilder()
        .setTitle("🧹 Messages supprimés")
        .setColor("DarkGreen")
        .addFields(
          { name: "Modérateur", value: `${message.author.tag} (${message.author.id})`, inline: false },
          { name: "Salon", value: `<#${message.channel.id}>`, inline: true },
          { name: "Nombre", value: `${toDelete.size}`, inline: true },
        )
        .setTimestamp();

      if (target) embed.addFields({ name: "Ciblé", value: `${target.tag} (${target.id})`, inline: false });

      await sendLog(client, embed);
    } catch (e) {
      console.error("clear error:", e);
      return message.reply("❌ Impossible de supprimer les messages.");
    }
  }
};
