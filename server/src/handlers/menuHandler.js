const { Markup } = require('telegraf');
const statsHandler = require('./statsHandler');
const { showTrainMenu } = require('./trainHandler');
const { showResearchMenu } = require('./researchHandler');
const { showExpandMenu } = require('./expandHandler');
const { showInvadeMenu } = require('./invadeHandler');
const { showLeaderboard } = require('./leaderboardHandler');
const { showBuildMenu } = require('./buildHandler');
const { showMap } = require('./mapHandler');
const { showScoutReportMenu } = require('./scoutHandler'); // Import showScoutReportMenu
const { showGachaMenu } = require('./gachaHandler'); // Import showGachaMenu
const { showSettleMenu } = require('./settleHandler'); // Import showSettleMenu
const { showTribeMenu } = require('./tribeHandler'); // Import showTribeMenu

const MAIN_MENU_KEYBOARD = Markup.keyboard([
    ['Empire 👑', 'Economy 💰', 'Tribes 🤝'],
    ['Military ⚔️', 'Map 🗺️', 'Leaderboard 🏆'],
]).resize();

const ECONOMY_MENU_KEYBOARD = Markup.keyboard([
    ['Build 🏗️', 'Research 🔬'],
    ['⬅️ Back to Main Menu']
]).resize();

const MILITARY_MENU_KEYBOARD = Markup.keyboard([
    ['Train ⚔️', 'Expand 🗺️', 'Scout 🔭'], // Added Scout button
    ['Settle 🏕️', 'Invade 💥', 'Recruitment 🤝'], // Added Settle and Recruitment buttons
    ['⬅️ Back to Main Menu']
]).resize();

const RECRUITMENT_MENU_KEYBOARD = Markup.keyboard([
    ['Gacha 🎉'], // Gacha button
    ['⬅️ Back to Military'] // Back to Military button
]).resize();

const showMainMenu = (ctx) => {
    return ctx.reply(
        'What are your orders, my liege?',
        MAIN_MENU_KEYBOARD
    );
};

const showMilitaryMenu = (ctx) => {
    return ctx.reply(
        'Command your forces:',
        MILITARY_MENU_KEYBOARD
    );
};

const showRecruitmentMenu = (ctx) => {
    return ctx.reply(
        'Expand your ranks through recruitment:',
        RECRUITMENT_MENU_KEYBOARD
    );
};


const menuHandler = (bot) => {
    // Command to bring up the menu
    bot.command('menu', showMainMenu);

    // Main Menu Button Listeners
    bot.hears(/Empire/, statsHandler);
    
    bot.hears(/Economy/, (ctx) => ctx.reply('Manage your empire\'s economy:', ECONOMY_MENU_KEYBOARD));
    bot.hears(/Tribes/, showTribeMenu);
    bot.hears(/Military/, showMilitaryMenu); // Use the new showMilitaryMenu function
    
    bot.hears(/Map/, showMap);
    bot.hears(/Leaderboard/, showLeaderboard);

    // Economy Sub-Menu Listeners
    bot.hears(/Build/, showBuildMenu);
    bot.hears(/Research/, showResearchMenu);

    // Military Sub-Menu Listeners
    bot.hears(/Train/, showTrainMenu);
    bot.hears(/Expand/, showExpandMenu);
    bot.hears(/Invade/, showInvadeMenu);
    bot.hears(/Scout/, showScoutReportMenu); // New: Scout button calls showScoutReportMenu
    bot.hears(/Settle/, showSettleMenu); // New: Settle button calls showSettleMenu
    bot.hears(/Recruitment/, showRecruitmentMenu); // New: Recruitment button calls showRecruitmentMenu
    
    // Recruitment Sub-Menu Listeners
    bot.hears(/Gacha/, showGachaMenu); // New: Gacha button calls showGachaMenu
    
    // Back to Main Menu
    bot.hears(/⬅️ Back to Main Menu/, showMainMenu);
    bot.hears(/⬅️ Back to Military/, showMilitaryMenu); // New: Back to Military button
};

module.exports = { showMainMenu, menuHandler };