const User = require('./models/User');
const fs = require('fs');
const path = require('path');
const { triggerRandomEvent, applyEvent } = require('./events');

const historicalEvents = JSON.parse(fs.readFileSync(path.join(__dirname, '../data/events.json'), 'utf8'));

let lastEventDate = new Date().getDate();

let lastEventTriggerTime = null; // In-memory store for the last event time

const triggerDailyEvents = (bot) => {
    // PHT is UTC+8
    const PHT_OFFSET = 8 * 60 * 60 * 1000;
    const now = new Date();
    
    // Get current time in PHT
    const nowPHT = new Date(now.getTime() + PHT_OFFSET);
    const phtHours = nowPHT.getUTCHours();
    const phtDay = nowPHT.getUTCDate();

    // Set the initial last event trigger time if it's not set
    if (lastEventTriggerTime === null) {
        if (phtHours >= 8) {
            // If it's already past 8 AM PHT, set the last trigger to before 8 AM today
            const sevenAmPHT = new Date(nowPHT);
            sevenAmPHT.setUTCHours(7, 0, 0, 0);
            lastEventTriggerTime = new Date(sevenAmPHT.getTime() - PHT_OFFSET);
        } else {
            // If it's before 8 AM PHT, set the last trigger to yesterday
            lastEventTriggerTime = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        }
        console.log('Initialized last event trigger time to:', lastEventTriggerTime);
    }

    const lastEventPHT = new Date(lastEventTriggerTime.getTime() + PHT_OFFSET);
    const lastEventPhtDay = lastEventPHT.getUTCDate();

    // Check if it's past 8 AM PHT and it's a new day
    if (phtHours >= 8 && phtDay !== lastEventPhtDay) {
        console.log('A new day has begun in PHT, triggering random surprise event.');
        const event = triggerRandomEvent();
        applyEvent(event, bot);
        lastEventTriggerTime = now; // Update the last trigger time
    }

    // Note: The in-memory `lastEventTriggerTime` will reset on bot restart.
    // For a persistent solution, this timestamp should be stored in a database.
};

const startResourceGeneration = (bot) => {
    console.log('Game tick started: Resource generation is active.');

    // Run every hour
    setInterval(async () => {
        try {
            // Use MongoDB's aggregation pipeline to update resources for all users in one go.
            // This is far more efficient than fetching every user and updating them individually.
            await User.updateMany(
                {}, // an empty filter to match all users
                [
                    {
                        $set: {
                            gold: { 
                                $add: [
                                    '$gold', 
                                    { 
                                        $multiply: [
                                            '$goldProduction', 
                                            { $add: [1, { $divide: ['$taxAllocation.kaban', 100] }] },
                                            { $add: [1, { $divide: ['$goldProductionBonusPercent', 100] }] }
                                        ] 
                                    }
                                ] 
                            },
                            food: { 
                                $add: [
                                    '$food', 
                                    { 
                                        $multiply: [
                                            '$foodProduction', 
                                            { $add: [1, { $divide: ['$taxAllocation.pagsasaka', 100] }] },
                                            { $add: [1, { $divide: ['$foodProductionBonusPercent', 100] }] }
                                        ] 
                                    }
                                ] 
                            },
                            timber: { 
                                $add: [
                                    '$timber',
                                    {
                                        $multiply: [
                                            '$timberProduction',
                                            { $add: [1, { $divide: ['$timberProductionBonusPercent', 100] }] }
                                        ]
                                    }
                                ]
                            },
                            iron: { 
                                $add: [
                                    '$iron',
                                    {
                                        $multiply: [
                                            '$ironProduction',
                                            { $add: [1, { $divide: ['$ironProductionBonusPercent', 100] }] }
                                        ]
                                    }
                                ]
                            },
                            population: {
                                $add: [
                                    '$population',
                                    {
                                        $multiply: [
                                            '$population',
                                            0.001, // baseGrowthRate
                                            { $divide: ['$happiness', 100] }
                                        ]
                                    }
                                ]
                            },
                            economy: {
                                $add: [
                                    '$goldProduction',
                                    '$foodProduction',
                                    '$timberProduction',
                                    '$ironProduction'
                                ]
                            },
                        }
                    }
                ]
            );
            console.log('Game tick: All user resources have been updated.');
            
            // --- Year Change Logic ---
            const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
            const updatedUsers = await User.find({ yearStartDate: { $lte: oneWeekAgo } });

            if (updatedUsers.length > 0) {
                console.log(`A new year has begun for ${updatedUsers.length} users.`);
                // Here you can trigger any "new year" events for each user.
                // For now, we just reset the date.
                await User.updateMany(
                    { _id: { $in: updatedUsers.map(u => u._id) } },
                    { $set: { yearStartDate: new Date() } }
                );
            }

            triggerDailyEvents(bot);

        } catch (error) {
            console.error('Error during resource generation tick:', error);
        }
    }, 3600000); // 1 hour in milliseconds
};

module.exports = { startResourceGeneration };
