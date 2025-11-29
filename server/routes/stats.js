const express = require('express');
const router = express.Router();
const User = require('../src/models/User');

router.get('/:telegramId', async (req, res) => {
    try {
        const telegramId = parseInt(req.params.telegramId, 10);

        if (isNaN(telegramId)) {
            return res.status(400).json({ message: 'Invalid Telegram ID' });
        }

        const user = await User.findOne({ telegramId }).populate('kingdom');

        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }

        res.json(user);
    } catch (error) {
        console.error('Error fetching user stats:', error);
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
