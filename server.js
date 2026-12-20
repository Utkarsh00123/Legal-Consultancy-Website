import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createConsultationLead, ValidationError } from './lib/leads.js';

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.post('/api/contact', async (req, res) => {
  try {
    const result = await createConsultationLead(req.body, req.ip || '');
    return res.status(201).json({
      success: true,
      referenceId: result.referenceId,
    });
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(error.statusCode).json({ success: false, error: error.message });
    }
    console.error('Error storing consultation lead:', error);
    return res.status(500).json({
      success: false,
      error: 'Unable to save consultation request. Please try again shortly.',
    });
  }
});

const PORT = 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
