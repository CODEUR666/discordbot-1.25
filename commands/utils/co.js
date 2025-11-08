// commands/co.js
const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: "co",
  description: "Affiche le nombre de membres connectés en ligne. (Tous)",
  run: async (client, message, args) => {
    const onlineCount = message.guild.members.cache.filter(m => m.presence?.status === "online").size;

    const embed = new EmbedBuilder()
      .setTitle("💻 Membres connectés")
      .setDescription(`Il y a **${onlineCount}** membre(s) en ligne.`)
      .setColor("Blue")
      .setTimestamp();

    await message.reply({ embeds: [embed] });
  }
};
