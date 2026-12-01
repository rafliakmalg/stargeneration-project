type InputAtomProps = {
  autoComplete?: string;
  defaultValue?: string;
  id: string;
  invalid?: boolean;
  list?: string;
  max?: string;
  min?: number | string;
  name: string;
  onChange?: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  step?: number;
  type?: "date" | "email" | "number" | "password" | "text" | "time";
};

export function InputAtom({
  autoComplete,
  defaultValue,
  id,
  invalid = false,
  list,
  max,
  min,
  name,
  onChange,
  placeholder,
  required = false,
  step,
  type = "text",
}: InputAtomProps) {
  return (
    <input
      aria-invalid={invalid}
      autoComplete={autoComplete}
      className={`h-10 w-full rounded-card border bg-white px-3 text-sm text-navy placeholder:text-cloud-dark focus:border-navy focus:outline-2 focus:outline-gold/60 ${invalid ? "border-danger" : "border-cloud"}`}
      defaultValue={defaultValue}
      id={id}
      list={list}
      max={max}
      min={min}
      name={name}
      onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      placeholder={placeholder}
      required={required}
      step={step}
      type={type}
    />
  );
}
