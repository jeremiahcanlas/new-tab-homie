import { ToggleGroup } from "radix-ui";
import { useId } from "react";

type SegmentedRowProps = {
  label: string;
  /** The two choices, in display order. */
  options: readonly [string, string];
  /** The choice that is stored as `true`. */
  onOption: string;
  isOn: boolean;
  onChange: (isOn: boolean) => void;
};

export function SegmentedRow({ label, options, onOption, isOn, onChange }: SegmentedRowProps) {
  const labelId = useId();
  const offOption = options.find((option) => option !== onOption);
  return (
    <div className="panel-row">
      <span id={labelId}>{label}</span>
      <ToggleGroup.Root
        type="single"
        className="segmented"
        aria-labelledby={labelId}
        value={isOn ? onOption : offOption}
        // Clicking the selected choice reports an empty value; one choice must stay selected.
        onValueChange={(value) => value && onChange(value === onOption)}
      >
        {options.map((option) => (
          <ToggleGroup.Item key={option} value={option} className="segment">
            {option}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup.Root>
    </div>
  );
}
