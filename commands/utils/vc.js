// commands/vc.js
const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: "vc",
  description: "Affiche le nombre de membres en vocal. (Tous)",
  run: async (client, message, args) => {
    const voiceChannels = message.guild.channels.cache.filter(c => c.type === 2); // 2 = GuildVoice
    let count = 0;
    voiceChannels.forEach(vc => {
      count += vc.members.size;
    });

    const embed = new EmbedBuilder()
      .setTitle("🔊 Membres en vocal")
      .setDescription(`Il y a **${count}** membre(s) actuellement en vocal.`)
      .setColor("Green")
      .setTimestamp();

    await message.reply({ embeds: [embed] });
  }
};
