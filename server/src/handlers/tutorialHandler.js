const tutorialSteps = [
    {
        text: "👋 *Welcome to the Empire of the Ancient Philippines!* 👋\n\nThis tutorial will guide you through the essential steps to start your journey. First, let's learn how to view your kingdom's status. Please use the `/stats` command.",
        action: 'stats'
    },
    {
        text: "📊 *Excellent!* 📊\n\nThat's your kingdom's status. Now, let's train some soldiers. A good starting army is essential for your first expansion. Please use the `/train` command to recruit some 'Kawal'. Aim for at least 50 to feel confident.",
        action: 'train'
    },
    {
        text: "⚔️ *Well done!* ⚔️\n\nNow that you have a respectable army, it's time to find a target. Please use the `/scout` command.",
        action: 'scout'
    },
    {
        text: "👀 *Good!* 👀\n\nYou've scouted the nearby territories. Now, it's time to expand your empire! Please use the `/expand` command. If your army is not strong enough, you can always come back and `/train` more soldiers.",
        action: 'expand'
    },
    {
        text: "🔥 *Congratulations!* 🔥\n\nYou have learned the basics of expanding your empire. You are now ready to forge your own path. Good luck!",
        action: 'end'
    }
];

const startTutorial = (ctx) => {
    ctx.session.inTutorial = true;
    ctx.session.tutorialStep = 0;
    ctx.replyWithMarkdown(tutorialSteps[0].text);
};

const advanceTutorial = (ctx) => {
    ctx.session.tutorialStep++;
    const step = tutorialSteps[ctx.session.tutorialStep];
    if (step) {
        ctx.replyWithMarkdown(step.text);
        if (step.action === 'end') {
            delete ctx.session.inTutorial;
            delete ctx.session.tutorialStep;
        }
    } else {
        delete ctx.session.inTutorial;
        delete ctx.session.tutorialStep;
    }
};

const checkTutorial = (ctx, action) => {
    if (ctx.session.inTutorial) {
        const currentStep = tutorialSteps[ctx.session.tutorialStep];
        if (currentStep && currentStep.action === action) {
            advanceTutorial(ctx);
            return true;
        }
    }
    return false;
};

const skipTutorial = (ctx) => {
    if (ctx.session.inTutorial) {
        delete ctx.session.inTutorial;
        delete ctx.session.tutorialStep;
        ctx.reply('Tutorial skipped. You can always type /start to choose a kingdom and begin a new game.');
    } else {
        ctx.reply('You are not currently in a tutorial.');
    }
};

module.exports = {
    startTutorial,
    checkTutorial,
    skipTutorial,
};
