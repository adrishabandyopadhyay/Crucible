const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const connectDB = require('./config/db');

dotenv.config();
connectDB();

const app = express();

app.use(cors({ origin: 'http://localhost:3000', credentials: true }));
app.use(express.json({ limit: '10mb' })); // 10mb for base64 images

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/memory', require('./routes/memory'));
app.use('/api/sessions', require('./routes/sessions'));
app.use('/api/chat', require('./routes/chat'));

// Health check
app.get('/', (req, res) => res.json({ status: 'Crucible API running' }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`\n✅ Crucible backend running on port ${PORT}\n`));
