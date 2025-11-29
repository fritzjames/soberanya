const mongoose = require('mongoose');

const TerritorySchema = new mongoose.Schema({
    territoryId: { 
        type: String, 
        required: true, 
        unique: true, 
        index: true 
    },
    name: { 
        type: String, 
        required: true 
    },
    owner: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        default: null // null owner means AI-controlled
    },
    type: {
        type: String,
        default: 'plains'
    },
    resources: {
        type: Map,
        of: Number,
        default: {}
    },
    discoveredBy: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User'
    }],
    tribe: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tribe',
        default: null
    }
});

module.exports = mongoose.model('Territory', TerritorySchema);
