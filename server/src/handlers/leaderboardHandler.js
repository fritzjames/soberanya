const User = require('../models/User');
const Army = require('../models/Army');
const Kingdom = require('../models/Kingdom');
const unitData = require('../../data/units.json');
const { calculateArmyStats } = require('../utils/combat');

const showLeaderboard = async (ctx) => {
    try {
        const users = await User.find().populate('kingdom');
        const armies = await Army.find();

        const leaderboardData = [];

        for (const user of users) {
            const army = armies.find(a => a.user.equals(user._id));
            if (!army || !user.kingdom) continue; // Skip users without an army or kingdom

            const userArmyComposition = { 
                kawal: army.kawal, 
                mambabatek: army.mambabatek, 
                pintados: army.pintados, 
                karakoa: army.karakoa 
            };
            const armyStats = calculateArmyStats(userArmyComposition, user);
            const totalArmyPower = armyStats.totalAttack + armyStats.totalDefense;

            // Simple power calculation
            const totalPower = totalArmyPower 
                             + (user.gold / 100) 
                             + (user.food / 200);

            leaderboardData.push({
                kingdomName: user.kingdom.name,
                totalPower: totalPower,
            });
        }

        leaderboardData.sort((a, b) => b.totalPower - a.totalPower);

        let leaderboardMessage = `--- Imperial Power Leaderboard ---

`; // Using backticks for safety

        if (leaderboardData.length === 0) {
            leaderboardMessage += "No empires have been established yet.";
        } else {
            leaderboardData.slice(0, 10).forEach((entry, index) => { // Top 10
                leaderboardMessage += `*${index + 1}.* ${entry.kingdomName} (Power: ${entry.totalPower.toFixed(0)})
`;
            });
        }

        ctx.replyWithMarkdown(leaderboardMessage);

    } catch (error) {
        console.error('Error showing leaderboard:', error);
        ctx.reply('An error occurred while fetching the leaderboard.');
    }
};

module.exports = { showLeaderboard };
