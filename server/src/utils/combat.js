const unitData = require('../../data/units.json');

const calculateArmyStats = (army, user) => {
    let totalAttack = 0;
    let totalDefense = 0;

    for (const unitId in army) {
        if (unitData[unitId] && typeof army[unitId] === 'number') {
            const unit = unitData[unitId];
            let unitAttack = unit.attack;
            let unitDefense = unit.defense;

            // Apply gacha bonuses
            if (user && user.gacha_attack_bonus_percent) {
                unitAttack *= (1 + user.gacha_attack_bonus_percent / 100);
            }
            if (user && user.gacha_defense_bonus_percent) {
                unitDefense *= (1 + user.gacha_defense_bonus_percent / 100);
            }

            totalAttack += army[unitId] * unitAttack;
            totalDefense += army[unitId] * unitDefense;
        }
    }
    return { totalAttack, totalDefense };
};

const resolveCombat = (attackerArmy, defenderArmy, attackerUser, defenderUser) => {
    const attackerStats = calculateArmyStats(attackerArmy, attackerUser);
    const defenderStats = calculateArmyStats(defenderArmy, defenderUser);

    // Add randomness (0-20%)
    const attackerRoll = 1 + (Math.random() * 0.20);
    const defenderRoll = 1 + (Math.random() * 0.20);

    const finalAttackerPower = attackerStats.totalAttack * attackerRoll;
    const finalDefenderPower = defenderStats.totalDefense * defenderRoll;

    const win = finalAttackerPower > finalDefenderPower;
    
    let attackerCasualties = {};
    let defenderCasualties = {};

    const calculateCasualties = (army, lossPercent) => {
        const casualties = {};
        for (const unitId in army) {
            if (unitData[unitId]) {
                const count = Math.floor(army[unitId] * lossPercent);
                casualties[unitId] = count;
            }
        }
        return casualties;
    };

    if (win) {
        // Attacker suffers 10-30% losses on a win, Defender 40-70%
        const attackerLossPercent = 0.1 + Math.random() * 0.2;
        const defenderLossPercent = 0.4 + Math.random() * 0.3;
        attackerCasualties = calculateCasualties(attackerArmy, attackerLossPercent);
        defenderCasualties = calculateCasualties(defenderArmy, defenderLossPercent);
    } else {
        // Attacker suffers 40-70% losses on a loss, Defender 10-30%
        const attackerLossPercent = 0.4 + Math.random() * 0.3;
        const defenderLossPercent = 0.1 + Math.random() * 0.2;
        attackerCasualties = calculateCasualties(attackerArmy, attackerLossPercent);
        defenderCasualties = calculateCasualties(defenderArmy, defenderLossPercent);
    }

    return { win, finalAttackerPower, finalDefenderPower, attackerCasualties, defenderCasualties };
};


const resolveNeutralCombat = (attackerArmy, defenderPower, attackerUser) => {
    const attackerStats = calculateArmyStats(attackerArmy, attackerUser);

    // Add randomness (0-20%)
    const attackerRoll = 1 + (Math.random() * 0.20);
    const finalAttackerPower = attackerStats.totalAttack * attackerRoll;

    const win = finalAttackerPower > defenderPower;
    
    let attackerCasualties = {};

    const calculateCasualties = (army, lossPercent) => {
        const casualties = {};
        for (const unitId in army) {
            if (unitData[unitId]) {
                const count = Math.floor(army[unitId] * lossPercent);
                casualties[unitId] = count;
            }
        }
        return casualties;
    };

    if (win) {
        // Attacker suffers 10-30% losses on a win
        const attackerLossPercent = 0.1 + Math.random() * 0.2;
        attackerCasualties = calculateCasualties(attackerArmy, attackerLossPercent);
    } else {
        // Attacker suffers 40-70% losses on a loss
        const attackerLossPercent = 0.4 + Math.random() * 0.3;
        attackerCasualties = calculateCasualties(attackerArmy, attackerLossPercent);
    }

    return { win, finalAttackerPower, defenderPower, attackerCasualties };
};

module.exports = { resolveCombat, resolveNeutralCombat, calculateArmyStats };

