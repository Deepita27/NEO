'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Camera, CameraOff, Lightbulb, Loader2, ScanLine, Send } from 'lucide-react';
import { useState, useTransition } from 'react';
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
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { getProblemFromImageAction, solveProblemAction } from '@/lib/actions';
import type { Solution } from '@/lib/types';

const formSchema = z.object({
  problem: z.string().min(1, { message: 'Please enter a math problem.' }),
});

export default function MathSolver() {
  const { toast } = useToast();
  const [solution, setSolution] = useState<Solution | null>(null);
  const [currentProblem, setCurrentProblem] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [cameraStatus, setCameraStatus] = useState<'on' | 'off'>('off');
  const [isCameraActionPending, startCameraAction] = useTransition();

  const form = useForm<z.infer<typeof formSchema>>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      problem: '',
    },
  });

  const getPiUrl = (path: string) => {
    const ip = process.env.NEXT_PUBLIC_RASPBERRY_PI_IP;
    if (!ip) {
      toast({
        variant: 'destructive',
        title: 'Configuration Error',
        description:
          'Raspberry Pi IP address is not configured. Please set NEXT_PUBLIC_RASPBERRY_PI_IP in your .env file.',
      });
      return null;
    }
    return `http://${ip}:8000/${path}`;
  };

  const handleCameraControl = async (action: 'on' | 'off') => {
    startCameraAction(async () => {
      const url = getPiUrl(`camera/${action}`);
      if (!url) return;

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
          description:
            error instanceof Error ? error.message : 'An unknown error occurred.',
        });
      }
    });
  };

  const handleSolve = async (problem: string) => {
    if (!problem) return;
    setIsLoading(true);
    setSolution(null);
    setCurrentProblem(problem);

    const { data, error } = await solveProblemAction(problem);

    if (error) {
      toast({
        variant: 'destructive',
        title: 'Error',
        description: error,
      });
    } else if (data) {
      setSolution(data);
    }
    setIsLoading(false);
  };

  async function onManualSubmit(values: z.infer<typeof formSchema>) {
    await handleSolve(values.problem);
    form.reset();
  }

  async function onDetectedSubmit() {
    setIsLoading(true);
    setSolution(null);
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

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
      <div className="lg:col-span-1">
        <Card>
          <CardHeader>
            <CardTitle>Controls</CardTitle>
            <CardDescription>
              Manage camera or input a problem manually.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <Label className="text-sm font-medium">Camera Status</Label>
              <div className="mt-2 flex items-center gap-4">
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
                <Button
                  variant="outline"
                  size="sm"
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
                  size="sm"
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
            <Form {...form}>
              <form
                onSubmit={form.handleSubmit(onManualSubmit)}
                className="space-y-4"
              >
                <FormField
                  control={form.control}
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
                  {isLoading ? (
                    <Loader2 className="mr-2 animate-spin" />
                  ) : (
                    <Send className="mr-2" />
                  )}
                  Solve Manually
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>

      <div className="lg:col-span-2">
        <Card className="min-h-full">
          <CardHeader>
            <CardTitle>Solution</CardTitle>
            <CardDescription>
              The AI-generated solution will appear below.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading && (
              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold mb-2">Question</h3>
                  <Skeleton className="h-8 w-3/4" />
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Step-by-step Solution</h3>
                  <div className="space-y-2">
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-full" />
                    <Skeleton className="h-8 w-5/6" />
                  </div>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Final Answer</h3>
                  <Skeleton className="h-10 w-1/2" />
                </div>
              </div>
            )}

            {!isLoading && !solution && (
              <div className="flex flex-col items-center justify-center text-center p-8 border-2 border-dashed rounded-lg h-full">
                <Lightbulb className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold">Ready to Solve</h3>
                <p className="text-muted-foreground">
                  Use the controls to get started.
                </p>
              </div>
            )}

            {!isLoading && solution && (
              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Question</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-lg font-mono bg-muted p-4 rounded-md">
                      {currentProblem}
                    </p>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Step-by-step Solution</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <Accordion type="single" collapsible defaultValue="item-0">
                      {solution.steps.map((step, index) => (
                        <AccordionItem value={`item-${index}`} key={index}>
                          <AccordionTrigger>Step {index + 1}</AccordionTrigger>
                          <AccordionContent className="text-base">
                            {step}
                          </AccordionContent>
                        </AccordionItem>
                      ))}
                    </Accordion>
                  </CardContent>
                </Card>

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
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
