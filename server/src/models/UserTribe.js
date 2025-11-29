const mongoose = require('mongoose');

const UserTribeSchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true,
        index: true
    },
    tribe: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Tribe',
        required: true,
        index: true
    },
    relation_points: {
        type: Number,
        default: 0,
    },
    discovered: {
        type: Boolean,
        default: false,
    }
});

module.exports = mongoose.model('UserTribe', UserTribeSchema);
