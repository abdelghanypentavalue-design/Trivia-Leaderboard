import type { QuestionFormData, QuestionType, CorrectAnswer } from '../types';

function normalizeCorrectAnswer(val: string): CorrectAnswer {
  const v = val.trim().toLowerCase();
  if (['a', 'b', 'c', 'd'].includes(v)) return v as CorrectAnswer;
  if (v === '1' || v.startsWith('option a')) return 'a';
  if (v === '2' || v.startsWith('option b')) return 'b';
  if (v === '3' || v.startsWith('option c')) return 'c';
  if (v === '4' || v.startsWith('option d')) return 'd';
  return 'a';
}

function rowToQuestion(row: Record<string, string>, index: number): QuestionFormData | null {
  const question_text = String(
    row['Question'] || row['question'] || row['question_text'] || ''
  ).trim();
  if (!question_text) return null;

  return {
    question_text,
    type: (String(row['Type'] || row['type'] || 'text').toLowerCase() as QuestionType) || 'text',
    media_url: String(row['Media URL'] || row['media_url'] || ''),
    option_a: String(row['Option A'] || row['option_a'] || row['A'] || 'Option A'),
    option_b: String(row['Option B'] || row['option_b'] || row['B'] || 'Option B'),
    option_c: String(row['Option C'] || row['option_c'] || row['C'] || 'Option C'),
    option_d: String(row['Option D'] || row['option_d'] || row['D'] || 'Option D'),
    correct_answer: normalizeCorrectAnswer(String(row['Correct Answer'] || row['correct_answer'] || 'a')),
    fun_fact: String(row['Fun Fact'] || row['fun_fact'] || ''),
    display_order: index,
  };
}

export async function parseQuestionsFile(file: File): Promise<QuestionFormData[]> {
  const ext = file.name.split('.').pop()?.toLowerCase();

  if (ext === 'json') {
    const text = await file.text();
    const data = JSON.parse(text) as unknown;
    const rows = Array.isArray(data) ? data : (data as { questions?: unknown[] }).questions;
    if (!Array.isArray(rows)) throw new Error('JSON must be an array of questions');
    return rows
      .map((row, i) => rowToQuestion(row as Record<string, string>, i))
      .filter((q): q is QuestionFormData => q !== null);
  }

  if (ext === 'csv') {
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) throw new Error('CSV file is empty');
    const headers = lines[0]!.split(',').map((h) => h.trim().replace(/^"|"$/g, ''));
    const rows = lines.slice(1).map((line) => {
      const values = line.split(',').map((v) => v.trim().replace(/^"|"$/g, ''));
      return Object.fromEntries(headers.map((h, i) => [h, values[i] || '']));
    });
    return rows
      .map((row, i) => rowToQuestion(row, i))
      .filter((q): q is QuestionFormData => q !== null);
  }

  const XLSX = await import('xlsx');
  const data = await file.arrayBuffer();
  const workbook = XLSX.read(data);
  const sheet = workbook.Sheets[workbook.SheetNames[0]!];
  const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);
  return rows
    .map((row, i) => rowToQuestion(row, i))
    .filter((q): q is QuestionFormData => q !== null);
}
