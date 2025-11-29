const { Markup } = require('telegraf');
const User = require('../models/User');
const Territory = require('../models/Territory');
const Army = require('../models/Army');
const territories = require('../../data/territories.json');

const showSettleMenu = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id }).populate('army');
        if (!user) {
            return ctx.reply("You have not started your journey yet. Use /start to begin.");
        }

        if (!user.army || user.army.mananahan < 1) {
            return ctx.reply("You have no Mananahan (settlers) to send. Train some first!");
        }

        const discoveredIds = user.discoveredTerritories;
        const allTerritories = await Territory.find({ territoryId: { $in: discoveredIds } });
        const unoccupiedTerritories = allTerritories.filter(t => !t.owner);

        if (unoccupiedTerritories.length === 0) {
            return ctx.reply("All of your discovered lands are already occupied. Use /scout to find new territories or /expand to conquer occupied ones.");
        }

        const territoryButtons = unoccupiedTerritories.map(t => {
            return Markup.button.callback(t.name, `settle_${t.territoryId}`);
        });

        const keyboard = Markup.inlineKeyboard(territoryButtons, { columns: 2 });
        ctx.reply('Choose a territory to settle:', keyboard);

    } catch (error) {
        console.error('Error showing settle menu:', error);
        ctx.reply('An error occurred while fetching territories to settle.');
    }
};

const handleSettle = async (ctx) => {
    try {
        const territoryId = ctx.match[1];
        const user = await User.findOne({ telegramId: ctx.from.id }).populate('army');

        if (!user) {
            return ctx.answerCbQuery('Could not find your empire. Please use /start first.');
        }

        if (!user.army || user.army.mananahan < 1) {
            return ctx.answerCbQuery("You have no Mananahan (settlers) to send. Train some first!");
        }

        const territory = await Territory.findOne({ territoryId });

        if (!territory) {
            return ctx.answerCbQuery('This territory is unknown.');
        }

        if (territory.owner) {
            return ctx.answerCbQuery('This territory is already occupied.');
        }

        // Consume one settler
        user.army.mananahan -= 1;
        await user.army.save();

        territory.owner = user._id;

        // Apply resource bonuses
        const terData = territories.find(t => t.id === territory.territoryId);
        let bonusMessage = '';
        if (terData.resources) {
            bonusMessage = "\n\n**Production Bonuses from this territory:**\n";
            for (const [resource, value] of Object.entries(terData.resources)) {
                const bonusField = `${resource}BonusPercent`;
                if (user[bonusField] !== undefined) {
                    user[bonusField] += value;
                    bonusMessage += `- ${resource.replace('Production', ' Production')}: +${value}%\n`;
                }
            }
        }
        
        await user.save();
        await territory.save();

        await ctx.answerCbQuery();
        ctx.replyWithMarkdown(`You have successfully settled the territory of ${territory.name}!${bonusMessage}`);

    } catch (error) {
        console.error('Error handling settle:', error);
        ctx.answerCbQuery('An error occurred while settling the territory.');
    }
};

module.exports = { showSettleMenu, handleSettle };
