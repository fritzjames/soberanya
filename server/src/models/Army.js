const mongoose = require('mongoose');

const ArmySchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true, 
        unique: true,
        index: true
    },
    kawal: { type: Number, default: 20 }, // Start with 20 basic warriors
    mambabatek: { type: Number, default: 0 },
    pintados: { type: Number, default: 0 },
    maniniktik: { type: Number, default: 1 }, // Scout
    karakoa: { type: Number, default: 1 }, // Start with 1 basic ship
    mananahan: { type: Number, default: 0 }, // Settlers
    mandirigmang_dagat: { type: Number, default: 0 },
    ginintuang_kawal: { type: Number, default: 0 },
    bagani: { type: Number, default: 0 },
    tausug_halasan: { type: Number, default: 0 },
    kampilan_lancer: { type: Number, default: 0 }
});

module.exports = mongoose.model('Army', ArmySchema);
