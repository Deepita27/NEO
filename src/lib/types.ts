export type Solution = {
  steps: string[];
  answer: string;
};

export type RewindResult = {
  objects: string[];
  math: {
    question: string;
    answer: string;
  }[];
};
