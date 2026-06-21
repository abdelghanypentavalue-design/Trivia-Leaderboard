import type { QuestionFormData } from '../types';

/**
 * Generate a starter question pack from event name — no manual typing required.
 */
export function generateStarterQuestions(eventName: string, count = 10): QuestionFormData[] {
  const topic = eventName.trim() || 'this event';
  const templates: Omit<QuestionFormData, 'display_order'>[] = [
    {
      question_text: `What is the main focus of ${topic}?`,
      type: 'text',
      option_a: 'Entertainment & engagement',
      option_b: 'Financial reporting',
      option_c: 'Weather forecasting',
      option_d: 'Cooking recipes',
      correct_answer: 'a',
      fun_fact: `${topic} is designed to engage and entertain participants.`,
    },
    {
      question_text: `Which activity best describes ${topic}?`,
      type: 'text',
      option_a: 'Interactive trivia experience',
      option_b: 'Silent meditation',
      option_c: 'Marathon running',
      option_d: 'Document filing',
      correct_answer: 'a',
      fun_fact: 'Trivia games boost memory and team spirit.',
    },
    {
      question_text: `How do participants join ${topic}?`,
      type: 'text',
      option_a: 'Scan QR code or open event link',
      option_b: 'Send a fax',
      option_c: 'Mail a letter',
      option_d: 'Phone call only',
      correct_answer: 'a',
    },
    {
      question_text: `What device do players typically use at ${topic}?`,
      type: 'text',
      option_a: 'Smartphone',
      option_b: 'Typewriter',
      option_c: 'Telescope',
      option_d: 'Microwave',
      correct_answer: 'a',
      fun_fact: 'Mobile-first design makes joining quick and easy.',
    },
    {
      question_text: `What happens when you answer correctly at ${topic}?`,
      type: 'text',
      option_a: 'You earn points and climb the leaderboard',
      option_b: 'You lose your phone',
      option_c: 'The event ends immediately',
      option_d: 'Nothing changes',
      correct_answer: 'a',
    },
    {
      question_text: `What makes ${topic} competitive?`,
      type: 'text',
      option_a: 'Live leaderboard rankings',
      option_b: 'Random lottery only',
      option_c: 'No scoring system',
      option_d: 'Paper ballots',
      correct_answer: 'a',
      fun_fact: 'Speed and accuracy both affect your score!',
    },
    {
      question_text: `Which score factor rewards fast answers at ${topic}?`,
      type: 'text',
      option_a: 'Speed bonus points',
      option_b: 'Height of participant',
      option_c: 'Shoe size',
      option_d: 'Birth month',
      correct_answer: 'a',
    },
    {
      question_text: `What should participants do before joining ${topic}?`,
      type: 'text',
      option_a: 'Enter name and phone number',
      option_b: 'Pay cash at the door',
      option_c: 'Complete a 500-page form',
      option_d: 'Wait 24 hours',
      correct_answer: 'a',
    },
    {
      question_text: `Where can the live leaderboard be shown during ${topic}?`,
      type: 'text',
      option_a: 'On the venue screen display',
      option_b: 'Only in print newspapers',
      option_c: 'Underground vault',
      option_d: 'Nowhere',
      correct_answer: 'a',
      fun_fact: 'Screen mode shows real-time rankings for the audience.',
    },
    {
      question_text: `What is the best strategy at ${topic}?`,
      type: 'text',
      option_a: 'Read carefully and answer quickly',
      option_b: 'Skip every question',
      option_c: 'Close your eyes and guess once',
      option_d: 'Leave immediately',
      correct_answer: 'a',
    },
    {
      question_text: `Who can participate in ${topic}?`,
      type: 'text',
      option_a: 'Anyone with a valid phone number',
      option_b: 'Only event staff',
      option_c: 'International diplomats only',
      option_d: 'Robots exclusively',
      correct_answer: 'a',
    },
    {
      question_text: `What language support does ${topic} offer?`,
      type: 'text',
      option_a: 'English and Arabic',
      option_b: 'Latin only',
      option_c: 'Binary code only',
      option_d: 'No language support',
      correct_answer: 'a',
    },
  ];

  return templates.slice(0, Math.min(count, templates.length)).map((q, i) => ({
    ...q,
    display_order: i,
  }));
}
