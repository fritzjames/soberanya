require('dotenv').config();
const { Telegraf, session } = require('telegraf');
const connectDB = require('./src/utils/db');
const User = require('./src/models/User'); // Import User model
const { startHandler, chooseKingdomHandler } = require('./src/handlers/startHandler');
const { menuHandler } = require('./src/handlers/menuHandler');
const { resetHandler, resetConfirmHandler } = require('./src/handlers/resetHandler');
const { showTrainMenu, selectUnitToTrain, handleTrainQuantity } = require('./src/handlers/trainHandler');
const { selectTechnologyToResearch } = require('./src/handlers/researchHandler');
const { showExpandMenu, selectTerritoryToAttack } = require('./src/handlers/expandHandler');
const { showInvadeMenu, selectTerritoryToInvade } = require('./src/handlers/invadeHandler');
const { selectBuildingToBuild } = require('./src/handlers/buildHandler');
const { startResourceGeneration } = require('./src/gameTick');
const { claimReliefHandler } = require('./src/handlers/reliefHandler');
const { handleScout, showScoutReportMenu, handleScoutReport } = require('./src/handlers/scoutHandler');
const { handleTax, handleSetTax } = require('./src/handlers/taxHandler');
const { onlineHandler } = require('./src/handlers/onlineHandler'); // Import onlineHandler
const { checkTutorial, skipTutorial } = require('./src/handlers/tutorialHandler'); // Import tutorial handler and skipTutorial
const statsHandler = require('./src/handlers/statsHandler');
const { showGachaMenu, handleGachaPull } = require('./src/handlers/gachaHandler');
const { showCurrentEvent } = require('./src/handlers/eventHandler');
const { showSettleMenu, handleSettle } = require('./src/handlers/settleHandler');
const { showTribeMenu, showTribeActions, handleSendEnvoy } = require('./src/handlers/tribeHandler');

// --- Database Connection ---
connectDB();


// --- Bot Initialization ---
const bot = new Telegraf(process.env.TELEGRAM_BOT_TOKEN);

// --- Middleware ---
bot.use(session({
    defaultSession: () => ({ inTutorial: false, tutorialStep: 0 })
}));

// Middleware to update user's last activity
bot.use(async (ctx, next) => {
    if (ctx.from) {
        await User.findOneAndUpdate(
            { telegramId: ctx.from.id },
            { $set: { lastActivity: new Date() } },
            { upsert: true, new: true }
        );
    }
    await next();
});

// --- Command Handlers ---
bot.start(startHandler);
bot.command('stats', statsHandler);
bot.command('reset', resetHandler);
bot.command('reset_confirm', resetConfirmHandler);
bot.command('claim_relief', claimReliefHandler);
bot.command('scout', handleScout);
bot.command('scout_report', showScoutReportMenu);
bot.command('tax', handleTax);
bot.command('settax', handleSetTax);
bot.command('online', onlineHandler); // Register the online command
bot.command('train', showTrainMenu);
bot.command('invade', showInvadeMenu);
bot.command('expand', showExpandMenu);
bot.command('gacha', showGachaMenu);
bot.command('event', showCurrentEvent);
bot.command('settle', showSettleMenu);
bot.command('tribe', showTribeMenu);
bot.command('skip_tutorial', skipTutorial);

// --- Action Handlers (for inline keyboards) ---
bot.action(/choose_kingdom_(.+)/, chooseKingdomHandler);
bot.action(/train_(.+)/, selectUnitToTrain);
bot.action(/research_(.+)/, selectTechnologyToResearch);
bot.action(/expand_(.+)/, selectTerritoryToAttack);
bot.action(/invade_(.+)/, selectTerritoryToInvade);
bot.action(/build_(.+)/, selectBuildingToBuild); // New action handler
bot.action(/gacha_pull/, handleGachaPull);
bot.action(/scout_report_(.+)/, handleScoutReport);
bot.action(/settle_(.+)/, handleSettle);
bot.action(/tribe_actions_(.+)/, showTribeActions);
bot.action(/send_envoy_(.+)/, handleSendEnvoy);
bot.action('show_tribes', showTribeMenu);

// --- Menu & Text Handlers ---
menuHandler(bot);
bot.on('text', handleTrainQuantity); // Handles the quantity reply


// --- Error Handling ---
bot.catch((err, ctx) => {
    console.error(`Ooops, encountered an error for ${ctx.updateType}`, err);
    ctx.reply('Something went wrong. Please try again later.');
});

// --- Bot Launch ---
bot.launch(() => {
    console.log('EMPIRE OF THE ANCIENT PHILIPPINES bot is running...');
    startResourceGeneration(bot); // Start the hourly resource generation
});

// Enable graceful stop
process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));
