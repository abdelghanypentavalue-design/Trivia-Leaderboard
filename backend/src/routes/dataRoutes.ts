import type { Express, Request, Response, NextFunction } from 'express';
import * as store from '../db/localStore';
import type { EventRow } from '../db/types';

type AdminRequest = Request & { admin?: { id: string; email: string } };

function param(value: string | string[]): string {
  return Array.isArray(value) ? value[0]! : value;
}

function asyncHandler(
  fn: (req: AdminRequest, res: Response) => Promise<void | Response>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req as AdminRequest, res)).catch((err) => {
      const message = err instanceof Error ? err.message : 'Internal server error';
      const status = message.includes('not found') ? 404 : 400;
      res.status(status).json({ message });
    });
  };
}

export function registerDataRoutes(app: Express, requireAdmin: (req: Request, res: Response, next: NextFunction) => void) {
  // ---- Events (public read) ----
  app.get('/api/events', asyncHandler(async (_req, res) => {
    res.json(store.listEvents());
  }));

  app.get('/api/events/slug/:slug', asyncHandler(async (req, res) => {
    const event = store.getEventBySlug(param(req.params.slug));
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  }));

  app.get('/api/events/:id', asyncHandler(async (req, res) => {
    const event = store.getEvent(param(req.params.id));
    if (!event) return res.status(404).json({ message: 'Event not found' });
    res.json(event);
  }));

  app.post('/api/events', requireAdmin, asyncHandler(async (req, res) => {
    const body = req.body as Partial<EventRow>;
    const event = store.createEvent({
      slug: body.slug!,
      name: body.name!,
      description: body.description,
      logo_url: body.logo_url,
      cover_image_url: body.cover_image_url,
      background_video_url: body.background_video_url,
      primary_color: body.primary_color || '#7e22ce',
      secondary_color: body.secondary_color || '#a855f7',
      accent_color: body.accent_color || '#f59e0b',
      start_date: body.start_date || undefined,
      end_date: body.end_date || undefined,
      status: body.status || 'draft',
      questions_per_player: body.questions_per_player ?? 10,
      time_per_question: body.time_per_question ?? 15,
    });
    res.status(201).json(event);
  }));

  app.put('/api/events/:id', requireAdmin, asyncHandler(async (req, res) => {
    res.json(store.updateEvent(param(req.params.id), req.body));
  }));

  app.delete('/api/events/:id', requireAdmin, asyncHandler(async (req, res) => {
    store.deleteEvent(param(req.params.id));
    res.json({ message: 'Event deleted' });
  }));

  app.post('/api/events/:id/duplicate', requireAdmin, asyncHandler(async (req, res) => {
    res.status(201).json(store.duplicateEvent(param(req.params.id)));
  }));

  app.post('/api/events/:id/archive', requireAdmin, asyncHandler(async (req, res) => {
    res.json(store.updateEvent(param(req.params.id), { status: 'archived', is_archived: true }));
  }));

  // ---- Questions ----
  app.get('/api/events/:eventId/questions', asyncHandler(async (req, res) => {
    res.json(store.listQuestions(param(req.params.eventId)));
  }));

  app.get('/api/events/:eventId/quiz-questions', asyncHandler(async (req, res) => {
    res.json(store.listQuizQuestions(param(req.params.eventId)));
  }));

  app.post('/api/events/:eventId/questions', requireAdmin, asyncHandler(async (req, res) => {
    res.status(201).json(store.createQuestion(param(req.params.eventId), req.body));
  }));

  app.post('/api/events/:eventId/questions/bulk', requireAdmin, asyncHandler(async (req, res) => {
    const questions = req.body.questions as Parameters<typeof store.bulkCreateQuestions>[1];
    store.bulkCreateQuestions(param(req.params.eventId), questions);
    res.status(201).json({ message: 'Questions imported', count: questions.length });
  }));

  app.put('/api/questions/:id', requireAdmin, asyncHandler(async (req, res) => {
    res.json(store.updateQuestion(param(req.params.id), req.body));
  }));

  app.delete('/api/questions/:id', requireAdmin, asyncHandler(async (req, res) => {
    store.deleteQuestion(param(req.params.id));
    res.json({ message: 'Question deleted' });
  }));

  // ---- Participants & quiz (public) ----
  app.get('/api/events/:eventId/leaderboard', asyncHandler(async (req, res) => {
    res.json(store.getLeaderboard(param(req.params.eventId)));
  }));

  app.post('/api/events/:eventId/join', asyncHandler(async (req, res) => {
    const { name, phone, assignedQuestionIds } = req.body;
    res.status(201).json(
      store.joinEvent(param(req.params.eventId), name, phone, assignedQuestionIds || [])
    );
  }));

  app.post('/api/quiz/submit-answer', asyncHandler(async (req, res) => {
    const { participant_id, question_id, selected_answer, time_taken_seconds, time_per_question } = req.body;
    res.json(
      store.submitAnswer(
        participant_id,
        question_id,
        selected_answer,
        time_taken_seconds,
        time_per_question
      )
    );
  }));

  app.post('/api/quiz/complete', asyncHandler(async (req, res) => {
    const { participant_id } = req.body;
    res.json(store.completeQuiz(participant_id));
  }));

  app.get('/api/participants/:id/answers', asyncHandler(async (req, res) => {
    res.json(store.listParticipantAnswers(param(req.params.id)));
  }));

  // ---- Admin stats ----
  app.get('/api/events/:eventId/participants', requireAdmin, asyncHandler(async (req, res) => {
    res.json(store.listEventParticipants(param(req.params.eventId)));
  }));

  app.get('/api/events/:eventId/analytics', requireAdmin, asyncHandler(async (req, res) => {
    res.json(store.getEventAnalytics(param(req.params.eventId)));
  }));

  app.get('/api/dashboard/stats', requireAdmin, asyncHandler(async (_req, res) => {
    res.json(store.getDashboardStats());
  }));
}
