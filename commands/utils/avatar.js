// commands/avatar.js
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { sendLog } = require("./_utils");
require("dotenv").config();

module.exports = {
  name: "avatar",
  description: "Envoie l'avatar en MP et log l'action. Usage: !avatar [@user]",
  async run(client, message, args) {
    const target = message.mentions.users.first() || message.author;

    const embed = new EmbedBuilder()
      .setTitle(`📸 Avatar de ${target.tag}`)
      .setImage(target.displayAvatarURL({ dynamic: true, size: 4096 }))
      .addFields({ name: "ID", value: `${target.id}` })
      .setColor("Purple")
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel("Voir le profil").setStyle(ButtonStyle.Link).setURL(`https://discord.com/users/${target.id}`)
    );

    try {
      await message.author.send({ embeds: [embed], components: [row] });
      const confirm = await message.channel.send(`✅ Je t'ai envoyé l'avatar de ${target.tag} en MP.`);
      setTimeout(()=>confirm.delete().catch(()=>{}), 3000);

      const logEmbed = new EmbedBuilder()
        .setTitle("📸 Avatar envoyé")
        .setColor("Purple")
        .addFields(
          { name: "Cible", value: `${target.tag} (${target.id})` },
          { name: "Par", value: `${message.author.tag} (${message.author.id})` }
        )
        .setTimestamp();
      await sendLog(client, logEmbed);
    } catch (e) {
      console.error("avatar error:", e);
      return message.reply("❌ Impossible d'envoyer l'avatar en MP (vérifie que tu acceptes les MP).");
    }
  }
};

