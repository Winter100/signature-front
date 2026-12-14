import type { ReactElement } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { CreatorPlatform } from "../creator-directory";
import { PlatformMark } from "./platform-mark";

type FilterOption = Readonly<{ id: string; label: string; platform: CreatorPlatform | null }>;
type CreatorFiltersProps = Readonly<{
  platforms: readonly CreatorPlatform[];
  selected: number | null;
  onSelect: (platform: number | null) => void;
}>;

export const CreatorFilters = ({ platforms, selected, onSelect }: CreatorFiltersProps): ReactElement => {
  const options: readonly FilterOption[] = [
    { id: "all", label: "전체", platform: null },
    ...platforms.map((platform): FilterOption => ({ id: `platform:${platform.id}`, label: platform.value, platform })),
  ];

  return (
    <fieldset className="min-w-0">
      <legend className="sr-only">크리에이터 필터</legend>
      <RadioGroup
        name="creator-filter"
        aria-label="크리에이터 필터"
        value={selected === null ? "all" : `platform:${selected}`}
        onValueChange={(value: string): void => {
          const option: FilterOption | undefined = options.find(({ id }) => id === value);
          if (option) onSelect(option.platform?.id ?? null);
        }}
        className="flex flex-wrap gap-2"
      >
        {options.map(({ id, label, platform }) => (
          <label key={id} className="flex min-w-0 max-w-full cursor-pointer items-center gap-2 rounded-full border border-border px-3 py-2">
            <RadioGroupItem value={id} aria-label={label} />
            <PlatformMark imageUrl={platform?.imageUrl} />
            <span className="wrap-anywhere text-sm">{label}</span>
          </label>
        ))}
      </RadioGroup>
    </fieldset>
  );
};
