type DevSelectProps<Value extends string> = {
  label: string;
  value: Value;
  options: readonly Value[];
  /** How an option reads, when its value is not enough. */
  nameOption?: (value: Value) => string;
  onChange: (value: Value) => void;
};

export function DevSelect<Value extends string>({ label, value, options, nameOption, onChange }: DevSelectProps<Value>) {
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={(event) => {
          const chosen = options.find((option) => option === event.target.value);
          if (chosen) onChange(chosen);
        }}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {nameOption?.(option) ?? option}
          </option>
        ))}
      </select>
    </label>
  );
}
