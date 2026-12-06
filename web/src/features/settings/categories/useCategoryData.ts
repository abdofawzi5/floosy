import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '../../../services/queryKeys';
import { fetchCategoryTags, fetchCategoryTxCount } from '../../../services/settingsCategoriesApi';

/** Every category-tag link, its own card key. */
export const useCategoryTags = () => useQuery({ queryKey: queryKeys.settings.categoryTags(), queryFn: fetchCategoryTags });

/** Transactions a tag change on this category would reach; only fetched while asked. */
export const useCategoryTxCount = (categoryId: string, enabled: boolean) =>
  useQuery({ queryKey: queryKeys.settings.categoryUsage(categoryId), queryFn: () => fetchCategoryTxCount(categoryId), enabled });
