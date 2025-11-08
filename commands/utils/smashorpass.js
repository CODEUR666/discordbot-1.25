const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

const SMASH_OR_PASS_CHANNEL = process.env.SMASH_OR_PASS;

module.exports = {
  name: "smashorpass",
  run: async (client, message) => {
    // On ignore les messages du bot
    if (message.author.bot) return;

    // Vérifie le bon channel et s'il y a une image
    if (message.channel.id !== SMASH_OR_PASS_CHANNEL) return;
    if (!message.attachments.size) return;

    const attachment = message.attachments.first();

    // Embed avec image
    const embed = new EmbedBuilder()
      .setTitle("📸 Smash or Pass")
      .setDescription("Réagissez avec ✅ ou ❌ !\nCliquez sur 💬 pour ouvrir un fil de discussion.")
      .setImage(attachment.url)
      .setColor("Random")
      .setTimestamp();

    // Bouton répondre
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`thread_reply|${message.author.id}`)
        .setLabel("💬 Répondre")
        .setStyle(ButtonStyle.Primary)
    );

    // Envoie le message avec embed + bouton
    const sentMsg = await message.channel.send({ embeds: [embed], components: [row] });

    // Ajoute réactions ✅ et ❌
    await sentMsg.react("✅");
    await sentMsg.react("❌");

    // Collecteur de réaction (ignore bots)
    const filter = (reaction, user) => ["✅", "❌"].includes(reaction.emoji.name) && !user.bot;
    const collector = sentMsg.createReactionCollector({ filter, time: 24 * 60 * 60 * 1000 });

    collector.on("collect", (reaction, user) => {
      console.log(`${user.tag} a réagi avec ${reaction.emoji.name}`);
    });

    collector.on("end", async collected => {
      const smashCount = collected.get("✅") ? collected.get("✅").count - 1 : 0;
      const passCount = collected.get("❌") ? collected.get("❌").count - 1 : 0;
      await message.channel.send(`Fin du Smash or Pass ! ✅ ${smashCount} | ❌ ${passCount}`);
      if (sentMsg.deletable) await sentMsg.delete().catch(() => {});
    });
  },
};
