'use server';

/**
 * @fileOverview Extracts and preprocesses math text from OCR output, preserving symbols.
 *
 * - preprocessOcrText - A function that handles the text preprocessing.
 * - PreprocessOcrTextInput - The input type for the preprocessOcrText function.
 * - PreprocessOcrTextOutput - The return type for the preprocessOcrText function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PreprocessOcrTextInputSchema = z.object({
  ocrText: z.string().describe('The raw OCR output text.'),
});
export type PreprocessOcrTextInput = z.infer<typeof PreprocessOcrTextInputSchema>;

const PreprocessOcrTextOutputSchema = z.object({
  preprocessedText: z
    .string()
    .describe('The preprocessed math text with symbols preserved.'),
});
export type PreprocessOcrTextOutput = z.infer<typeof PreprocessOcrTextOutputSchema>;

export async function preprocessOcrText(input: PreprocessOcrTextInput): Promise<PreprocessOcrTextOutput> {
  return preprocessOcrTextFlow(input);
}

const preprocessOcrTextPrompt = ai.definePrompt({
  name: 'preprocessOcrTextPrompt',
  input: {schema: PreprocessOcrTextInputSchema},
  output: {schema: PreprocessOcrTextOutputSchema},
  prompt: `You are a math OCR preprocessor. You will receive the raw OCR output of a math question, and your job is to clean it up while preserving all mathematical symbols, fractions, powers, integrals, and matrices.

OCR Text: {{{ocrText}}} `,
});

const preprocessOcrTextFlow = ai.defineFlow(
  {
    name: 'preprocessOcrTextFlow',
    inputSchema: PreprocessOcrTextInputSchema,
    outputSchema: PreprocessOcrTextOutputSchema,
  },
  async input => {
    const {output} = await preprocessOcrTextPrompt(input);
    return output!;
  }
);
