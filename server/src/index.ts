import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth';
import venueRoutes from './routes/venues';
import ratingRoutes from './routes/ratings';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/venues', venueRoutes);
app.use('/api/v1', ratingRoutes);

// Health check
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', app: 'olove-martinis' });
});

app.listen(PORT, () => {
  console.log(`🫒 Olove Martinis API running on port ${PORT}`);
});
