const Territory = require('../models/Territory');
const User = require('../models/User');
const allTerritoryData = require('../../data/territories.json');

const showMap = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id });
        if (!user) {
            return ctx.reply('Cannot generate map without an empire. Please /start first.');
        }

        const territories = await Territory.find({}).populate({
            path: 'owner',
            select: 'kingdom',
            populate: {
                path: 'kingdom',
                select: 'name'
            }
        });

        const territoryMap = new Map(territories.map(t => [t.territoryId, t]));

        let mapMessage = `--- World Map ---

`; // Using backticks for safety

        for (const terData of allTerritoryData) {
            const territory = territoryMap.get(terData.id);
            let ownerDisplay = 'Unconquered';

            if (territory && territory.owner) {
                const kingdomName = territory.owner.kingdom ? territory.owner.kingdom.name : 'an unknown kingdom';
                ownerDisplay = `Owned by: *${kingdomName}*`;
                if (territory.owner._id.equals(user._id)) {
                    ownerDisplay += ' (Your Territory)';
                }
            }
            mapMessage += `🗺️ *${terData.name}* - ${ownerDisplay}\n`;
        }

        ctx.replyWithMarkdown(mapMessage);

    } catch (error) {
        console.error('Error showing map:', error);
        ctx.reply('An error occurred while generating the map.');
    }
};

module.exports = { showMap };