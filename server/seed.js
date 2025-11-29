const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const Kingdom = require('./src/models/Kingdom');

dotenv.config();

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected for seeding...');
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
};

const seedKingdoms = async () => {
    try {
        // Clear existing kingdoms
        await Kingdom.deleteMany();
        console.log('Kingdoms cleared.');

        // Read kingdoms data
        const kingdomsData = JSON.parse(fs.readFileSync(path.join(__dirname, 'data', 'kingdoms.json'), 'utf-8'));

        // Insert new kingdoms
        await Kingdom.insertMany(kingdomsData);
        console.log('Kingdoms have been seeded!');

    } catch (error) {
        console.error('Error seeding kingdoms:', error);
    }
};

const runSeed = async () => {
    await connectDB();
    await seedKingdoms();
    mongoose.connection.close();
};

runSeed();
