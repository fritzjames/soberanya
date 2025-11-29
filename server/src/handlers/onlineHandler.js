const User = require('../models/User');
const Kingdom = require('../models/Kingdom'); // Assuming you want to show kingdom names

const onlineHandler = async (ctx) => {
    try {
        const threshold = new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago

        // Find users who have been active in the last 5 minutes
        const onlineUsers = await User.find({ lastActivity: { $gte: threshold } }).populate('kingdom');

        if (onlineUsers.length === 0) {
            return ctx.reply('No players are currently online.');
        }

        let message = '📊 *Online Players* 📊\n\n';
        onlineUsers.forEach((user, index) => {
            const kingdomName = user.kingdom ? user.kingdom.name : 'No Kingdom';
            message += `${index + 1}. ${kingdomName} (ID: ${user.telegramId})\n`; // Using telegramId for now
        });

        return ctx.replyWithMarkdown(message);

    } catch (error) {
        console.error('Error fetching online players:', error);
        return ctx.reply('Failed to fetch online players. Please try again later.');
    }
};

module.exports = { onlineHandler };
