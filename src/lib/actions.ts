'use server';

import { doc, setDoc } from 'firebase/firestore';
import { generateStepByStepSolution } from '@/ai/flows/generate-step-by-step-solution';
import { preprocessOcrText } from '@/ai/flows/preprocess-ocr-text';
import { db } from '@/lib/firebase';

export async function solveProblemAction(problem: string): Promise<{ error: string | null }> {
  if (!problem) {
    return { error: 'Please provide a math problem.' };
  }

  try {
    const customQueriesDoc = doc(db, 'assistant', 'customQueries');
    // The Pi will listen to this document, solve the problem, and write the answer back.
    await setDoc(customQueriesDoc, { question: problem, answer: '', steps: [] });
    return { error: null };
  } catch (e) {
    console.error(e);
    return {
      error: 'An unexpected error occurred while sending the problem.',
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
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return {
      data: null,
      error: `Failed to get problem from image: ${errorMessage}`,
    };
  }
}

export async function handleRewindAction(query: string): Promise<{ error: string | null }> {
  const ip = process.env.NEXT_PUBLIC_RASPBERRY_PI_IP;
  if (!ip) {
    return {
      error:
        'Raspberry Pi IP address is not configured. Please set NEXT_PUBLIC_RASPBERRY_PI_IP in your .env file.',
    };
  }

  try {
    const response = await fetch(`http://${ip}:8000/rewind`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });

    if (!response.ok) {
      throw new Error('Failed to send rewind query to Raspberry Pi.');
    }

    // The Pi will process this and upload the results to Firestore `assistant/rewindResults`
    // The frontend will pick up the changes via its onSnapshot listener.
    return { error: null };
  } catch (e) {
    console.error(e);
    const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
    return {
      error: `Failed to handle rewind action: ${errorMessage}`,
    };
  }
}
