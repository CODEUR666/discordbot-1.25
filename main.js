const {
  Client,
  GatewayIntentBits,
  Partials,
  Collection,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ChannelType,
  PermissionsBitField,
  Events,
  StringSelectMenuBuilder
} = require("discord.js");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const loadCommands = require("./loaders/loadCommands");
const { hasAllowedRole, sendLog } = require("./commands/utils/_utils");

// --- client ---
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.DirectMessages
  ],
  partials: [Partials.Channel, Partials.Message]
});

client.commands = new Collection();
loadCommands(client);

// --- fichiers JSON ---
const CONV_FILE = path.join(__dirname, "conversations.json");
const SANC_FILE = path.join(__dirname, "sanctions.json");

function ensureFiles() {
  if (!fs.existsSync(CONV_FILE)) fs.writeFileSync(CONV_FILE, "[]", "utf8");
  if (!fs.existsSync(SANC_FILE)) fs.writeFileSync(SANC_FILE, "[]", "utf8");
}
ensureFiles();

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8") || "[]"); }
  catch(e){ console.error("readJson error:", e); return []; }
}
function writeJson(file, data) {
  try { fs.writeFileSync(file, JSON.stringify(data, null, 2), "utf8"); }
  catch(e){ console.error("writeJson error:", e); }
}
function appendConversation(entry) {
  const arr = readJson(CONV_FILE);
  arr.push(entry);
  writeJson(CONV_FILE, arr);
}
function appendSanction(entry) {
  const arr = readJson(SANC_FILE);
  arr.push(entry);
  writeJson(SANC_FILE, arr);
}

// --- timers pour unban temporaire ---
const tempBanTimers = new Map();
const DURATIONS_MS = {
  "1h": 60*60*1000,
  "3h": 3*60*60*1000,
  "1d": 24*60*60*1000,
  "3d": 3*24*60*60*1000,
  "1w": 7*24*60*60*1000,
  "1m": 30*24*60*60*1000,
  "3M": 90*24*60*60*1000
};

async function restoreTempBans() {
  const sanctions = readJson(SANC_FILE);
  const now = Date.now();
  for (const s of sanctions) {
    if (s.action === "ban" && s.until) {
      const untilTs = new Date(s.until).getTime();
      if (untilTs > now) {
        const remaining = untilTs - now;
        const key = `${s.guildId}-${s.userId}`;
        if (tempBanTimers.has(key)) continue;
        const timeout = setTimeout(async () => {
          try {
            const guild = client.guilds.cache.get(s.guildId);
            if (guild) await guild.members.unban(s.userId).catch(() => {});
          } finally { tempBanTimers.delete(key); }
        }, remaining);
        tempBanTimers.set(key, timeout);
      } else {
        try { const guild = client.guilds.cache.get(s.guildId); if(guild) await guild.members.unban(s.userId).catch(()=>{}); } catch(e){}
      }
    }
  }
}

// --- ready ---
client.once(Events.ClientReady, async () => {
  console.log(`✅ Bot connecté en tant que ${client.user.tag}`);
  await restoreTempBans();
});

// --- messageCreate pour commandes, DM et Smash or Pass ---
client.on("messageCreate", async (message) => {
  if (message.author.bot) return;

  // --- DM forward ---
  if(message.channel.type === ChannelType.DM) {
    const logChannelId = process.env.LOGS_CHANNEL_ID;
    if(logChannelId){
      const logChannel = await client.channels.fetch(logChannelId).catch(()=>null);
      if(logChannel){
        const now = new Date();
        const embed = new EmbedBuilder()
          .setTitle("📩 Réponse en MP")
          .setThumbnail(message.author.displayAvatarURL({ dynamic: true }))
          .setDescription(message.content || "(aucun texte)")
          .addFields(
            { name: "Utilisateur", value: `${message.author.tag} (${message.author.id})`, inline:false },
            { name: "Heure", value: `${now.getHours()}:${now.getMinutes()}`, inline:true }
          )
          .setTimestamp();

        const guild = client.guilds.cache.first();
        const guildId = guild ? guild.id : "unknown";
        const row = new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setCustomId(`sanction|${guildId}|${message.author.id}`)
            .setLabel("⚠️ Sanctionner")
            .setStyle(ButtonStyle.Danger)
        );

        await logChannel.send({ embeds:[embed], components:[row] }).catch(console.error);
      }
    }
    appendConversation({
      userId: message.author.id,
      username: message.author.tag,
      content: message.content,
      timestamp: new Date().toISOString()
    });
    return;
  }

  // --- Smash or Pass automatique sur salon ---
  if(message.channel.id === process.env.SMASH_OR_PASS && message.attachments.size > 0){
    const attachment = message.attachments.first();
    const embed = new EmbedBuilder()
      .setTitle("📸 Smash or Pass")
      .setDescription("Cliquez sur 💬 pour ouvrir un fil de discussion sur cette image !")
      .setImage(attachment.url)
      .setColor("Random")
      .setTimestamp();

    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId(`thread_reply|${message.author.id}`)
        .setLabel("💬 Répondre")
        .setStyle(ButtonStyle.Primary)
    );

    const sentMsg = await message.channel.send({embeds:[embed], components:[row]});

    // Supprimer l'image après 24h
    setTimeout(async()=>{
      if(sentMsg.deletable) await sentMsg.delete().catch(()=>{});
    }, 24*60*60*1000);
  }

  // --- commandes prefix ---
  const prefix = process.env.PREFIX || "!";
  if(!message.content.startsWith(prefix)) return;
  const args = message.content.slice(prefix.length).trim().split(/ +/);
  const name = args.shift().toLowerCase();
  const command = client.commands.get(name);
  if(!command) return;

  try {
    await command.run(client, message, args);
  } catch(err){
    console.error("command error:", err);
    if(message.reply) message.reply("❌ Une erreur est survenue pendant l'exécution de la commande.");
  }
});

