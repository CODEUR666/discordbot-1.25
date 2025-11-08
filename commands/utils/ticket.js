// commands/ticket.js
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const { hasAllowedRole } = require("./_utils"); // Même dossier
require("dotenv").config();

module.exports = {
  name: "ticket",
  description: "Envoie l'embed pour créer un ticket.",

  async run(client, message, args) {
    // Vérif des perms
    if (
      !message.member.permissions.has("ManageGuilds") &&
      !hasAllowedRole(message.member, ["Administrateur", "owner"])
    ) {
      return message.reply("❌ Tu n'as pas la permission d'envoyer l'embed de ticket.");
    }

    // Création de l’embed
    const embed = new EmbedBuilder()
      .setTitle("🎫 Ouvrir un ticket")
      .setDescription("Clique sur le bouton pour créer un ticket privé.")
      .setColor("Green")
      .setTimestamp()
      .setThumbnail(client.user.displayAvatarURL({ dynamic: true }));

    // Bouton
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("ticket_create")
        .setLabel("📩 Créer un ticket")
        .setStyle(ButtonStyle.Success)
    );

    // Envoie de l’embed
    await message.reply({ embeds: [embed], components: [row] });

    // Log dans le salon défini par le .env
    const logChannel = client.channels.cache.get(process.env.LOGS_CHANNEL_ID);
    if (logChannel) {
      const logEmbed = new EmbedBuilder()
        .setTitle("🎫 Ticket embed envoyé")
        .addFields({ name: "Par", value: `${message.author.tag}` })
        .setColor("Blue")
        .setTimestamp();
      logChannel.send({ embeds: [logEmbed] });
    }
  },
};
