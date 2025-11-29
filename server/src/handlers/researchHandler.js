const { Markup } = require('telegraf');
const User = require('../models/User');
const Research = require('../models/Research');
const techData = require('../../data/technologies.json');

const showResearchMenu = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id });
        if (!user) {
            return ctx.reply('Could not find your empire. Please use /start first.');
        }

        let research = await Research.findOne({ user: user._id });

        // If the research document doesn't exist, create it now (for backwards compatibility)
        if (!research) {
            research = new Research({ user: user._id });
            await research.save();
        }

        const completedTechs = new Set(research.completed);

        const availableTechs = Object.keys(techData).filter(techId => !completedTechs.has(techId));

        if (availableTechs.length === 0) {
            return ctx.reply('You have researched all available technologies!');
        }

        const techButtons = availableTechs.map(techId => {
            const tech = techData[techId];
            const cost = tech.cost;
            const costString = `(G:${cost.gold || 0} T:${cost.timber || 0} I:${cost.iron || 0})`;
            return Markup.button.callback(`${tech.name} ${costString}`, `research_${techId}`);
        });

        const keyboard = Markup.inlineKeyboard(techButtons, { columns: 1 });
        ctx.reply('Choose a technology to research:', keyboard);

    } catch (error) {
        console.error('Error showing research menu:', error);
        ctx.reply('An error occurred while fetching technologies.');
    }
};

const selectTechnologyToResearch = async (ctx) => {
    try {
        const techId = ctx.match[1];
        const tech = techData[techId];
        const telegramId = ctx.from.id;

        if (!tech) {
            return ctx.answerCbQuery('Unknown technology selected.');
        }

        const user = await User.findOne({ telegramId });
        const research = await Research.findOne({ user: user._id });

        if (!user || !research) {
            return ctx.answerCbQuery('Could not find your empire. Please /start again.');
        }

        if (research.completed.includes(techId)) {
            return ctx.answerCbQuery('You have already researched this technology.');
        }

        // --- Apply Karunungan (Science) tax discount ---
        const discount = 1 - (user.taxAllocation.karunungan / 200); // e.g., 20% allocation = 10% discount
        const baseCost = tech.cost;
        const cost = {};
        for (const resource in baseCost) {
            cost[resource] = Math.floor(baseCost[resource] * discount);
        }
        // --- End of discount logic ---
        
        if (user.gold < (cost.gold || 0) || user.timber < (cost.timber || 0) || user.iron < (cost.iron || 0) || user.food < (cost.food || 0)) {
            let reply = 'You do not have enough resources.\n';
            if (discount < 1) {
                reply += `(A ${((1-discount)*100).toFixed(0)}% discount from your Karunungan budget has been applied.)`;
            }
            return ctx.answerCbQuery(reply, { show_alert: true });
        }

        // Deduct costs
        user.gold -= (cost.gold || 0);
        user.timber -= (cost.timber || 0);
        user.iron -= (cost.iron || 0);
        user.food -= (cost.food || 0);

        // Apply effect
        const effect = tech.effect;
        if (effect && user[effect.stat] !== undefined) {
            user[effect.stat] += effect.value;
        }

        // Mark as completed
        research.completed.push(techId);

        await user.save();
        await research.save();

        ctx.answerCbQuery(`Research on ${tech.name} complete!`);
        ctx.editMessageText(`Your scholars have mastered ${tech.name}! Your empire grows stronger.`);

    } catch (error) {
        console.error('Error researching technology:', error);
        ctx.answerCbQuery('An error occurred during research.');
    }
};

module.exports = { showResearchMenu, selectTechnologyToResearch };
