const { Markup } = require('telegraf');
const User = require('../models/User');
const Army = require('../models/Army');
const Territory = require('../models/Territory');
const allTerritoryData = require('../../data/territories.json');
const { resolveNeutralCombat } = require('../utils/combat');
const { checkTutorial } = require('./tutorialHandler');

// --- Menu to show available territories ---
const showExpandMenu = async (ctx) => {
    if (checkTutorial(ctx, 'expand')) {
        return;
    }
    try {
        const aiTerritories = await Territory.find({ owner: null });
        if (aiTerritories.length === 0) {
            return ctx.reply("Your empire has conquered all available lands!");
        }

        const territoryButtons = aiTerritories.map(t => {
            const terData = allTerritoryData.find(td => td.id === t.territoryId);
            return Markup.button.callback(`${t.name} (Power: ${terData.defensePower})`, `expand_${t.territoryId}`);
        });

        const keyboard = Markup.inlineKeyboard(territoryButtons, { columns: 1 });
        ctx.reply('Choose a territory to expand into:', keyboard);

    } catch (error) {
        console.error('Error showing expand menu:', error);
        ctx.reply('An error occurred while fetching territories.');
    }
};

// --- Handler to process the attack ---
const selectTerritoryToAttack = async (ctx) => {
    try {
        const territoryId = ctx.match[1];
        const terData = allTerritoryData.find(td => td.id === territoryId);
        const telegramId = ctx.from.id;

        const user = await User.findOne({ telegramId });
        const army = await Army.findOne({ user: user._id });
        const territory = await Territory.findOne({ territoryId });

        if (!terData || !user || !army || !territory) {
            return ctx.answerCbQuery('Error fetching game data.');
        }

        if (territory.owner) {
            return ctx.answerCbQuery('This territory has already been conquered.');
        }

        const armyComposition = { 
            kawal: army.kawal, 
            mambabatek: army.mambabatek, 
            pintados: army.pintados, 
            karakoa: army.karakoa 
        };
        const battleResult = resolveNeutralCombat(armyComposition, terData.defensePower, user);

        // Apply casualties
        army.kawal -= battleResult.attackerCasualties.kawal || 0;
        army.mambabatek -= battleResult.attackerCasualties.mambabatek || 0;
        army.pintados -= battleResult.attackerCasualties.pintados || 0;
        army.karakoa -= battleResult.attackerCasualties.karakoa || 0;

        let report = `--- Battle for ${terData.name} ---\n\n`;
        report += `Your Power: ${battleResult.finalAttackerPower.toFixed(0)}\n`;
        report += `Enemy Power: ${battleResult.defenderPower}\n\n`;

        if (battleResult.win) {
            report += "VICTORY! The territory is yours!\n\n";
            report += "Rewards:\n";
            
            // Apply rewards
            const reward = terData.reward;
            if (reward.gold) { user.gold += reward.gold; report += `- Gold: +${reward.gold}\n`; }
            if (reward.food) { user.food += reward.food; report += `- Food: +${reward.food}\n`; }
            if (reward.timber) { user.timber += reward.timber; report += `- Timber: +${reward.timber}\n`; }
            if (reward.iron) { user.iron += reward.iron; report += `- Iron: +${reward.iron}\n`; }

            // Apply resource bonuses
            if (terData.resources) {
                report += "\nNew Production Bonuses:\n";
                for (const [resource, value] of Object.entries(terData.resources)) {
                    const bonusField = `${resource}BonusPercent`;
                    if (user[bonusField] !== undefined) {
                        user[bonusField] += value;
                        report += `- ${resource.replace('Production', ' Production')}: +${value}%\n`;
                    }
                }
            }
            
            if (reward.effects) {
                report += "\nNew Permanent Effects:\n";
                for (const [stat, value] of Object.entries(reward.effects)) {
                    if (user[stat] !== undefined) {
                        user[stat] += value;
                        report += `- ${stat}: +${value}\n`;
                    }
                }
            }
            
            territory.owner = user._id;
            await territory.save();

        } else {
            report += "DEFEAT! Your army was not strong enough to conquer this territory.\n";
            report += "Train more units and try again.\n\n";
        }

        report += "Casualties Suffered:\n";
        for (const [unit, count] of Object.entries(battleResult.attackerCasualties)) {
            if (count > 0) report += `- ${unit}: ${count}\n`;
        }

        await user.save();
        await army.save();

        ctx.answerCbQuery();
        ctx.editMessageText(report);

    } catch (error) {
        console.error('Error selecting territory to attack:', error);
        ctx.answerCbQuery('An error occurred during the battle.');
    }
};

module.exports = { showExpandMenu, selectTerritoryToAttack };
