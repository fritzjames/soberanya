const User = require('../models/User');
const Army = require('../models/Army');
const Research = require('../models/Research');
const { Markup } = require('telegraf');

// This map will store user IDs that have initiated a reset, to await confirmation.
const resetConfirmation = new Map();

const resetHandler = (ctx) => {
    const telegramId = ctx.from.id;
    // Mark user for confirmation
    resetConfirmation.set(telegramId, true);
    
    // Set a timeout to auto-cancel the confirmation
    setTimeout(() => {
        if (resetConfirmation.has(telegramId)) {
            resetConfirmation.delete(telegramId);
        }
    }, 30000); // Confirmation expires in 30 seconds

    return ctx.reply(
        'Are you sure you want to reset your account? All your progress will be permanently deleted.\n\n' +
        'To confirm, send /reset_confirm within 30 seconds.',
        Markup.removeKeyboard() // Hide the main menu during this sensitive operation
    );
};

const resetConfirmHandler = async (ctx) => {
    const telegramId = ctx.from.id;
    // Check if the user has initiated a reset
    if (!resetConfirmation.has(telegramId)) {
        return ctx.reply('No reset confirmation found or it has expired. Please start with /reset again.');
    }

    try {
        const user = await User.findOne({ telegramId });

        if (!user) {
            // Clear confirmation and inform user
            resetConfirmation.delete(telegramId);
            return ctx.reply('Could not find an account to reset. You can start fresh with the /start command.');
        }

        // Delete user's army, research, and then the user document
        await Army.deleteOne({ user: user._id });
        await Research.deleteOne({ user: user._id });
        await User.deleteOne({ telegramId });

        // Clear the confirmation status
        resetConfirmation.delete(telegramId);
        
        return ctx.reply('Your empire has been laid to rest. You may begin anew with the /start command.');

    } catch (error) {
        console.error('Error resetting account:', error);
        return ctx.reply('An error occurred while resetting your account. Please try again.');
    }
};

module.exports = { resetHandler, resetConfirmHandler };