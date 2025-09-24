
'use server';

import { generateStepByStepSolution } from '@/ai/flows/generate-step-by-step-solution';
import type { Solution } from '@/lib/types';

export async function solveProblemAction(
  problem: string
): Promise<{ data: Solution | null; error: string | null }> {
  if (!problem) {
    return { data: null, error: 'Please provide a math problem.' };
  }

  try {
    const result = await generateStepByStepSolution({ problem });

    if (!result.steps || result.steps.length === 0) {
      return {
        data: null,
        error: 'Could not generate a solution. The model returned no steps.',
      };
    }

    const lastStep = result.steps[result.steps.length - 1];
    const answerMatch = lastStep.match(/(?:result|answer|is):?\s*(.*)/i);
    const answer = answerMatch ? answerMatch[1].trim() : lastStep;

    return {
      data: {
        steps: result.steps,
        answer: answer,
      },
      error: null,
    };
  } catch (e) {
    console.error(e);
    return {
      data: null,
      error: 'An unexpected error occurred while solving the problem.',
    };
  }
}
