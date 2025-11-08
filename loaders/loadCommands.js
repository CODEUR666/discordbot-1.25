const { readdirSync, statSync } = require("fs");
const path = require("path");

module.exports = async client => {
    let count = 0;
    const commandsPath = path.join(__dirname, "..", "commands");
    const items = readdirSync(commandsPath);

    for (const item of items) {
        const itemPath = path.join(commandsPath, item);
        const stats = statSync(itemPath);

        if (stats.isDirectory()) {
            const files = readdirSync(itemPath);
            for (const file of files) {
                const commandPath = path.join(itemPath, file);
                const command = require(commandPath);
                client.commands.set(command.name, command);
                count++;
            }
        } else if (stats.isFile() && item.endsWith(".js")) {
            const command = await import(path.join(commandsPath, item));
            client.commands.set(command.default.name, command.default);
            count++;
        }
    }

    console.log(`[Commands] => ${count} logged commands`);
};
