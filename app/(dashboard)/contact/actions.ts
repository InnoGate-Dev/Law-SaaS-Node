'use server';

import { z } from 'zod';
import { createSuggestion, createFeedback, getUser } from '@/lib/db/queries';
import { validatedAction, validatedActionWithUser } from '@/lib/auth/middleware';

const submitSuggestionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().min(10, 'Description must be at least 10 characters'),
});

const submitFeedbackSchema = z.object({
  rating: z.coerce.number().min(1, 'Rating is required').max(5),
  feedback: z.string().max(1000).optional(),
});

export const submitSuggestion = validatedActionWithUser(
  submitSuggestionSchema,
  async (data, _, user) => {
    const { title, description } = data;

    try {
      await createSuggestion({
        userId: user.id,
        title,
        description,
      });

      return { success: 'Thank you for your suggestion!' };
    } catch (error) {
      console.error('Error submitting suggestion:', error);
      return { error: 'Failed to submit suggestion. Please try again later.' };
    }
  }
);

export const submitFeedback = validatedAction(
  submitFeedbackSchema,
  async (data, _) => {
    const { rating, feedback } = data;
    try {
      console.log("feedback",data);
      await createFeedback({
        rating,
        content: feedback,
      });

      return { success: 'Thank you for your feedback!' };
    } catch (error) {
      console.error('Error submitting feedback:', error);
      return { error: 'Failed to submit feedback. Please try again later.' };
    }
  }
);
