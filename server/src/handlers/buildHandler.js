const { Markup } = require('telegraf');
const User = require('../models/User');
const buildingData = require('../../data/buildings.json');

// --- Helper to calculate upgrade cost ---
const getUpgradeCost = (buildingId, level) => {
    const building = buildingData[buildingId];
    const cost = {};
    for (const resource in building.cost.base) {
        cost[resource] = Math.floor(building.cost.base[resource] * Math.pow(building.cost.multiplier, level - 1));
    }
    return cost;
};

// --- Show the main build menu ---
const showBuildMenu = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id });
        if (!user) return ctx.reply('Could not find your empire.');

        let menuText = '--- Build & Upgrade ---\n\nSelect a building to upgrade:\n';
        const buttons = [];

        for (const buildingId in buildingData) {
            const building = buildingData[buildingId];
            const currentLevel = user[building.levelField];
            const cost = getUpgradeCost(buildingId, currentLevel);
            
            const costString = Object.entries(cost).map(([res, val]) => `${res.charAt(0).toUpperCase()}:${val}`).join(' ');
            
            buttons.push(
                Markup.button.callback(
                    `Upgrade ${building.name} (Lvl ${currentLevel}) - Cost: ${costString}`,
                    `build_${buildingId}`
                )
            );
        }

        const keyboard = Markup.inlineKeyboard(buttons, { columns: 1 });
        ctx.reply(menuText, keyboard);

    } catch (error) {
        console.error('Error showing build menu:', error);
        ctx.reply('An error occurred while fetching building data.');
    }
};

// --- Handle the building upgrade ---
const selectBuildingToBuild = async (ctx) => {
    try {
        const buildingId = ctx.match[1];
        const building = buildingData[buildingId];
        const user = await User.findOne({ telegramId: ctx.from.id });

        if (!building || !user) {
            return ctx.answerCbQuery('Error fetching data.');
        }

        const currentLevel = user[building.levelField];
        const baseCost = getUpgradeCost(buildingId, currentLevel);
        
        // --- Apply Gusali (Infrastructure) tax discount ---
        const discount = 1 - (user.taxAllocation.gusali / 200); // e.g., 20% allocation = 10% discount
        const cost = {};
        for (const resource in baseCost) {
            cost[resource] = Math.floor(baseCost[resource] * discount);
        }
        // --- End of discount logic ---


        // Check resources
        for (const resource in cost) {
            if (user[resource] < cost[resource]) {
                let costString = Object.entries(cost).map(([res, val]) => `${val} ${res}`).join(', ');
                let userString = Object.entries(cost).map(([res, val]) => `${user[res]} ${res}`).join(', ');

                let reply = `Not enough resources to upgrade ${building.name}.\n`;
                reply += `Required: ${costString}.\n`;
                reply += `You have: ${userString}.`;
                 if (discount < 1) {
                    reply += `\n(A ${((1-discount)*100).toFixed(0)}% discount from your Gusali budget has been applied.)`;
                }
                return ctx.answerCbQuery(reply, { show_alert: true });
            }
        }

        // Deduct cost, increase level, and apply effect
        for (const resource in cost) {
            user[resource] -= cost[resource];
        }
        user[building.levelField] += 1;
        user[building.effect.stat] += building.effect.baseValue;

        await user.save();

        ctx.answerCbQuery(`Upgraded ${building.name} to Level ${user[building.levelField]}!`);
        // Refresh the menu
        await ctx.deleteMessage();
        showBuildMenu(ctx);

    } catch (error) {
        console.error('Error upgrading building:', error);
        ctx.answerCbQuery('An error occurred during the upgrade.');
    }
};

module.exports = { showBuildMenu, selectBuildingToBuild };
