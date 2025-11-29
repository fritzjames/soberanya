const mongoose = require('mongoose');

const KingdomSchema = new mongoose.Schema({
    _id: { type: String, required: true },
    name: {
        type: String,
        required: true,
        unique: true,
    },
    description: {
        type: String,
        required: true,
    },
    bonuses: {
        type: Map,
        of: String,
        default: {}
    }
}, { _id: false });

module.exports = mongoose.model('Kingdom', KingdomSchema);
