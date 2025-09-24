import { BrainCircuit } from 'lucide-react';

export default function Header() {
  return (
    <header className="border-b">
      <div className="container mx-auto flex h-16 items-center px-4 md:px-8">
        <div className="flex items-center gap-2">
          <BrainCircuit className="h-7 w-7 text-primary" />
          <h1 className="text-xl font-bold tracking-tight">MathVision</h1>
        </div>
      </div>
    </header>
  );
}
