const { Markup } = require('telegraf');
const User = require('../models/User');
const Territory = require('../models/Territory');
const Tribe = require('../models/Tribe');
const UserTribe = require('../models/UserTribe'); // Import UserTribe
const Army = require('../models/Army');
const territories = require('../../data/territories.json');
const tribes = require('../../data/tribes.json');
const { formatNumber } = require('../utils/formatNumber');
const { checkTutorial } = require('./tutorialHandler');

const handleScout = async (ctx) => {
    if (checkTutorial(ctx, 'scout')) {
        return;
    }

    const telegramId = ctx.from.id;

    try {
        const user = await User.findOne({ telegramId }).populate('army');
        if (!user) {
            return ctx.reply("You have not started your journey yet. Use /start to begin.");
        }

        if (!user.army || user.army.maniniktik < 1) {
            return ctx.reply("You have no Maniniktik (scouts) to send. Train some first!");
        }

        const discoveredIds = user.discoveredTerritories;
        // If it's the first scout, guarantee a territory with a tribe
        let discoveredTerritory;
        if (user.discoveredTerritories.length === 0) {
            discoveredTerritory = territories.find(t => t.id === 'tarlac_plains');
        } else {
            const undiscoveredTerritories = territories.filter(t => !user.discoveredTerritories.includes(t.id));
            if (undiscoveredTerritories.length === 0) {
                return ctx.reply("Your scouts have explored every known land. There are no more territories to discover for now.");
            }
            discoveredTerritory = undiscoveredTerritories[Math.floor(Math.random() * undiscoveredTerritories.length)];
        }

        user.discoveredTerritories.push(discoveredTerritory.id);
        
        const territoryData = {
            territoryId: discoveredTerritory.id,
            name: discoveredTerritory.name,
            type: discoveredTerritory.type,
            resources: discoveredTerritory.resources,
        };

        // If a tribe is in the territory, associate it
        if (discoveredTerritory.tribe) {
            const tribeInfo = tribes.find(t => t.id === discoveredTerritory.tribe);
            if (tribeInfo) {
                let tribe = await Tribe.findOne({ tribeId: tribeInfo.id });
                if (!tribe) {
                    tribe = await Tribe.create({
                        tribeId: tribeInfo.id,
                        name: tribeInfo.name,
                        personality: tribeInfo.personality,
                    });
                }
                territoryData.tribe = tribe._id;

                // Create UserTribe relationship if it doesn't exist
                let userTribe = await UserTribe.findOne({ user: user._id, tribe: tribe._id });
                if (!userTribe) {
                    userTribe = await UserTribe.create({
                        user: user._id,
                        tribe: tribe._id,
                        relation_points: tribeInfo.initial_relations,
                        discovered: true,
                    });
                } else if (!userTribe.discovered) {
                    userTribe.discovered = true;
                    await userTribe.save();
                }
            }
        }
        
        await user.army.save();
        await user.save();
        
        const existingTerritory = await Territory.findOne({ territoryId: discoveredTerritory.id });
        if (!existingTerritory) {
            await Territory.create(territoryData);
        }

        let response = `Your Maniniktik has returned from their expedition!\n\n`;
        response += `They have discovered **${discoveredTerritory.name}**.\n`;
        response += `> ${discoveredTerritory.description}\n\n`;
        response += `Land Type: ${discoveredTerritory.type}\n`;

        if (discoveredTerritory.resources) {
            response += `Resources:\n`;
            for (const [resource, bonus] of Object.entries(discoveredTerritory.resources)) {
                const readableResource = resource.replace('Production', ' Production');
                response += `  - ${readableResource.charAt(0).toUpperCase() + readableResource.slice(1)}: +${bonus}%\n`;
            }
        }
        
        if (discoveredTerritory.tribe) {
            const tribeInfo = tribes.find(t => t.id === discoveredTerritory.tribe);
            response += `\nYour scouts also report the presence of a local tribe: **${tribeInfo.name}**.\n`;
            response += `> ${tribeInfo.description}\n`;
            response += `They appear to be **${tribeInfo.personality}**.`;
        }

        ctx.replyWithMarkdown(response);

    } catch (error) {
        console.error('Error in handleScout:', error);
        ctx.reply("An error occurred while scouting.");
    }
};

const showScoutReportMenu = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id }).populate('army');
        if (!user) {
            return ctx.reply("You have not started your journey yet. Use /start to begin.");
        }

        if (!user.army || user.army.maniniktik < 1) {
            return ctx.reply("You have no Maniniktik (scouts) to send. Train some first!");
        }

        const discoveredIds = user.discoveredTerritories;
        if (discoveredIds.length === 0) {
            return ctx.reply("You have not discovered any territories yet. Use /scout to discover new lands.");
        }

        const territoryButtons = discoveredIds.map(tId => {
            const terData = territories.find(td => td.id === tId);
            return Markup.button.callback(terData.name, `scout_report_${tId}`);
        });

        const keyboard = Markup.inlineKeyboard(territoryButtons, { columns: 2 });
        ctx.reply('Choose a territory to get a detailed scout report:', keyboard);

    } catch (error) {
        console.error('Error showing scout report menu:', error);
        ctx.reply('An error occurred while fetching your discovered territories.');
    }
};

const handleScoutReport = async (ctx) => {
    try {
        const territoryId = ctx.match[1];
        const user = await User.findOne({ telegramId: ctx.from.id }).populate('army');

        if (!user) {
            return ctx.answerCbQuery('Could not find your empire. Please use /start first.');
        }

        if (!user.army || user.army.maniniktik < 1) {
            return ctx.answerCbQuery("You have no Maniniktik (scouts) to send. Train some first!");
        }

        // Consume one scout
        user.army.maniniktik -= 1;
        await user.army.save();

        const territory = await Territory.findOne({ territoryId }).populate({
            path: 'owner',
            populate: {
                path: 'kingdom army'
            }
        });

        if (!territory) {
            return ctx.answerCbQuery('This territory is unknown.');
        }

        const terData = territories.find(t => t.id === territory.territoryId);
        let report = `--- Scout Report: ${territory.name} ---\n\n`;

        if (territory.owner) {
            const owner = territory.owner;
            const ownerArmy = owner.army;
            const totalUnits = ownerArmy.kawal + ownerArmy.mambabatek + ownerArmy.pintados + ownerArmy.karakoa;
            
            let armySizeCategory = 'Unknown';
            if (totalUnits < 100) armySizeCategory = 'Very Small';
            else if (totalUnits < 500) armySizeCategory = 'Small';
            else if (totalUnits < 2000) armySizeCategory = 'Medium';
            else if (totalUnits < 10000) armySizeCategory = 'Large';
            else armySizeCategory = 'Massive';

            report += `Owner: ${owner.kingdom.name}\n`;
            report += `Army Size: ${armySizeCategory}\n`;
            report += `Description: ${terData.description}\n`;
        } else {
            report += `Owner: None (Neutral)\n`;
            report += `Estimated Defending Power: ${terData.defensePower}\n`;
            report += `Description: ${terData.description}\n`;
        }

        await ctx.answerCbQuery();
        await ctx.editMessageText(report);

    } catch (error) {
        console.error('Error handling scout report:', error);
        ctx.answerCbQuery('An error occurred while generating the report.');
    }
};


module.exports = { handleScout, showScoutReportMenu, handleScoutReport };
