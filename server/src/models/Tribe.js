const mongoose = require('mongoose');

const TribeSchema = new mongoose.Schema({
    tribeId: { 
        type: String, 
        required: true, 
        unique: true, 
        index: true 
    },
    name: { 
        type: String, 
        required: true 
    },
    personality: {
        type: String,
        required: true
    },
    power: {
        type: Number,
        required: true
    },
    // This could be expanded to store relationships with multiple players
    relationToPlayer: {
        type: String,
        enum: ['friendly', 'neutral', 'hostile'],
        default: 'neutral'
    }
});

module.exports = mongoose.model('Tribe', TribeSchema);
