const User = require('../models/User');

const claimReliefHandler = async (ctx) => {
    try {
        const user = await User.findOne({ telegramId: ctx.from.id });
        if (!user) {
            return ctx.reply('You must start an empire first with /start.');
        }

        if (user.hasClaimedRelief) {
            return ctx.reply('You have already claimed your one-time economic relief package.');
        }

        // Add resources and set the flag
        user.food += 200;
        user.timber += 200;
        user.hasClaimedRelief = true;

        await user.save();

        ctx.reply(
            'An economic relief package has arrived! You have received 200 Food and 200 Timber.\n\n' +
            'Spend it wisely to grow your empire!'
        );

    } catch (error) {
        console.error('Error claiming relief:', error);
        ctx.reply('An error occurred while processing your claim.');
    }
};

module.exports = { claimReliefHandler };
