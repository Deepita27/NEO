'use server';
/**
 * @fileOverview A flow to answer questions about objects detected by the camera.
 *
 * - answerRewindQuestion - A function that answers a user's question based on a list of detected objects.
 * - AnswerRewindQuestionInput - The input type for the answerRewindQuestion function.
 * - AnswerRewindQuestionOutput - The return type for the answerRewindQuestion function.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const AnswerRewindQuestionInputSchema = z.object({
  query: z.string().describe('The user\'s question about the detected objects.'),
  detectedObjects: z.array(z.string()).describe('The list of objects detected by the camera.'),
});
export type AnswerRewindQuestionInput = z.infer<typeof AnswerRewindQuestionInputSchema>;

const AnswerRewindQuestionOutputSchema = z.object({
  answer: z.string().describe('A natural language answer to the user\'s question.'),
});
export type AnswerRewindQuestionOutput = z.infer<typeof AnswerRewindQuestionOutputSchema>;

export async function answerRewindQuestion(
  input: AnswerRewindQuestionInput
): Promise<AnswerRewindQuestionOutput> {
  return answerRewindQuestionFlow(input);
}

const prompt = ai.definePrompt({
  name: 'answerRewindQuestionPrompt',
  input: { schema: AnswerRewindQuestionInputSchema },
  output: { schema: AnswerRewindQuestionOutputSchema },
  prompt: `You are a helpful assistant. The user has asked a question about a scene.
You are given a list of objects that were detected in the scene.
Use the list of detected objects to answer the user's question.

Detected Objects:
{{#each detectedObjects}}
- {{{this}}}
{{/each}}

User's Question: {{{query}}}

Answer the question based only on the list of detected objects.
`,
});

const answerRewindQuestionFlow = ai.defineFlow(
  {
    name: 'answerRewindQuestionFlow',
    inputSchema: AnswerRewindQuestionInputSchema,
    outputSchema: AnswerRewindQuestionOutputSchema,
  },
  async (input) => {
    const { output } = await prompt(input);
    return output!;
  }
);