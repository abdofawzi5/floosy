import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import { settingsTagsStrings } from '../../../i18n/settingsTags';
import { useT } from '../../../i18n/useT';
import { name } from '../../../services/referenceHelpers';
import { queryKeys, TAG_SPEND_KEYS } from '../../../services/queryKeys';
import { invalidateKeys } from '../../../services/queryClient';
import { saveRange, saveTag, setTagDisabled, type RangeChange, type TagFields } from '../../../services/tagsApi';
import { useToastStore } from '../../../stores/toastStore';
import { useUiStore } from '../../../stores/uiStore';

// The only keys each mutation refreshes. A tag's name, colour and on/off live in ref.tags; its dates in settings.tagRanges.
export const SAVE_TAG_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.tags(), queryKeys.settings.tagRanges()];
export const TOGGLE_TAG_INVALIDATES: readonly QueryKey[] = [queryKeys.ref.tags()];

function useRefresh(keys: readonly QueryKey[]) {
  const client = useQueryClient();
  return () => invalidateKeys(client, keys);
}

export type SaveTagInput = {
  id: string | null;
  fields: TagFields;
  /** null leaves the dates alone (Trip tags off). */
  range: RangeChange | null;
  /** True when the dates differ from the saved ones; only then do spending views refresh. */
  rangeChanged?: boolean;
  /** Called once the tag row exists, so a retry after a range failure updates it instead of inserting a second tag. */
  onTagId: (id: string) => void;
};

export function useSaveTag() {
  const t = useT(settingsTagsStrings);
  const client = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, fields, range, onTagId }: SaveTagInput) => {
      const tagId = await saveTag(id, fields);
      onTagId(tagId);
      if (range) await saveRange(tagId, range.mineId, range.since, range.until);
    },
    onSuccess: (_, { id, fields, rangeChanged }) => { useToastStore.getState().show(id ? t('saved') : t('added', { n: fields.name })); return invalidateKeys(client, rangeChanged ? [...SAVE_TAG_INVALIDATES, ...TAG_SPEND_KEYS] : SAVE_TAG_INVALIDATES); },
  });
}

export function useToggleTag() {
  const t = useT(settingsTagsStrings);
  const lang = useUiStore((s) => s.lang);
  const refresh = useRefresh(TOGGLE_TAG_INVALIDATES);
  return useMutation({
    mutationFn: ({ tag, enabled }: { tag: { id: string; name: string; name_ar: string | null }; enabled: boolean }) => setTagDisabled(tag.id, !enabled),
    onSuccess: (_, { tag, enabled }) => { useToastStore.getState().show(t(enabled ? 'on' : 'off', { n: name(tag, lang) })); return refresh(); },
    onError: () => useToastStore.getState().show(t('fail')),
  });
}
