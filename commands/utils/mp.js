// commands/mp.js
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { hasAllowedRole, sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "mp",
  description: "Envoie un MP et log l'action. Usage: !mp @user message",
  async run(client, message, args) {
    if (!hasAllowedRole(message.member, ["Administrateur","Haut staff","Moyen Staff","Bas STAFF","owner"]) && !message.member.permissions.has("ManageGuild")) {
      return message.reply("❌ Tu n'as pas la permission d'utiliser cette commande.");
    }

    const target = message.mentions.users.first();
    if (!target) return message.reply("❌ Mentionne la personne à qui envoyer le MP.");
    const content = args.slice(1).join(" ");
    if (!content) return message.reply("❌ Indique le message à envoyer.");

    try {
      await message.delete().catch(()=>{});
      await target.send(content);

      const confirm = await message.channel.send(`✅ MP envoyé à ${target.tag}.`);
      setTimeout(() => confirm.delete().catch(()=>{}), 2000);

      // log embed
      const embed = new EmbedBuilder()
        .setTitle("📬 MP envoyé")
        .setColor("Green")
        .addFields(
          { name: "Destinataire", value: `${target.tag} (${target.id})`, inline: false },
          { name: "Envoyé par", value: `${message.author.tag} (${message.author.id})`, inline: true },
          { name: "Heure", value: `<t:${Math.floor(Date.now()/1000)}:t>`, inline: true },
          { name: "Message", value: content.slice(0, 1024) }
        )
        .setTimestamp();

      // add sanction button for replies forwarded? we send one button to allow sanction (on DM replies forward handler)
      await sendLog(client, embed);
    } catch (e) {
      console.error("mp error:", e);
      return message.reply(`❌ Impossible d'envoyer le MP à ${target.tag}.`);
    }
  }
};
