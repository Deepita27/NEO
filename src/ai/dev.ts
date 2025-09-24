import { config } from 'dotenv';
config();

import '@/ai/flows/generate-step-by-step-solution.ts';
import '@/ai/flows/preprocess-ocr-text.ts';
import '@/ai/flows/answer-rewind-question.ts';