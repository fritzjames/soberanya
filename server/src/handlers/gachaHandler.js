const { Markup } = require('telegraf');
const User = require('../models/User');
const gachaData = require('../../data/gacha.json');

const GACHA_COST = {
    gold: 100,
};

const showGachaMenu = (ctx) => {
    const costString = `Cost: ${GACHA_COST.gold} Gold`;
    const keyboard = Markup.inlineKeyboard([
        Markup.button.callback('Pull', 'gacha_pull')
    ]);
    ctx.reply(`Recruit new people for your empire!

${costString}`, keyboard);
};

const handleGachaPull = async (ctx) => {
    try {
        const telegramId = ctx.from.id;
        const user = await User.findOne({ telegramId });

        if (!user) {
            return ctx.answerCbQuery('Could not find your empire. Please use /start first.');
        }

        // Check for resources
        if (user.gold < GACHA_COST.gold) {
            return ctx.answerCbQuery(`You do not have enough resources. You need ${GACHA_COST.gold} Gold.`);
        }

        // Deduct resources
        user.gold -= GACHA_COST.gold;

        // Gacha logic
        const rand = Math.random();
        let cumulativeProbability = 0;
        let chosenRarity = null;

        for (const key in gachaData) {
            cumulativeProbability += gachaData[key].probability;
            if (rand <= cumulativeProbability) {
                chosenRarity = gachaData[key];
                break;
            }
        }

        if (!chosenRarity) {
            // Fallback to the last rarity, should not happen if probabilities sum to 1
            chosenRarity = gachaData.alipin;
        }

        // Randomly apply to attack or defense
        const bonusType = Math.random() < 0.5 ? 'attack' : 'defense';
        let message;

        if (bonusType === 'attack') {
            user.gacha_attack_bonus_percent += chosenRarity.attack_bonus_percent;
            message = `You recruited a new person: **${chosenRarity.name}** (${chosenRarity.rarity})!

Your empire's **attack power** has increased by ${chosenRarity.attack_bonus_percent}% cumulatively.`;
        } else {
            user.gacha_defense_bonus_percent += chosenRarity.attack_bonus_percent;
            message = `You recruited a new person: **${chosenRarity.name}** (${chosenRarity.rarity})!

Your empire's **defense power** has increased by ${chosenRarity.attack_bonus_percent}% cumulatively.`;
        }

        await user.save();

        // Send result
        await ctx.answerCbQuery();
        await ctx.editMessageText(message, { parse_mode: 'Markdown' });

    } catch (error) {
        console.error('Error during gacha pull:', error);
        ctx.answerCbQuery('An error occurred during the gacha pull.');
    }
};

module.exports = { showGachaMenu, handleGachaPull };
