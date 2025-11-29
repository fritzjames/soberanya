const { Markup } = require('telegraf');
const mongoose = require('mongoose');
const User = require('../models/User');
const Army = require('../models/Army');
const Territory = require('../models/Territory');
const Kingdom = require('../models/Kingdom');
const { resolveCombat } = require('../utils/combat');
const { checkTutorial } = require('./tutorialHandler');

// --- Menu to show invadable territories ---
const showInvadeMenu = async (ctx) => {
    if (checkTutorial(ctx, 'invade')) {
        return;
    }
    try {
        const user = await User.findOne({ telegramId: ctx.from.id });
        if (!user) {
            return ctx.reply("Could not find your empire. Please /start first.");
        }
        const userId = user._id;

        const playerTerritories = await Territory.find({
            owner: { $ne: null, $ne: userId }
        }).populate({
            path: 'owner',
            select: 'telegramId kingdom', // The fix is to select the kingdom field here
            populate: {
                path: 'kingdom',
                select: 'name'
            }
        });

        if (playerTerritories.length === 0) {
            return ctx.reply("There are no other player-conquered lands to invade at this time.");
        }

        const territoryButtons = playerTerritories.map(t => {
            const ownerName = t.owner && t.owner.kingdom ? t.owner.kingdom.name : 'an unknown kingdom';
            return Markup.button.callback(
                `Invade ${t.name} (Ruler of ${ownerName})`,
                `invade_${t.territoryId}`
            );
        });

        const keyboard = Markup.inlineKeyboard(territoryButtons, { columns: 1 });
        ctx.reply('Choose a territory to invade:', keyboard);

    } catch (error) {
        console.error('Error showing invade menu:', error);
        ctx.reply('An error occurred while fetching territories to invade.');
    }
};

// --- Handler to process the invasion ---
const selectTerritoryToInvade = async (ctx) => {
    try {
        const territoryId = ctx.match[1];
        const attackerUser = await User.findOne({ telegramId: ctx.from.id });
        const territory = await Territory.findOne({ territoryId }).populate('owner');

        if (!attackerUser || !territory || !territory.owner || territory.owner.id === attackerUser.id) {
            return ctx.answerCbQuery('This territory cannot be invaded.');
        }

        const attackerArmy = await Army.findOne({ user: attackerUser._id });
        const defenderArmy = await Army.findOne({ user: territory.owner._id });
        const defenderUser = territory.owner;

        const battleResult = resolveCombat(attackerArmy.toObject(), defenderArmy.toObject(), attackerUser, defenderUser);

        const { win, finalAttackerPower, finalDefenderPower, attackerCasualties, defenderCasualties } = battleResult;

        // Apply casualties
        for (const unit in attackerCasualties) {
            attackerArmy[unit] -= attackerCasualties[unit];
        }
        for (const unit in defenderCasualties) {
            defenderArmy[unit] -= defenderCasualties[unit];
        }

        let attackerReport = `--- Invasion of ${territory.name} ---\n\n`;
        attackerReport += `Your Attack Power: ${finalAttackerPower.toFixed(0)}\n`;
        attackerReport += `Defender's Defense Power: ${finalDefenderPower.toFixed(0)}\n\n`;

        let defenderReport = `--- Defense of ${territory.name} ---\n\n`;
        defenderReport += `Attacker's Attack Power: ${finalAttackerPower.toFixed(0)}\n`;
        defenderReport += `Your Defense Power: ${finalDefenderPower.toFixed(0)}\n\n`;

        if (win) {
            territory.owner = attackerUser._id;
            attackerReport += "VICTORY! You have conquered the territory!\n";
            defenderReport += "DEFEAT! You have lost the territory!\n";
        } else {
            attackerReport += "DEFEAT! Your invasion was repelled.\n";
            defenderReport += "VICTORY! You have defended your territory!\n";
        }

        attackerReport += "\nYour Casualties:\n" + Object.entries(attackerCasualties).map(([k, v]) => `- ${k}: ${v}`).join('\n');
        defenderReport += "\nDefender's Casualties:\n" + Object.entries(defenderCasualties).map(([k, v]) => `- ${k}: ${v}`).join('\n');
        
        // Decrease attacker's happiness for being aggressive
        attackerUser.happiness = Math.max(0, attackerUser.happiness - 5);

        await Promise.all([attackerUser.save(), attackerArmy.save(), defenderArmy.save(), territory.save()]);

        // Send reports
        await ctx.telegram.sendMessage(defenderUser.telegramId, defenderReport);
        await ctx.answerCbQuery();
        await ctx.editMessageText(attackerReport);

    } catch (error) {
        console.error('Error during invasion:', error);
        ctx.answerCbQuery('An error occurred during the invasion.');
    }
};
module.exports = { showInvadeMenu, selectTerritoryToInvade };
