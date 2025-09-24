'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { onSnapshot, doc } from 'firebase/firestore';
import { Camera, CameraOff, History, Lightbulb, Loader2, ScanLine, Send } from 'lucide-react';
import { useEffect, useState, useTransition } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import {
  getProblemFromImageAction,
  handleRewindAction,
  solveProblemAction,
} from '@/lib/actions';
import { db } from '@/lib/firebase';
import type { RewindResult, Solution } from '@/lib/types';
import { Label } from '@/components/ui/label';

const manualFormSchema = z.object({
  problem: z.string().min(1, { message: 'Please enter a math problem.' }),
});

const rewindFormSchema = z.object({
  query: z.string().min(1, { message: 'Please enter a rewind query.' }),
});

export default function MathSolver() {
  const { toast } = useToast();
  const [solution, setSolution] = useState<Solution | null>(null);
  const [rewindResult, setRewindResult] = useState<RewindResult | null>(null);
  const [currentProblem, setCurrentProblem] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [isRewindLoading, setIsRewindLoading] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'on' | 'off'>('off');
  const [isCameraActionPending, startCameraAction] = useTransition();
  const [detectedObjects, setDetectedObjects] = useState<string[]>([]);
  const [rewindAnswer, setRewindAnswer] = useState<string | null>(null);

  const manualForm = useForm<z.infer<typeof manualFormSchema>>({
    resolver: zodResolver(manualFormSchema),
    defaultValues: {
      problem: '',
    },
  });

  const rewindForm = useForm<z.infer<typeof rewindFormSchema>>({
    resolver: zodResolver(rewindFormSchema),
    defaultValues: {
      query: '',
    },
  });

  useEffect(() => {
    const customQueriesDoc = doc(db, 'assistant', 'customQueries');
    const rewindResultsDoc = doc(db, 'assistant', 'rewindResults');

    const unsubCustomQueries = onSnapshot(customQueriesDoc, (doc) => {
      const data = doc.data();
      if (data && data.answer) {
        setSolution({
          steps: data.steps || [],
          answer: data.answer,
        });
        if (data.question) {
          setCurrentProblem(data.question);
        }
        setIsLoading(false);
      }
    });

    const unsubRewindResults = onSnapshot(rewindResultsDoc, (doc) => {
      const data = doc.data() as RewindResult;
      if (data) {
        setRewindResult(data);
        if (data.objects) {
          setDetectedObjects(data.objects);
        }
        setIsRewindLoading(false);
      }
    });

    return () => {
      unsubCustomQueries();
      unsubRewindResults();
    };
  }, []);

  const handleCameraControl = async (action: 'on' | 'off') => {
    startCameraAction(async () => {
      const ip = process.env.NEXT_PUBLIC_RASPBERRY_PI_IP;
      if (!ip) {
        toast({
          variant: 'destructive',
          title: 'Configuration Error',
          description:
            'Raspberry Pi IP address is not configured. Please set NEXT_PUBLIC_RASPBERRY_PI_IP in your .env file.',
        });
        return;
      }
      const url = `http://${ip}:8000/camera/${action}`;

      try {
        const response = await fetch(url, { method: 'POST' });
        if (!response.ok) {
          throw new Error(`Failed to turn camera ${action}`);
        }
        setCameraStatus(action);
        toast({
          title: 'Success',
          description: `Camera turned ${action}.`,
        });
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: error instanceof Error ? error.message : 'An unknown error occurred.',
        });
      }
    });
  };

  const handleSolve = async (problem: string) => {
    if (!problem) return;
    setIsLoading(true);
    setSolution(null);
    setRewindResult(null);
    setRewindAnswer(null);
    setDetectedObjects([]);
    setCurrentProblem(problem);

    const { error } = await solveProblemAction(problem);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error,
      });
      setIsLoading(false);
    }
  };

  async function onManualSubmit(values: z.infer<typeof manualFormSchema>) {
    await handleSolve(values.problem);
    manualForm.reset();
  }

  async function onDetectedSubmit() {
    setIsLoading(true);
    setSolution(null);
    setRewindResult(null);
    setRewindAnswer(null);
    setDetectedObjects([]);
    setCurrentProblem('Detecting problem from camera...');

    const { data: problem, error: problemError } = await getProblemFromImageAction();
    if (problemError || !problem) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: problemError || 'Could not detect problem from image.',
      });
      setCurrentProblem('');
      setIsLoading(false);
      return;
    }
    await handleSolve(problem);
  }

  async function onRewindSubmit(values: z.infer<typeof rewindFormSchema>) {
    setIsRewindLoading(true);
    setSolution(null);
    setRewindResult(null);
    setRewindAnswer(null);

    const { data, error } = await handleRewindAction(values.query, detectedObjects);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error,
      });
      setIsRewindLoading(false);
    }

    if (data?.answer) {
      setRewindAnswer(data.answer);
      // We got a direct answer, so stop loading. The listener will handle the rest.
      setIsRewindLoading(false);
    }

    rewindForm.reset();
  }

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="lg:col-span-1 space-y-8">
        <Card>
          <CardHeader>
            <CardTitle>Controls</CardTitle>
            <CardDescription>Manage camera or input a problem manually.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <Label>Camera Status</Label>
              <div className="flex items-center gap-2">
                <span
                  className={`h-3 w-3 rounded-full ${
                    cameraStatus === 'on' ? 'bg-green-500' : 'bg-red-500'
                  }`}
                />
                <span className="text-sm text-muted-foreground">
                  {cameraStatus === 'on' ? 'Active' : 'Idle'}
                </span>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="w-full"
                onClick={() => handleCameraControl('on')}
                disabled={isCameraActionPending}
              >
                {isCameraActionPending && cameraStatus === 'off' ? (
                  <Loader2 className="mr-2 animate-spin" />
                ) : (
                  <Camera className="mr-2" />
                )}
                Turn On
              </Button>
              <Button
                variant="outline"
                className="w-full"
                onClick={() => handleCameraControl('off')}
                disabled={isCameraActionPending}
              >
                {isCameraActionPending && cameraStatus === 'on' ? (
                  <Loader2 className="mr-2 animate-spin" />
                ) : (
                  <CameraOff className="mr-2" />
                )}
                Turn Off
              </Button>
            </div>
            <Button
              onClick={onDetectedSubmit}
              disabled={cameraStatus === 'off' || isLoading}
              className="w-full"
            >
              <ScanLine className="mr-2" />
              Solve Detected Question
            </Button>
            <div className="relative">
              <Separator />
              <span className="absolute left-1/2 -translate-x-1/2 -top-3 bg-card px-2 text-sm text-muted-foreground">
                OR
              </span>
            </div>
            <Form {...manualForm}>
              <form onSubmit={manualForm.handleSubmit(onManualSubmit)} className="space-y-4">
                <FormField
                  control={manualForm.control}
                  name="problem"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Manual Input</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Type your math problem here, e.g., 2x + 5 = 13"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={isLoading} className="w-full">
                  {isLoading ? <Loader2 className="mr-2 animate-spin" /> : <Send className="mr-2" />}
                  Solve Manually
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Rewind</CardTitle>
            <CardDescription>Ask about what the camera has seen.</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...rewindForm}>
              <form onSubmit={rewindForm.handleSubmit(onRewindSubmit)} className="space-y-4">
                <FormField
                  control={rewindForm.control}
                  name="query"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Rewind Query</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="e.g., What did you see in the past 10 seconds?"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" disabled={isRewindLoading} className="w-full">
                  {isRewindLoading ? (
                    <Loader2 className="mr-2 animate-spin" />
                  ) : (
                    <History className="mr-2" />
                  )}
                  Ask
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Card className="min-h-full">
          <CardHeader>
            <CardTitle>Results</CardTitle>
            <CardDescription>The AI-generated results will appear below.</CardDescription>
          </CardHeader>
          <CardContent>
            {(isLoading || isRewindLoading) && (
              <div className="space-y-6">
                <Skeleton className="h-8 w-3/4" />
                <div className="space-y-2">
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-full" />
                  <Skeleton className="h-8 w-5/6" />
                </div>
              </div>
            )}

            {!isLoading && !isRewindLoading && !solution && !rewindResult && !rewindAnswer && (
              <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg h-full">
                <Lightbulb className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">Ready to Solve</h3>
                <p className="text-muted-foreground">Use the controls to get started.</p>
              </div>
            )}

            {!isLoading && solution && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Question</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-mono bg-muted p-4 rounded-md">{currentProblem}</p>
                  </CardContent>
                </Card>

                {solution.steps && solution.steps.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Step-by-step Solution</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Accordion type="single" collapsible defaultValue="item-0">
                        {solution.steps.map((step, index) => (
                          <AccordionItem value={`item-${index}`} key={index}>
                            <AccordionTrigger>Step {index + 1}</AccordionTrigger>
                            <AccordionContent className="text-base">{step}</AccordionContent>
                          </AccordionItem>
                        ))}
                      </Accordion>
                    </CardContent>
                  </Card>
                )}

                <Card className="bg-accent/10 border-accent">
                  <CardHeader>
                    <CardTitle className="text-accent-foreground">Final Answer</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold font-mono text-accent-foreground p-4 bg-accent/20 rounded-md">
                      {solution.answer}
                    </p>
                  </CardContent>
                </Card>
              </div>
            )}

            {!isRewindLoading && rewindAnswer && (
              <Card>
                <CardHeader>
                  <CardTitle>Rewind Answer</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg">{rewindAnswer}</p>
                </CardContent>
              </Card>
            )}

            {!isRewindLoading && rewindResult && (
              <div className="space-y-6">
                {rewindResult.objects && rewindResult.objects.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Detected Objects</CardTitle>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-2">
                      {rewindResult.objects.map((obj, index) => (
                        <span
                          key={index}
                          className="bg-secondary text-secondary-foreground px-3 py-1 rounded-full text-sm"
                        >
                          {obj}
                        </span>
                      ))}
                    </CardContent>
                  </Card>
                )}
                {rewindResult.math && rewindResult.math.length > 0 && (
                  <Card>
                    <CardHeader>
                      <CardTitle>Detected Math Problems</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {rewindResult.math.map((m, index) => (
                        <div key={index} className="border p-4 rounded-md">
                          <p className="font-mono">
                            <strong>Q:</strong> {m.question}
                          </p>
                          <p className="font-mono text-green-600">
                            <strong>A:</strong> {m.answer}
                          </p>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
