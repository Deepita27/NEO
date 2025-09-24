import Header from '@/components/header';
import MathSolver from '@/components/math-solver';

export default function Home() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow container mx-auto p-4 md:p-8">
        <MathSolver />
      </main>
    </div>
  );
}
