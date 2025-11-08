const { EmbedBuilder } = require("discord.js");

module.exports = {
  name: "membre",
  description: "Affiche le nombre total de membres sur le serveur.",
  async run(client, message, args) {
    const guild = message.guild;
    if(!guild) return message.reply("❌ Impossible de récupérer les informations du serveur.");

    const total = guild.memberCount;

    const embed = new EmbedBuilder()
      .setTitle("👥 Nombre total de membres")
      .setDescription(`Il y a **${total} membres** sur ce serveur.`)
      .setColor("Aqua")
      .setTimestamp();

    await message.reply({ embeds: [embed] });
  }
};
