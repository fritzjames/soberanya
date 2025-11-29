const mongoose = require('mongoose');
const dotenv = require('dotenv');
const fs = require('fs');
const path = require('path');
const Territory = require('./src/models/Territory');
const territoryData = require('./data/territories.json');

dotenv.config();

const connectDB = async () => {
    try {
        await mongoose.connect(process.env.MONGO_URI);
        console.log('MongoDB connected for territory seeding...');
    } catch (err) {
        console.error(err.message);
        process.exit(1);
    }
};

const seedTerritories = async () => {
    try {
        console.log('Seeding territories...');
        for (const t of territoryData) {
            await Territory.findOneAndUpdate(
                { territoryId: t.id },
                { territoryId: t.id, name: t.name, owner: null }, // Ensure owner is null on seed
                { upsert: true, new: true }
            );
        }
        console.log('Territories have been seeded!');

    } catch (error) {
        console.error('Error seeding territories:', error);
    }
};

const runSeed = async () => {
    await connectDB();
    await seedTerritories();
    mongoose.connection.close();
};

runSeed();
