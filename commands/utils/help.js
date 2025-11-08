// commands/help.js
const { EmbedBuilder } = require("discord.js");
require("dotenv").config();

module.exports = {
  name: "help",
  description: "Affiche toutes les commandes et qui peut les utiliser.",
  async run(client, message, args) {
    const embed = new EmbedBuilder()
      .setTitle("📜 Commandes disponibles")
      .setColor("Aqua")
      .setDescription("Liste des commandes du bot et qui peut les utiliser.")
      .addFields(
        { name: "!help", value: "Affiche cette aide. (Tous)", inline: false },
        { name: "!mp @user message", value: "Envoie un MP et log. (Staff+ / Owner)", inline: false },
        { name: "!ban @user [raison]", value: "Bannir un membre. (Administrateur / Owner / Haut staff)", inline: false },
        { name: "!unban <userID>", value: "Débannir via ID. (Administrateur / Owner)", inline: false },
        { name: "!kick @user [raison]", value: "Expulser un membre. (Staff+ / Owner)", inline: false },
        { name: "!infoban", value: "Voir la liste des bannis. (Staff+)", inline: false },
        { name: "!clear [@user]", value: "Supprime messages récents (10min) ou d'un user. (Staff+)", inline: false },
        { name: "!clearsalon", value: "Efface tout le salon après confirmation. (Admin/Owner)", inline: false },
        { name: "!avatar [@user]", value: "Envoie l'avatar en MP et log. (Tous)", inline: false },
        { name: "!ticket", value: "Envoie l'embed de ticket. (ManageGuild / Admin)", inline: false },
        { name: "!vc", value: "Affiche le nombre de membres en vocal. (Tous)", inline: false },
        { name: "!co", value: "Affiche le nombre de membres en ligne. (Tous)", inline: false },
        { name: "!membre", value: "Affiche le nombre total de membres sur le serveur. (Tous)", inline: false },
        { name: "Autres", value: "Tous les logs partent dans le salon de logs défini (`LOGS_CHANNEL_ID`).", inline: false }
      )
      .setTimestamp();

    await message.reply({ embeds: [embed] });
  }
};
