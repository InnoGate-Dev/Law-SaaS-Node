'use server';

import { z } from 'zod';
import { createSuggestion } from '@/lib/db/queries';
import { validatedActionWithUser } from '@/lib/auth/middleware';

const submitSuggestionSchema = z.object({
  title: z.string().min(1, 'Title is required').max(255),
  description: z.string().min(10, 'Description must be at least 10 characters'),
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
