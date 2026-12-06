import type { TagChipProps } from './TagChip';
import { TagChip } from './TagChip';

export type TagToggle = { id: string } & Omit<TagChipProps, 'selected' | 'pressed' | 'onClick'>;

export type TagTogglesProps = {
  tags: TagToggle[];
  selected: ReadonlySet<string>;
  /** Called with the next selection after a tag is toggled. */
  onChange: (next: Set<string>) => void;
  /** Accessible name of the group. */
  label: string;
};

export function TagToggles({ tags, selected, onChange, label }: TagTogglesProps) {
  const toggle = (id: string) => {
    const next = new Set(selected);
    if (!next.delete(id)) next.add(id);
    onChange(next);
  };
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {tags.map(({ id, ...chip }) => (
        <TagChip key={id} {...chip} selected={selected.has(id)} pressed={selected.has(id)} onClick={() => toggle(id)} />
      ))}
    </div>
  );
}
