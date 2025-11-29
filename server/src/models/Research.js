const mongoose = require('mongoose');

const ResearchSchema = new mongoose.Schema({
    user: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: 'User', 
        required: true, 
        unique: true,
        index: true
    },
    completed: { 
        type: [String], 
        default: [] 
    }
});

module.exports = mongoose.model('Research', ResearchSchema);
