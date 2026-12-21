import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { settingsCategoriesStrings } from '../../../i18n/settingsCategories';
import { useT } from '../../../i18n/useT';
import { queryKeys, TAG_SPEND_KEYS } from '../../../services/queryKeys';
import { invalidateKeys } from '../../../services/queryClient';
import { applyNewCategoryTags, saveCategory, setCategoryDisabled, setCategoryTag, type CategoryRecord } from '../../../services/settingsCategoriesApi';
import { useToastStore } from '../../../stores/toastStore';

// The only keys each mutation refreshes. A budget feeds the overview; a new category's tags add links.
export const SAVE_CATEGORY_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.categories(), queryKeys.settings.categoryTags(), queryKeys.overview.all];
export const TOGGLE_CATEGORY_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.categories(), queryKeys.overview.all];
// A tag change moves category links, the tag side of those links, and the tags (so possibly the spending) of past transactions.
export const CATEGORY_TAG_INVALIDATES: readonly QueryKey[] = [queryKeys.settings.categoryTags(), queryKeys.settings.tagLinks(), ...TAG_SPEND_KEYS];

function useRefresh(keys: readonly QueryKey[]) {
  const client = useQueryClient();
  return () => invalidateKeys(client, keys);
}
const toast = (text: string) => useToastStore.getState().show(text);

export type SaveCategoryInput = { id: string | null; rec: CategoryRecord; draftTags: readonly string[] };

export function useSaveCategory() {
  const t = useT(settingsCategoriesStrings);
  const refresh = useRefresh(SAVE_CATEGORY_INVALIDATES);
  return useMutation({
    mutationFn: async ({ id, rec, draftTags }: SaveCategoryInput) => {
      const saved = await saveCategory(id, rec);
      const tagsOk = id === null && draftTags.length ? await applyNewCategoryTags(saved, draftTags) : true;
      return { tagsOk };
    },
    onSuccess: ({ tagsOk }, { id, rec }) => {
      toast(t(id ? 'saved' : 'added', { n: rec.name }));
      if (!tagsOk) toast(t('tagsFailed'));
      return refresh();
    },
  });
}

export function useToggleCategory() {
  const t = useT(settingsCategoriesStrings);
  const refresh = useRefresh(TOGGLE_CATEGORY_INVALIDATES);
  return useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean; name: string }) => setCategoryDisabled(id, !enabled),
    scope: { id: 'settings-category-toggle' },
    onSuccess: (_, { enabled, name }) => { toast(t(enabled ? 'on' : 'off', { n: name })); return refresh(); },
    onError: () => toast(t('saveFail')),
  });
}

export type CategoryTagInput = { category: string; tag: string; add: boolean; past: boolean; categoryName: string; tagName: string };

export function useCategoryTag() {
  const t = useT(settingsCategoriesStrings);
  const refresh = useRefresh(CATEGORY_TAG_INVALIDATES);
  return useMutation({
    mutationFn: ({ category, tag, add, past }: CategoryTagInput) => setCategoryTag(category, tag, add, past),
    onSuccess: (_, v) => { toast(t(v.add ? 'tagAdded' : 'tagRemoved', { g: v.tagName, c: v.categoryName })); return refresh(); },
    onError: () => toast(t('saveFail')),
  });
}
