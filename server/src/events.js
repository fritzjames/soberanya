const User = require('./models/User');
const Army = require('./models/Army');

const activeEvents = [];

const randomEvents = [
    {
        name: 'Bountiful Harvest',
        description: 'A bountiful harvest has led to a surplus of food.',
        effect: {
            type: 'resource_multiplier',
            resource: 'food',
            multiplier: 2,
            duration: 10, // in hours
        },
    },
    {
        name: 'Gold Rush',
        description: 'A new vein of gold has been discovered!',
        effect: {
            type: 'resource_multiplier',
            resource: 'gold',
            multiplier: 2,
            duration: 10, // in hours
        },
    },
    {
        name: 'Technological Breakthrough',
        description: 'A technological breakthrough has accelerated research.',
        effect: {
            type: 'research_speed_multiplier',
            multiplier: 2,
            duration: 10, // in hours
        },
    },
    {
        name: 'Famine',
        description: 'A severe famine has struck the lands.',
        effect: {
            type: 'resource_multiplier',
            resource: 'food',
            multiplier: 0.5,
            duration: 10, // in hours
        },
    },
    {
        name: 'Plague',
        description: 'A plague is sweeping through the empire, killing soldiers.',
        effect: {
            type: 'unit_modifier',
            unit: 'all',
            modifier: -0.1, // 10% reduction in all units
        },
    }
];

const historicalEvents = [
    // Will be populated from events.json
];

const triggerRandomEvent = () => {
    const event = randomEvents[Math.floor(Math.random() * randomEvents.length)];
    console.log(`A random event has occurred: ${event.name}`);
    return event;
}

const applyEvent = async (event, bot) => {
    console.log(`Applying event: ${event.name}`);
    const { effect } = event;

    await broadcastMessage(bot, `📢 Attention! A new event has occurred: ${event.name}\n\n${event.description}`);

    const eventData = {
        name: event.name,
        description: event.description,
        expires: null,
    };

    if (effect.duration) {
        eventData.expires = new Date(Date.now() + effect.duration * 3600000);
    } else {
        // For instantaneous events, show them for a short time
        eventData.expires = new Date(Date.now() + 60000); // 1 minute
    }
    activeEvents.push(eventData);


    switch (effect.type) {
        case 'resource_multiplier':
            await applyResourceMultiplier(event.name, effect, bot);
            break;
        case 'unit_modifier':
            await applyUnitModifier(event.name, effect, bot);
            break;
        case 'research_speed_multiplier':
            console.log('Research speed multiplier not implemented yet.');
            break;
        default:
            console.log(`Unknown event type: ${effect.type}`);
    }
}

const applyResourceMultiplier = async (eventName, effect, bot) => {
    const { resource, multiplier, duration } = effect;
    const productionField = `${resource}Production`;

    try {
        await User.updateMany({}, [{ $set: { [productionField]: { $multiply: [`$${productionField}`, multiplier] } } }]);
        console.log(`Applied ${eventName}: ${productionField} multiplied by ${multiplier}.`);
        await broadcastMessage(bot, `📈 Your ${resource} production is now at ${multiplier * 100}% of its normal rate for ${duration} hours.`);

        // Revert the effect after the duration
        setTimeout(async () => {
            try {
                await User.updateMany({}, [{ $set: { [productionField]: { $divide: [`$${productionField}`, multiplier] } } }]);
                console.log(`Reverted event: ${eventName}.`);
                await broadcastMessage(bot, `📉 The "${eventName}" event has ended. Your ${resource} production has returned to normal.`);
                
                // Remove from active events
                const eventIndex = activeEvents.findIndex(e => e.name === eventName);
                if (eventIndex > -1) {
                    activeEvents.splice(eventIndex, 1);
                }

            } catch (error) {
                console.error(`Error reverting resource multiplier for ${eventName}:`, error);
            }
        }, duration * 3600000); // duration in hours

    } catch (error) {
        console.error(`Error applying resource multiplier for ${eventName}:`, error);
    }
};

const applyUnitModifier = async (eventName, effect, bot) => {
    const { modifier } = effect;
    try {
        await Army.updateMany({}, [
            {
                $set: {
                    kawal: { $max: [0, { $floor: { $add: ['$kawal', { $multiply: ['$kawal', modifier] }] } }] },
                    mambabatek: { $max: [0, { $floor: { $add: ['$mambabatek', { $multiply: ['$mambabatek', modifier] }] } }] },
                    pintados: { $max: [0, { $floor: { $add: ['$pintados', { $multiply: ['$pintados', modifier] }] } }] },
                    karakoa: { $max: [0, { $floor: { $add: ['$karakoa', { $multiply: ['$karakoa', modifier] }] } }] },
                }
            }
        ]);
        console.log(`Applied unit modifier: ${modifier * 100}% to all units.`);
        await broadcastMessage(bot, `📉 Due to the plague, all armies have been reduced by ${modifier * -100}%.`);
        
        // Remove from active events after a short delay
        setTimeout(() => {
            const eventIndex = activeEvents.findIndex(e => e.name === eventName);
            if (eventIndex > -1) {
                activeEvents.splice(eventIndex, 1);
            }
        }, 60000); // 1 minute

    } catch (error) {
        console.error('Error applying unit modifier:', error);
    }
};

const broadcastMessage = async (bot, message) => {
    try {
        const users = await User.find({}, 'telegramId');
        for (const user of users) {
            try {
                await bot.telegram.sendMessage(user.telegramId, message);
            } catch (error) {
                console.error(`Failed to send message to user ${user.telegramId}:`, error);
            }
        }
    } catch (error) {
        console.error('Error fetching users for broadcast:', error);
    }
};

module.exports = {
    triggerRandomEvent,
    applyEvent,
    activeEvents,
};
