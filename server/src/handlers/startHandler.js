const { Markup } = require('telegraf');
const User = require('../models/User');
const Kingdom = require('../models/Kingdom');
const Army = require('../models/Army');
const Research = require('../models/Research');
const { showMainMenu } = require('./menuHandler');
const { startTutorial } = require('./tutorialHandler'); // Import startTutorial
const allTechnologies = require('../../data/technologies.json');
const allBuildings = require('../../data/buildings.json');
const kingdomUnits = require('../../data/kingdom-units.json');
const unitData = require('../../data/units.json'); // Import unitData

const startHandler = async (ctx) => {
    try {
        const telegramId = ctx.from.id;
        console.log(`Searching for user with telegramId: ${telegramId}`);
        let user = await User.findOne({ telegramId });

        if (!user) {
            console.log('User not found, creating new user...');
            // Create the user and their related documents
            user = new User({ telegramId });
            await user.save();
            console.log('User created:', user);

            const army = new Army({ user: user._id });
            const research = new Research({ user: user._id });
            await Promise.all([army.save(), research.save()]);
            console.log('Army and Research created for user.');

            user.army = army._id;
            user.research = research._id;
            await user.save();
            console.log('User updated with army and research IDs.');

            ctx.reply('Welcome to EMPIRE OF THE ANCIENT PHILIPPINES! Please choose your kingdom to begin your journey.');
        } else {
            console.log('User found:', user);
            if (user.kingdom) {
                const kingdom = await Kingdom.findById(user.kingdom);
                if (!kingdom) {
                    console.log(`User's kingdom (${user.kingdom}) not found. Resetting kingdom.`);
                    user.kingdom = null;
                    await user.save();
                }
            }
        }

        if (user.kingdom) {
            ctx.reply('You have already chosen your kingdom. Use the menu to command your empire.');
            return showMainMenu(ctx);
        }

        const kingdoms = await Kingdom.find({});
        const keyboard = Markup.inlineKeyboard(
            kingdoms.map(k => Markup.button.callback(k.name, `choose_kingdom_${k._id}`)),
            { columns: 2 }
        );

        ctx.reply('Choose your Kingdom:', keyboard);
    } catch (error) {
        console.error(error);
        ctx.reply('An error occurred while starting the game.');
    }
};

const chooseKingdomHandler = async (ctx) => {
    try {
        const telegramId = ctx.from.id;
        const kingdomId = ctx.match[1];

        const user = await User.findOne({ telegramId });
        if (!user || user.kingdom) {
            return ctx.answerCbQuery();
        }

        const kingdom = await Kingdom.findById(kingdomId);
        if (!kingdom) {
            return ctx.answerCbQuery();
        }

        user.kingdom = kingdom._id;
        
        // --- Apply Starting Bonuses ---
        let bonusMessage = '\n\n**Starting Bonuses:**\n';

        // 1. Random Technology
        const techKeys = Object.keys(allTechnologies);
        const randomTechKey = techKeys[Math.floor(Math.random() * techKeys.length)];
        const randomTech = allTechnologies[randomTechKey];
        const research = await Research.findOne({ user: user._id });
        if (research && !research.completed.includes(randomTechKey)) {
            research.completed.push(randomTechKey);
            await research.save();
            bonusMessage += `- You have unlocked the **${randomTech.name}** technology!\n`;
        }

        // 2. Random Building Level-Up
        const buildingKeys = Object.values(allBuildings).map(b => b.levelField);
        const randomBuildingKey = buildingKeys[Math.floor(Math.random() * buildingKeys.length)];
        user[randomBuildingKey] += 1;
        const randomBuildingName = allBuildings[randomBuildingKey.replace('Level', '').toLowerCase()].name;
        bonusMessage += `- Your **${randomBuildingName}** has been upgraded to Level 2!\n`;

        // 3. Free Unique Units
        const uniqueUnitId = kingdomUnits[kingdom._id];
        if (uniqueUnitId) {
            const army = await Army.findOne({ user: user._id });
            if (army) {
                army[uniqueUnitId] = (army[uniqueUnitId] || 0) + 10;
                await army.save();
                const unitName = unitData[uniqueUnitId] ? unitData[uniqueUnitId].name : uniqueUnitId.replace('_', ' ');
                bonusMessage += `- 10 **${unitName}** have joined your army!\n`;
            }
        }
        
        await user.save();
        await user.populate('research'); // Ensure research is populated on the user object

        await ctx.answerCbQuery();
        await ctx.editMessageText(`Welcome, ruler of ${kingdom.name}! Your empire awaits your command.${bonusMessage}`, { parse_mode: 'Markdown' });
        
        // Start the tutorial for new users
        ctx.session.inTutorial = true;
        ctx.session.tutorialStep = 0;
        return startTutorial(ctx);

    } catch (error) {
        console.error(error);
        ctx.answerCbQuery('An error occurred.');
    }
};


module.exports = { startHandler, chooseKingdomHandler };