// --- interactions (tickets, boutons, menus, modals, threads) ---
client.on(Events.InteractionCreate, async (interaction) => {
  try{
    // --- tickets ---
    if(interaction.isButton() && interaction.customId === "ticket_create"){
      const guild = interaction.guild;
      if(!guild) return interaction.reply({content:"❌ Serveur introuvable.", ephemeral:true});
      const existing = guild.channels.cache.find(c=>c.name===`ticket-${interaction.user.id}`);
      if(existing) return interaction.reply({content:"❌ Tu as déjà un ticket ouvert !", ephemeral:true});

      const channel = await guild.channels.create({
        name:`ticket-${interaction.user.id}`,
        type:ChannelType.GuildText,
        permissionOverwrites:[
          {id:guild.id, deny:[PermissionsBitField.Flags.ViewChannel]},
          {id:interaction.user.id, allow:[PermissionsBitField.Flags.ViewChannel, PermissionsBitField.Flags.SendMessages, PermissionsBitField.Flags.AttachFiles, PermissionsBitField.Flags.EmbedLinks]}
        ]
      });

      const embed = new EmbedBuilder()
        .setTitle("🎫 Ticket Ouvert")
        .setDescription(`Salut ${interaction.user}, ton ticket est ouvert !`)
        .setColor("Green")
        .setTimestamp();

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("ticket_close")
          .setLabel("🔒 Fermer le ticket")
          .setStyle(ButtonStyle.Danger)
      );

      await channel.send({embeds:[embed], components:[row]});
      await interaction.reply({content:"✅ Ton ticket a été créé !", ephemeral:true});
      return;
    }

    if(interaction.isButton() && interaction.customId === "ticket_close"){
      const channel = interaction.channel;
      if(!channel.name.startsWith("ticket-")) return interaction.reply({content:"❌ Ce n'est pas un ticket.", ephemeral:true});
      await interaction.reply({content:"✅ Le ticket sera fermé dans 5 secondes...", ephemeral:true});
      setTimeout(()=>channel.delete().catch(()=>{}),5000);
      return;
    }

    // --- Sanctionner DM: menu ---
    if(interaction.isButton() && interaction.customId.startsWith("sanction|")){
      const [_, guildId, targetId] = interaction.customId.split("|");
      const guild = client.guilds.cache.get(guildId);
      if(!guild) return interaction.reply({content:"❌ Serveur introuvable.", ephemeral:true});

      const member = await guild.members.fetch(interaction.user.id).catch(()=>null);
      if(!member || !member.permissions.has(PermissionsBitField.Flags.BanMembers))
        return interaction.reply({content:"❌ Tu n'as pas la permission de sanctionner.", ephemeral:true});

      const row = new ActionRowBuilder().addComponents(
        new StringSelectMenuBuilder()
          .setCustomId(`sanctionMenu|${guildId}|${targetId}`)
          .setPlaceholder("Choisis une sanction")
          .addOptions([
            { label:"Bannir à vie", value:"ban_permanent" },
            { label:"Expulser", value:"kick" },
            { label:"Ban temporaire", value:"ban_temp" }
          ])
      );

      await interaction.reply({content:"⚠️ Choisis une sanction :", components:[row], ephemeral:true});
      return;
    }

    // --- menu choix sanction ---
    if(interaction.isStringSelectMenu() && interaction.customId.startsWith("sanctionMenu|")){
      const [_, guildId, targetId] = interaction.customId.split("|");
      const guild = client.guilds.cache.get(guildId);
      if(!guild) return interaction.reply({content:"❌ Serveur introuvable.", ephemeral:true});
      const choice = interaction.values[0];

      if(choice === "ban_permanent"){
        await interaction.deferReply({ephemeral:true});
        try{
          await guild.members.ban(targetId,{reason:`Banni à vie par ${interaction.user.tag}`});
          appendSanction({guildId,userId:targetId,action:"ban",moderatorId:interaction.user.id,moderatorTag:interaction.user.tag,reason:"Bannissement à vie",durationKey:"permanent",until:null,timestamp:new Date().toISOString()});
          interaction.editReply({content:"✅ Membre banni à vie.", ephemeral:true});
        }catch(e){ interaction.editReply({content:"❌ Impossible de bannir.", ephemeral:true}); }
      }

      else if(choice === "kick"){
        await interaction.deferReply({ephemeral:true});
        try{
          const member = await guild.members.fetch(targetId).catch(()=>null);
          if(!member) return interaction.editReply({content:"❌ Membre introuvable.", ephemeral:true});
          await member.kick(`Expulsé par ${interaction.user.tag}`);
          appendSanction({guildId,userId:targetId,action:"kick",moderatorId:interaction.user.id,moderatorTag:interaction.user.tag,reason:"Expulsion",durationKey:"instant",until:null,timestamp:new Date().toISOString()});
          interaction.editReply({content:"✅ Membre expulsé.", ephemeral:true});
        }catch(e){ interaction.editReply({content:"❌ Impossible d'expulser.", ephemeral:true}); }
      }

      else if(choice === "ban_temp"){
        const row = new ActionRowBuilder().addComponents(
          new StringSelectMenuBuilder()
            .setCustomId(`sanctionTemp|${guildId}|${targetId}`)
            .setPlaceholder("Choisis la durée du ban")
            .addOptions([
              {label:"1h", value:"1h"},
              {label:"3h", value:"3h"},
              {label:"1 jour", value:"1d"},
              {label:"3 jours", value:"3d"},
              {label:"1 semaine", value:"1w"},
              {label:"1 mois", value:"1m"},
              {label:"3 mois", value:"3M"}
            ])
        );
        await interaction.update({content:"⏳ Choisis la durée :", components:[row]});
      }
      return;
    }

    // --- menu durée ban temporaire ---
    if(interaction.isStringSelectMenu() && interaction.customId.startsWith("sanctionTemp|")){
      const [_, guildId, targetId] = interaction.customId.split("|");
      const guild = client.guilds.cache.get(guildId);
      if(!guild) return interaction.reply({content:"❌ Serveur introuvable.", ephemeral:true});
      const durationKey = interaction.values[0];
      const ms = DURATIONS_MS[durationKey] || 0;

      await interaction.deferReply({ephemeral:true});
      try{
        await guild.members.ban(targetId,{reason:`Ban temporaire ${durationKey} par ${interaction.user.tag}`});
        const until = new Date(Date.now()+ms).toISOString();
        appendSanction({guildId,userId:targetId,action:"ban",moderatorId:interaction.user.id,moderatorTag:interaction.user.tag,reason:`Ban temporaire ${durationKey}`,durationKey,until,timestamp:new Date().toISOString()});
        const key = `${guildId}-${targetId}`;
        const timeout = setTimeout(async()=>{ try{ await guild.members.unban(targetId).catch(()=>{});} catch(e){} tempBanTimers.delete(key); }, ms);
        tempBanTimers.set(key, timeout);
        interaction.editReply({content:`✅ Membre banni pour ${durationKey}`, ephemeral:true});
      }catch(e){ interaction.editReply({content:"❌ Impossible de bannir.", ephemeral:true}); }
    }

    // --- Smash or Pass thread ---
    if(interaction.isButton() && interaction.customId.startsWith("thread_reply")){
      const [ , userId ] = interaction.customId.split("|");
      const message = interaction.message;

      const thread = await message.startThread({
        name: `Discussion - ${interaction.user.username}`,
        autoArchiveDuration: 1440, // 24h
        reason: "Smash or Pass"
      });

      await thread.send({content:`💬 ${interaction.user} a ouvert le fil.`});
      await interaction.reply({content:`✅ Fil créé : ${thread}`, ephemeral:true});

      setTimeout(async ()=>{
        if(thread.deletable) await thread.delete().catch(()=>{});
      }, 24*60*60*1000);
    }

  }catch(err){ console.error("interaction error:", err); }
});

// --- login ---
client.login(process.env.TOKEN).catch(e=>{ console.error("Login error:", e); process.exit(1); });
