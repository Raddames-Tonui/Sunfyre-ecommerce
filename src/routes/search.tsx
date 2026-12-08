import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
import { SearchPage } from '@/pages/search/SearchPage';

const searchSchema = z.object({ q: z.string().optional().default('') });

export const Route = createFileRoute('/search')({
  validateSearch: searchSchema,
  component: SearchPage,
});
