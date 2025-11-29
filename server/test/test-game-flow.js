require('dotenv').config({ path: './.env' });
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Army = require('../src/models/Army');
const Research = require('../src/models/Research');
const Territory = require('../src/models/Territory');
const Kingdom = require('../src/models/Kingdom');
const Tribe = require('../src/models/Tribe');
const UserTribe = require('../src/models/UserTribe');

// Import handlers
const { startHandler, chooseKingdomHandler } = require('../src/handlers/startHandler');
const statsHandler = require('../src/handlers/statsHandler');
const { handleTrainQuantity } = require('../src/handlers/trainHandler');
const { handleScout, showSettleMenu } = require('../src/handlers/scoutHandler');
const { handleSettle } = require('../src/handlers/settleHandler');
const { handleGachaPull } = require('../src/handlers/gachaHandler');
const { selectTerritoryToAttack } = require('../src/handlers/expandHandler');
const { selectTechnologyToResearch } = require('../src/handlers/researchHandler');
const { selectBuildingToBuild } = require('../src/handlers/buildHandler');
const { handleSetTax } = require('../src/handlers/taxHandler');
const { handleSendEnvoy } = require('../src/handlers/tribeHandler');
const { showLeaderboard } = require('../src/handlers/leaderboardHandler');
const { onlineHandler } = require('../src/handlers/onlineHandler');
const { claimReliefHandler } = require('../src/handlers/reliefHandler');
const { resetConfirmHandler, resetHandler } = require('../src/handlers/resetHandler');
const { showCurrentEvent } = require('../src/handlers/eventHandler');
const { showMap } = require('../src/handlers/mapHandler');
const { checkTutorial } = require('../src/handlers/tutorialHandler');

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

const mockBot = {
    sendMessage: (chatId, message) => console.log(`[BOT_SEND_MESSAGE] ${message}`),
};

const TEST_USER_ID = 123456789; // A dummy Telegram ID

