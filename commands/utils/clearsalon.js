// commands/clearsalon.js
const { PermissionsBitField, EmbedBuilder } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "clearsalon",
  description: "Efface tout le salon (clone + supprime). Usage: !clearsalon",
  async run(client, message, args) {
    if (!message.member.permissions.has(PermissionsBitField.Flags.ManageChannels) && !hasAllowedRole(message.member, ["Administrateur","owner"])) {
      return message.reply("❌ Tu n'as pas la permission de gérer ce salon.");
    }

    try {
      // confirmation
      await message.reply("⚠️ Confirmation requise : écris `oui` dans le salon dans les 12 secondes pour confirmer.");
      const filter = m => m.author.id === message.author.id;
      const collected = await message.channel.awaitMessages({ filter, max: 1, time: 12000, errors: ["time"] }).catch(()=>null);
      if (!collected || !collected.first()) return message.reply("❌ Annulé (pas de confirmation).");
      const resp = collected.first().content.toLowerCase();
      if (resp !== "oui") return message.reply("❌ Annulé.");

      const old = message.channel;
      const clone = await old.clone();
      await clone.setPosition(old.position).catch(()=>{});
      await clone.send(`✅ Salon nettoyé par ${message.author.tag}`).catch(()=>{});
      await old.delete().catch(()=>{});

      const embed = new EmbedBuilder()
        .setTitle("🧹 Salon nettoyé")
        .setColor("DarkGreen")
        .addFields(
          { name: "Modérateur", value: `${message.author.tag} (${message.author.id})` },
          { name: "Salon", value: `${clone.name} (${clone.id})` }
        )
        .setTimestamp();

      await sendLog(client, embed);
    } catch (e) {
      console.error("clearsalon error:", e);
      return message.reply("❌ Impossible de clear le salon.");
    }
  }
};
