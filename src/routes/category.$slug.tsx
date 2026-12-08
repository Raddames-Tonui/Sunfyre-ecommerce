import { createFileRoute } from '@tanstack/react-router';
import { CategoryPage } from '@/pages/category/CategoryPage';

export const Route = createFileRoute('/category/$slug')({
  component: CategoryPage,
});
