const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    telegramId: {
        type: Number,
        required: true,
        unique: true,
        index: true,
    },
    kingdom: {
        type: String,
        ref: 'Kingdom',
        default: null,
    },
    army: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Army',
        default: null,
    },
    research: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Research',
        default: null,
    },
    // Player Stats
    population: { type: Number, default: 1000 },
    armySize: { type: Number, default: 100 },
    navySize: { type: Number, default: 5 },
    firepower: { type: Number, default: 10 },
    gacha_attack_bonus_percent: { type: Number, default: 0 },
    gacha_defense_bonus_percent: { type: Number, default: 0 },
    economy: { type: Number, default: 100 },
    happiness: { type: Number, default: 75 },
    // Production
    foodProduction: { type: Number, default: 20 },
    goldProduction: { type: Number,default: 15 },
    timberProduction: { type: Number, default: 15 },
    ironProduction: { type: Number, default: 10 },
    foodProductionBonusPercent: { type: Number, default: 0 },
    goldProductionBonusPercent: { type: Number, default: 0 },
    timberProductionBonusPercent: { type: Number, default: 0 },
    ironProductionBonusPercent: { type: Number, default: 0 },
    // Resources
    gold: { type: Number, default: 1000 },
    food: { type: Number, default: 1000 },
    iron: { type: Number, default: 100 },
    timber: { type: Number, default: 100 },
    // Building Levels
    palayanLevel: { type: Number, default: 1 },
    mananabasLevel: { type: Number, default: 1 },
    minahanLevel: { type: Number, default: 1 },
    pandehanLevel: { type: Number, default: 1 },
    // Flags
    hasClaimedRelief: { type: Boolean, default: false },
    discoveredTerritories: [{ type: String }],
    taxAllocation: {
        kaban: { type: Number, default: 20 }, // Finance
        pagsasaka: { type: Number, default: 20 }, // Agriculture
        hukbo: { type: Number, default: 20 }, // Military
        gusali: { type: Number, default: 20 }, // Infrastructure
        karunungan: { type: Number, default: 20 }, // Science
    },
    lastActivity: { type: Date, default: Date.now },
    yearStartDate: { type: Date, default: Date.now },
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
