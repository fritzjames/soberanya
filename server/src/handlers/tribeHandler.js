const { Markup } = require('telegraf');
const User = require('../models/User');
const Tribe = require('../models/Tribe');
const UserTribe = require('../models/UserTribe');

const showTribeMenu = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id });
        if (!user) {
            return ctx.reply("You have not started your journey yet. Use /start to begin.");
        }

        const userTribes = await UserTribe.find({ user: user._id, discovered: true }).populate('tribe');

        if (userTribes.length === 0) {
            return ctx.reply("You have not discovered any tribes yet. Use /scout to find new lands and peoples.");
        }

        let message = '--- Discovered Tribes ---\n\n';
        const tribeButtons = [];

        for (const userTribe of userTribes) {
            const tribe = userTribe.tribe;
            let relationStatus = 'Neutral';
            if (userTribe.relation_points > 20) relationStatus = 'Friendly';
            if (userTribe.relation_points < -20) relationStatus = 'Hostile';
            
            message += `**${tribe.name}**\n`;
            message += `> ${tribe.description}\n`;
            message += `*Relation:* ${relationStatus} (${userTribe.relation_points})\n\n`;
            
            tribeButtons.push(Markup.button.callback(tribe.name, `tribe_actions_${tribe._id}`));
        }

        const keyboard = Markup.inlineKeyboard(tribeButtons, { columns: 2 });
        ctx.replyWithMarkdown(message, keyboard);

    } catch (error) {
        console.error('Error showing tribe menu:', error);
        ctx.reply('An error occurred while fetching tribe information.');
    }
};

const showTribeActions = async (ctx) => {
    const tribeId = ctx.match[1];
    const tribe = await Tribe.findById(tribeId);

    if (!tribe) {
        return ctx.answerCbQuery('Tribe not found.');
    }

    const keyboardActions = [];
    if (tribe.personality === 'peaceful' || tribe.personality === 'neutral') {
        keyboardActions.push(Markup.button.callback('Send Envoy (200 Gold)', `send_envoy_${tribeId}`));
    }
    // Future actions can be added here
    keyboardActions.push(Markup.button.callback('⬅️ Back to Tribes', 'show_tribes'));

    const keyboard = Markup.inlineKeyboard(keyboardActions, { columns: 1 });
    await ctx.editMessageText(`Actions for **${tribe.name}**:`, { parse_mode: 'Markdown', reply_markup: keyboard.reply_markup });
};

const handleSendEnvoy = async (ctx) => {
    try {
        const tribeId = ctx.match[1];
        const user = await User.findOne({ telegramId: ctx.from.id });
        const tribe = await Tribe.findById(tribeId);
        const userTribe = await UserTribe.findOne({ user: user._id, tribe: tribe._id });

        if (!user || !tribe || !userTribe) {
            return ctx.answerCbQuery('Error: Could not find user or tribe data.');
        }
        
        const ENVOY_COST = 200;
        if (user.gold < ENVOY_COST) {
            return ctx.answerCbQuery(`You need ${ENVOY_COST} Gold to send an envoy.`);
        }

        user.gold -= ENVOY_COST;

        let message = '';
        if (Math.random() < 0.7) { // 70% success chance
            const relationGain = Math.floor(Math.random() * 11) + 5; // 5 to 15
            userTribe.relation_points += relationGain;
            message = `Your envoy was successful! Your relationship with the **${tribe.name}** has improved by ${relationGain} points.`;
        } else {
            const relationLoss = Math.floor(Math.random() * 5) + 1; // 1 to 5
            userTribe.relation_points -= relationLoss;
            message = `Your envoy's mission failed. Your relationship with the **${tribe.name}** has worsened by ${relationLoss} points.`;
        }

        await user.save();
        await userTribe.save();

        await ctx.answerCbQuery();
        await ctx.editMessageText(message, { parse_mode: 'Markdown' });

    } catch (error) {
        console.error('Error handling send envoy:', error);
        ctx.answerCbQuery('An error occurred while sending your envoy.');
    }
};


module.exports = { showTribeMenu, showTribeActions, handleSendEnvoy };
