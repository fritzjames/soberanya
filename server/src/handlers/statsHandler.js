const User = require('../models/User');
const Army = require('../models/Army');
const Research = require('../models/Research');
const buildingsData = require('../../data/buildings.json');
const { checkTutorial } = require('./tutorialHandler');

const statsHandler = async (ctx) => {
    if (checkTutorial(ctx, 'stats')) {
        return;
    }
    try {
        const telegramId = ctx.from.id;
        const user = await User.findOne({ telegramId }).populate('kingdom');

        if (!user || !user.kingdom) {
            return ctx.reply('You have not chosen a kingdom yet. Use /start to begin.');
        }

        let army = await Army.findOne({ user: user._id });
        if (!army) {
            // If army data is missing, create it. This is a fallback for older users.
            army = new Army({ user: user._id });
            await army.save();
            user.army = army._id;
            await user.save();
            ctx.reply('We have just set up your army records. You can now view your stats.');
        }

        const research = await Research.findOne({ user: user._id });

        let researchMessage = '';
        if (research && research.completed.length > 0) {
            researchMessage = `
**Research:**
${research.completed.map(tech => `- ${tech}`).join('\n')}
            `;
        } else {
            researchMessage = `
**Research:**
- No research completed yet.
            `;
        }

        let buildingsMessage = '';
        const userBuildings = [];
        for (const key in user._doc) {
            if (key.endsWith('Level')) {
                const buildingNameKey = key.replace('Level', '');
                const building = buildingsData[buildingNameKey.toLowerCase()];
                if (building) {
                    userBuildings.push(`- ${building.name}: Level ${user[key]}`);
                }
            }
        }
        if (userBuildings.length > 0) {
            buildingsMessage = `
**Buildings:**
${userBuildings.join('\n')}
            `;
        } else {
            buildingsMessage = `
**Buildings:**
- No buildings constructed yet.
            `;
        }

        const { kingdom, population, economy, happiness, foodProduction, goldProduction, gold, food, iron, timber } = user;
        const { kawal, mambabatek, pintados, karakoa } = army;

        const statsMessage = `
--- Your Empire: ${kingdom.name} ---

**Resources:**
- Gold: ${gold.toFixed(2)}
- Food: ${food.toFixed(2)}
- Iron: ${iron.toFixed(2)}
- Timber: ${timber.toFixed(2)}

**Economy:**
- Population: ${population.toFixed(0)}
- Happiness: ${happiness}%
- Economy Value: ${economy}
- Gold Production: ${goldProduction}/hr
- Food Production: ${foodProduction}/hr

**Production Bonuses:**
- Food: +${user.foodProductionBonusPercent}%
- Gold: +${user.goldProductionBonusPercent}%
- Timber: +${user.timberProductionBonusPercent}%
- Iron: +${user.ironProductionBonusPercent}%

**Military:**
- Kawal: ${kawal.toLocaleString()}
- Mambabatek: ${mambabatek.toLocaleString()}
- Pintados: ${pintados.toLocaleString()}
- Karakoa (Warships): ${karakoa.toLocaleString()}

**Gacha Bonuses:**
- Attack Bonus: +${user.gacha_attack_bonus_percent}%
- Defense Bonus: +${user.gacha_defense_bonus_percent}%
${buildingsMessage}
${researchMessage}
        `;

        ctx.replyWithMarkdown(statsMessage.trim());

    } catch (error) {
        console.error(error);
        ctx.reply('An error occurred while fetching your stats.');
    }
};

module.exports = statsHandler;
