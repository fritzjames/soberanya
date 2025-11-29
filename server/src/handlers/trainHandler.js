const { Markup } = require('telegraf');
const User = require('../models/User');
const Army = require('../models/Army');
const unitData = require('../../data/units.json');
const { checkTutorial } = require('./tutorialHandler');

// --- Main function to show the training menu ---
const showTrainMenu = (ctx) => {
    if (checkTutorial(ctx, 'train')) {
        return;
    }
    const unitButtons = Object.keys(unitData).map(unitId => {
        const unit = unitData[unitId];
        const cost = unit.cost;
        const costString = `(G:${cost.gold || 0} F:${cost.food || 0} T:${cost.timber || 0} I:${cost.iron || 0})`;
        return Markup.button.callback(`${unit.name} ${costString}`, `train_${unitId}`);
    });

    const keyboard = Markup.inlineKeyboard(unitButtons, { columns: 1 });
    ctx.reply('Select a unit to train:', keyboard);
};


// --- Handler for when a user selects a unit ---
const selectUnitToTrain = (ctx) => {
    const unitId = ctx.match[1];
    const unit = unitData[unitId];

    if (!unit) {
        return ctx.answerCbQuery('Unknown unit selected.');
    }

    // Initialize session if it's not already present
    if (!ctx.session) {
        ctx.session = {};
    }

    // Use session to store which unit the user is training
    ctx.session.action = 'training';
    ctx.session.unitId = unitId;

    ctx.answerCbQuery(`You selected ${unit.name}.`);
    ctx.reply(`How many ${unit.name} would you like to train? Please reply with a number.`);
};


// --- Handler to process the quantity after user replies ---
const handleTrainQuantity = async (ctx) => {
    // Check if the user is in the 'training' state
    if (!ctx.session || ctx.session.action !== 'training' || !ctx.session.unitId) {
        // This is a regular message, not a quantity reply.
        // We can add logic here to reply something funny or helpful.
        // For now, we do nothing to keep it clean.
        return;
    }

    const quantity = parseInt(ctx.message.text, 10);
    const unitId = ctx.session.unitId;
    const unit = unitData[unitId];
    const telegramId = ctx.from.id;

    // Clear the session state to prevent accidental double-training
    ctx.session.action = null;
    ctx.session.unitId = null;

    if (isNaN(quantity) || quantity <= 0) {
        return ctx.reply('Invalid number. Please enter a positive number to train.');
    }

    try {
        const user = await User.findOne({ telegramId });

        if (!user) {
            return ctx.reply('Could not find your empire. Please use /start.');
        }

        let army = await Army.findOne({ user: user._id });

        if (!army) {
            army = new Army({ user: user._id });
            await army.save();
            user.army = army._id;
            await user.save();
        }
        
        // --- Apply Hukbo (Military) tax discount ---
        const discount = 1 - (user.taxAllocation.hukbo / 200); // e.g., 20% allocation = 10% discount

        // Calculate total cost with discount
        const totalCost = {
            gold: Math.floor((unit.cost.gold || 0) * quantity * discount),
            food: Math.floor((unit.cost.food || 0) * quantity * discount),
            timber: Math.floor((unit.cost.timber || 0) * quantity * discount),
            iron: Math.floor((unit.cost.iron || 0) * quantity * discount),
        };
        // --- End of discount logic ---

        // Check if user has enough resources
        if (user.gold < totalCost.gold || user.food < totalCost.food || user.timber < totalCost.timber || user.iron < totalCost.iron) {
            let reply = 'You do not have enough resources.\n';
            reply += `Required: G:${totalCost.gold} F:${totalCost.food} T:${totalCost.timber} I:${totalCost.iron}\n`;
            reply += `You have: G:${user.gold} F:${user.food} T:${user.timber} I:${user.iron}`;
            if (discount < 1) {
                reply += `\n(A ${((1-discount)*100).toFixed(0)}% discount from your Hukbo budget has been applied.)`;
            }
            return ctx.reply(reply);
        }

        // Deduct resources and add units
        user.gold -= totalCost.gold;
        user.food -= totalCost.food;
        user.timber -= totalCost.timber;
        user.iron -= totalCost.iron;
        
        army[unitId] += quantity;

        // Save changes to the database
        await user.save();
        await army.save();

        return ctx.reply(`Training complete! ${quantity} ${unit.name}(s) have been added to your army.`);

    } catch (error) {
        console.error('Error during training:', error);
        return ctx.reply('An error occurred while training your units.');
    }
};

module.exports = { showTrainMenu, selectUnitToTrain, handleTrainQuantity };
