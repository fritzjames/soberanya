const express = require('express');
const cors = require('cors');
require('dotenv').config();
const connectDB = require('./src/utils/db');

connectDB();

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('Hello World!');
});

const statsRouter = require('./routes/stats');
app.use('/api/stats', statsRouter);


app.listen(port, () => {
    console.log(`Server listening at http://localhost:${port}`);
});
