import { create } from 'zustand';
import type { QuizState, Participant, Event, QuizQuestion, Answer, CorrectAnswer } from '../types';

const initialState = {
  participant: null,
  event: null,
  questions: [],
  currentQuestionIndex: 0,
  answers: {},
  timeRemaining: 15,
  isAnswered: false,
  selectedAnswer: null,
  showFunFact: false,
  funFact: null,
  isCompleted: false,
};

export const useQuizStore = create<QuizState>((set) => ({
  ...initialState,
  setParticipant: (p: Participant) => set({ participant: p }),
  setEvent: (e: Event) => set({ event: e }),
  setQuestions: (q: QuizQuestion[]) => set({ questions: q }),
  setCurrentQuestionIndex: (i: number) => set({ currentQuestionIndex: i }),
  recordAnswer: (answer: Answer) =>
    set((state) => ({
      answers: { ...state.answers, [answer.question_id]: answer },
    })),
  setTimeRemaining: (t: number) => set({ timeRemaining: t }),
  setIsAnswered: (v: boolean) => set({ isAnswered: v }),
  setSelectedAnswer: (a: CorrectAnswer | null) => set({ selectedAnswer: a }),
  setShowFunFact: (v: boolean) => set({ showFunFact: v }),
  setFunFact: (f: string | null) => set({ funFact: f }),
  setIsCompleted: (v: boolean) => set({ isCompleted: v }),
  reset: () => set(initialState),
}));