const runTest = async () => {
    // Connect to the database
    await mongoose.connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true });
    console.log('Test script connected to MongoDB.');

    // --- Clean up previous test data ---
    await User.deleteMany({});
    await Army.deleteMany({});
    await Research.deleteMany({});
    await Territory.deleteMany({}); // Clear all territories
    await UserTribe.deleteMany({});
    await Kingdom.deleteMany({});
    
    console.log('Cleaned up previous test data.');
     // --- Seed Kingdoms ---
     const kingdomData = require('../data/kingdoms.json');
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
    
    // 2.5 Check tutorial status
    console.log('\n--- 2.5. Checking tutorial status ---');
    const tutorialCheckCtx = createMockCtx(TEST_USER_ID);
    tutorialCheckCtx.session.inTutorial = true;
    tutorialCheckCtx.session.tutorialStep = 0;
    checkTutorial(tutorialCheckCtx, 'stats');
    console.log(`inTutorial: ${tutorialCheckCtx.session.inTutorial}, tutorialStep: ${tutorialCheckCtx.session.tutorialStep}`);


    // 2a. Add resources and set tax for testing
    console.log('\n--- 2a. Adding resources and setting tax for testing ---');
    const testUserForResources = await User.findOne({ telegramId: TEST_USER_ID });
    testUserForResources.gold = 10000;
    testUserForResources.food = 10000;
    testUserForResources.timber = 10000;
    testUserForResources.iron = 10000;
    testUserForResources.taxAllocation = {
        kaban: 20,
        pagsasaka: 20,
        hukbo: 20,
        gusali: 20,
        karunungan: 20,
    };
    await testUserForResources.save();
    console.log('Added 10000 gold, 10000 food, 10000 timber, 10000 iron and set default tax allocation.');

    // 3. Check initial stats
    console.log('\n--- 3. Checking initial stats ---');
    const statsCtx1 = createMockCtx(TEST_USER_ID);
    await statsHandler(statsCtx1);

    // 4. Train units
    console.log('\n--- 4. Training 200 Kawal ---');
    const trainCtxKawal = createMockCtx(TEST_USER_ID);
    trainCtxKawal.session.action = 'training';
    trainCtxKawal.session.unitId = 'kawal';
    trainCtxKawal.message = { text: '200' };
    await handleTrainQuantity(trainCtxKawal);
    
    console.log('\n--- 4b. Training 1 Mananahan ---');
    const trainCtxMananahan = createMockCtx(TEST_USER_ID);
    trainCtxMananahan.session.action = 'training';
    trainCtxMananahan.session.unitId = 'mananahan';
    trainCtxMananahan.message = { text: '1' };
    await handleTrainQuantity(trainCtxMananahan);

    // 5. Setup discovered territory for settling (speed up test)
    console.log('\n--- 5. Setting up Tarlac Plains for settling ---');
    let userForSettling = await User.findOne({ telegramId: TEST_USER_ID });
    userForSettling.discoveredTerritories = []; // Reset discovered territories
    if (!userForSettling.discoveredTerritories.includes('tarlac_plains')) {
        userForSettling.discoveredTerritories.push('tarlac_plains');
        await userForSettling.save();
    }
    const tarlacPlainsData = require('../data/territories.json').find(t => t.id === 'tarlac_plains');
    let existingTarlac = await Territory.findOne({ territoryId: 'tarlac_plains' });
    if (!existingTarlac) {
        await Territory.create({
            territoryId: tarlacPlainsData.id,
            name: tarlacPlainsData.name,
            type: tarlacPlainsData.type,
            resources: tarlacPlainsData.resources,
            owner: null, // Explicitly set owner to null for testing
        });
        console.log('Tarlac Plains Territory document created in DB.');
    } else {
        console.log('Tarlac Plains Territory document already exists in DB.');
    }
    console.log('Tarlac Plains is ready for settling.');

    // 6. Settle
    console.log('\n--- 6. Settling Tarlac Plains ---');
    const settleCtx = createMockCtx(TEST_USER_ID, [null, 'tarlac_plains']);
    await handleSettle(settleCtx);

    // 7. Check stats after settling
    console.log('\n--- 7. Checking stats after settling ---');
    const statsCtx2 = createMockCtx(TEST_USER_ID);
    await statsHandler(statsCtx2);

    // 8. Gacha
    console.log('\n--- 8. Testing Gacha Pull ---');
    const gachaCtx = createMockCtx(TEST_USER_ID);
    await handleGachaPull(gachaCtx);

    // 9. Check stats after gacha
    console.log('\n--- 9. Checking stats after gacha ---');
    const statsCtx3 = createMockCtx(TEST_USER_ID);
    await statsHandler(statsCtx3);

    // 10. Expand to a new territory
    console.log('\n--- 10. Expanding to Spratly Islands ---');
    const spratlyIslandsData = require('../data/territories.json').find(t => t.id === 'spratly_islands');
    let existingSpratly = await Territory.findOne({ territoryId: 'spratly_islands' });
    if (!existingSpratly) {
        await Territory.create({
            territoryId: spratlyIslandsData.id,
            name: spratlyIslandsData.name,
            type: spratlyIslandsData.type,
            resources: spratlyIslandsData.resources,
            owner: null, // Explicitly set owner to null for testing
        });
        console.log('Spratly Islands Territory document created in DB.');
    } else {
        console.log('Spratly Islands Territory document already exists in DB.');
    }
    const expandCtx = createMockCtx(TEST_USER_ID, [null, 'spratly_islands']);
    await selectTerritoryToAttack(expandCtx);

    // 11. Check stats after expanding
    console.log('\n--- 11. Checking stats after expanding ---');
    const statsCtx4 = createMockCtx(TEST_USER_ID);
    await statsHandler(statsCtx4);

    // 12. Research a technology
    console.log('\n--- 12. Researching a new technology ---');
    const userForResearch = await User.findOne({ telegramId: TEST_USER_ID }).populate('research');
    const completedTechs = userForResearch.research.completed;
    const allTechs = Object.keys(require('../data/technologies.json'));
    const techToResearch = allTechs.find(tech => !completedTechs.includes(tech));
    
    if (techToResearch) {
        console.log(`Attempting to research: ${techToResearch}`);
        const researchCtx = createMockCtx(TEST_USER_ID, [null, techToResearch]);
        await selectTechnologyToResearch(researchCtx);
    } else {
        console.log('No new technologies available to research.');
    }

    // 13. Check stats after researching
    console.log('\n--- 13. Checking stats after researching ---');
    const statsCtx5 = createMockCtx(TEST_USER_ID);
    await statsHandler(statsCtx5);
    
    // 14. Build a building
    console.log('\n--- 14. Building a Palayan ---');
    const buildCtx = createMockCtx(TEST_USER_ID, [null, 'palayan']);
    await selectBuildingToBuild(buildCtx);

    // 15. Check stats after building
    console.log('\n--- 15. Checking stats after building ---');
    const statsCtx6 = createMockCtx(TEST_USER_ID);
    await statsHandler(statsCtx6);

    // 16. Train scouts
    console.log('\n--- 16. Training 10 Maniniktik ---');
    const trainScoutCtx = createMockCtx(TEST_USER_ID);
    trainScoutCtx.session.action = 'training';
    trainScoutCtx.session.unitId = 'maniniktik';
    trainScoutCtx.message = { text: '10' };
    await handleTrainQuantity(trainScoutCtx);

    // 17. Scout all territories
    console.log('\n--- 17. Scouting all territories ---');
    const allTerritoryIds = require('../data/territories.json').map(t => t.id);
    let userForScouting = await User.findOne({ telegramId: TEST_USER_ID });
    while(userForScouting.discoveredTerritories.length < allTerritoryIds.length) {
        const scoutCtx = createMockCtx(TEST_USER_ID);
        await handleScout(scoutCtx);
        userForScouting = await User.findOne({ telegramId: TEST_USER_ID });
    }

    // 18. Check settle menu
    console.log('\n--- 18. Checking settle menu ---');
    const settleMenuCtx = createMockCtx(TEST_USER_ID);
    await showSettleMenu(settleMenuCtx);

    console.log('\n--- Test finished ---');
    await mongoose.connection.close();
};

runTest().catch(console.error);