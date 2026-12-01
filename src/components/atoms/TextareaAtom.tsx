type TextareaAtomProps = {
  defaultValue?: string;
  id: string;
  name: string;
  placeholder?: string;
  required?: boolean;
  rows?: number;
};

export function TextareaAtom({
  defaultValue,
  id,
  name,
  placeholder,
  required = false,
  rows = 3,
}: TextareaAtomProps) {
  return (
    <textarea
      className="w-full rounded-card border border-cloud bg-white px-3 py-2 text-sm text-navy placeholder:text-cloud-dark focus:border-navy focus:outline-2 focus:outline-gold/60"
      defaultValue={defaultValue}
      id={id}
      name={name}
      placeholder={placeholder}
      required={required}
      rows={rows}
    />
  );
}
