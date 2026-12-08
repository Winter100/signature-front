import type { ReactElement } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";

type FilterOption = Readonly<{ id: string; label: string; platform: string | null }>;
type CreatorFiltersProps = Readonly<{
  platforms: readonly string[];
  selected: string | null;
  onSelect: (platform: string | null) => void;
}>;

export const CreatorFilters = ({ platforms, selected, onSelect }: CreatorFiltersProps): ReactElement => {
  const options: readonly FilterOption[] = [
    { id: "all", label: "전체", platform: null },
    ...platforms.map((platform: string): FilterOption => ({ id: `platform:${platform}`, label: platform, platform })),
  ];

  return (
    <fieldset className="mb-6">
      <legend className="sr-only">크리에이터 필터</legend>
      <RadioGroup
        name="creator-filter"
        aria-label="크리에이터 필터"
        value={selected === null ? "all" : `platform:${selected}`}
        onValueChange={(value: string): void => {
          const option: FilterOption | undefined = options.find(({ id }) => id === value);
          if (option) onSelect(option.platform);
        }}
        className="flex flex-wrap gap-2"
      >
        {options.map(({ id, label }: FilterOption) => (
          <label key={id} className="flex min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-2">
            <RadioGroupItem value={id} aria-label={label} />
            <span className="wrap-anywhere text-sm">{label}</span>
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  );
};
