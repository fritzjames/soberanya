const { activeEvents } = require('../events');

const showCurrentEvent = (ctx) => {
    let message = '--- Active World Events ---\n\n';

    if (activeEvents.length === 0) {
        message += 'There are no active events at the moment.';
    } else {
        activeEvents.forEach(event => {
            const timeRemaining = event.expires ? Math.round((event.expires.getTime() - Date.now()) / (1000 * 60)) : null;
            message += `**${event.name}**\n`;
            message += `${event.description}\n`;
            if (timeRemaining) {
                message += `*Time remaining: ${timeRemaining} minutes*\n\n`;
            }
        });
    }

    ctx.replyWithMarkdown(message);
};

module.exports = { showCurrentEvent };
