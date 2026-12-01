type SelectAtomProps = {
  defaultValue?: string;
  id: string;
  name: string;
  onChange?: (value: string) => void;
  options: {
    label: string;
    value: string;
  }[];
  placeholder?: string;
  required?: boolean;
};

export function SelectAtom({
  defaultValue,
  id,
  name,
  onChange,
  options,
  placeholder,
  required = false,
}: SelectAtomProps) {
  return (
    <select
      className="h-10 w-full rounded-card border border-cloud bg-white px-3 text-sm text-navy focus:border-navy focus:outline-2 focus:outline-gold/60"
      defaultValue={defaultValue ?? ""}
      id={id}
      name={name}
      onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      required={required}
    >
      {placeholder && (
        <option
          disabled
          value=""
        >
          {placeholder}
        </option>
      )}
      {options.map((option) => (
        <option
          key={option.value}
          value={option.value}
        >
          {option.label}
        </option>
      ))}
    </select>
  );
}
