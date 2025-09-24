
'use server';

import { generateStepByStepSolution } from '@/ai/flows/generate-step-by-step-solution';
import { preprocessOcrText } from '@/ai/flows/preprocess-ocr-text';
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

export async function getProblemFromImageAction(): Promise<{
  data: string | null;
  error: string | null;
}> {
  const ip = process.env.NEXT_PUBLIC_RASPBERRY_PI_IP;
  if (!ip) {
    return {
      data: null,
      error:
        'Raspberry Pi IP address is not configured. Please set NEXT_PUBLIC_RASPBERRY_PI_IP in your .env file.',
    };
  }

  try {
    const response = await fetch(`http://${ip}:8000/camera/capture`);
    if (!response.ok) {
      throw new Error('Failed to capture image from Raspberry Pi.');
    }
    const ocrText = await response.text();

    const { preprocessedText } = await preprocessOcrText({ ocrText });

    return { data: preprocessedText, error: null };
  } catch (e) {
    console.error(e);
    const errorMessage =
      e instanceof Error ? e.message : 'An unknown error occurred.';
    return {
      data: null,
      error: `Failed to get problem from image: ${errorMessage}`,
    };
  }
}
