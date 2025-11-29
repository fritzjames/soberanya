require('dotenv').config({ path: './.env' });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Army = require('../src/models/Army');
const Research = require('../src/models/Research');
const Kingdom = require('../src/models/Kingdom');

// Import handlers
const { startHandler, chooseKingdomHandler } = require('../src/handlers/startHandler');
const { handleTrainQuantity } = require('../src/handlers/trainHandler');

// Mock context object
const createMockCtx = (fromId, match = []) => ({
    from: { id: fromId },
    chat: { id: 123 },
    match,
    reply: (message, keyboard) => console.log(`[REPLY] ${message}`),
    replyWithMarkdown: (message) => console.log(`[REPLY_MD] ${message}`),
    answerCbQuery: (message) => { if(message) console.log(`[CB_QUERY] ${message}`) },
    editMessageText: (message, options) => console.log(`[EDIT] ${message}`),
    deleteMessage: () => console.log('[DELETE_MESSAGE]') ,
    session: {},
});

const TEST_USER_ID = 987654321; // A new dummy Telegram ID

const runTest = async () => {
    // Connect to the database
    await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Test script connected to MongoDB.');

    // --- Clean up previous test data ---
    await User.deleteMany({ telegramId: TEST_USER_ID });
    const testUser = await User.findOne({telegramId: TEST_USER_ID});
    if(testUser) {
        await Army.deleteMany({ user: testUser._id });
        await Research.deleteMany({ user: testUser._id });
    }
    
    console.log('Cleaned up previous test user data.');
     // --- Seed Kingdoms ---
     const kingdomData = require('../data/kingdoms.json');
     await Kingdom.deleteMany({});
     await Kingdom.insertMany(kingdomData);
     console.log('Seeded kingdoms.');

    // 1. Start the game
    console.log('\n--- 1. Testing /start ---');
    const startCtx = createMockCtx(TEST_USER_ID);
    await startHandler(startCtx);

    // 2. Choose a kingdom (e.g., Tondo)
    console.log('\n--- 2. Choosing Kingdom: Tondo ---');
    const tondo = await Kingdom.findOne({ name: 'Tondo' });
    const chooseKingdomCtx = createMockCtx(TEST_USER_ID, [null, tondo._id]);
    await chooseKingdomHandler(chooseKingdomCtx);

    // 3. Train a scout
    console.log('\n--- 3. Training a Maniniktik ---');
    const trainScoutCtx = createMockCtx(TEST_USER_ID);
    trainScoutCtx.session.action = 'training';
    trainScoutCtx.session.unitId = 'maniniktik';
    trainScoutCtx.message = { text: '1' };
    await handleTrainQuantity(trainScoutCtx);


    console.log('\n--- Test finished ---');
    await mongoose.connection.close();
};

runTest().catch(console.error);
