const User = require('../models/User');

const handleTax = async (bot, msg) => {
    const telegramId = msg.from.id;

    try {
        const user = await User.findOne({ telegramId });
        if (!user) {
            return bot.sendMessage(msg.chat.id, "You have not started your journey yet. Use /start to begin.");
        }

        const alloc = user.taxAllocation;
        let response = "Your current tax allocation is:\n\n";
        response += `🏛️ Kaban (Finance): ${alloc.kaban}%
`;
        response += `🌾 Pagsasaka (Agriculture): ${alloc.pagsasaka}%
`;
        response += `⚔️ Hukbo (Military): ${alloc.hukbo}%
`;
        response += `🏗️ Gusali (Infrastructure): ${alloc.gusali}%
`;
        response += `🧠 Karunungan (Science): ${alloc.karunungan}%

`;
        response += "To change the allocation, use the format: `/settax kaban 30 pagsasaka 30 hukbo 20 gusali 10 karunungan 10`";

        bot.sendMessage(msg.chat.id, response);
    } catch (error) {
        console.error('Error in handleTax:', error);
        bot.sendMessage(msg.chat.id, "An error occurred while fetching your tax information.");
    }
};

const handleSetTax = async (bot, msg) => {
    const telegramId = msg.from.id;
    const args = msg.text.split(' ').slice(1);

    try {
        const user = await User.findOne({ telegramId });
        if (!user) {
            return bot.sendMessage(msg.chat.id, "You have not started your journey yet. Use /start to begin.");
        }

        if (args.length === 0) {
            return bot.sendMessage(msg.chat.id, "Please provide tax allocations. Use the format: `/settax kaban <%> pagsasaka <%> hukbo <%> gusali <%> karunungan <%>`");
        }

        if (args.length % 2 !== 0) {
            return bot.sendMessage(msg.chat.id, "Invalid format. Each department must have a corresponding percentage. Use the format: `/settax kaban <%> pagsasaka <%> hukbo <%> gusali <%> karunungan <%>`");
        }

        if (args.length > 10) {
            return bot.sendMessage(msg.chat.id, "Too many arguments. You can only set allocations for kaban, pagsasaka, hukbo, gusali, and karunungan.");
        }

        if (args.length !== 10) {
            return bot.sendMessage(msg.chat.id, "You must provide allocations for all five departments: Kaban, Pagsasaka, Hukbo, Gusali, and Karunungan. Use the format: `/settax kaban <%> pagsasaka <%> hukbo <%> gusali <%> karunungan <%>`");
        }

        const newAlloc = {};
        let totalPercent = 0;

        for (let i = 0; i < args.length; i += 2) {
            const dept = args[i].toLowerCase();
            const value = parseInt(args[i + 1], 10);

            if (isNaN(value) || value < 0) {
                return bot.sendMessage(msg.chat.id, `Invalid percentage for ${dept}. Please use positive numbers.`);
            }

            if (!['kaban', 'pagsasaka', 'hukbo', 'gusali', 'karunungan'].includes(dept)) {
                return bot.sendMessage(msg.chat.id, `Invalid department: ${dept}.`);
            }
            
            newAlloc[dept] = value;
            totalPercent += value;
        }

        if (totalPercent !== 100) {
            return bot.sendMessage(msg.chat.id, `The percentages must add up to 100. Yours currently add up to ${totalPercent}.`);
        }

        user.taxAllocation = newAlloc;
        await user.save();

        let response = "Your new tax allocation has been set:\n\n";
        response += `🏛️ Kaban (Finance): ${newAlloc.kaban}%\n`;
        response += `🌾 Pagsasaka (Agriculture): ${newAlloc.pagsasaka}%\n`;
        response += `⚔️ Hukbo (Military): ${newAlloc.hukbo}%\n`;
        response += `🏗️ Gusali (Infrastructure): ${newAlloc.gusali}%\n`;
        response += `🧠 Karunungan (Science): ${newAlloc.karunungan}%\n`;
        
        bot.sendMessage(msg.chat.id, response);

    } catch (error) {
        console.error('Error in handleSetTax:', error);
        bot.sendMessage(msg.chat.id, "An error occurred while setting your new tax allocation.");
    }
};

module.exports = { handleTax, handleSetTax };
