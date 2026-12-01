type FileInputAtomProps = {
  accept: string;
  id: string;
  name: string;
  required?: boolean;
};

export function FileInputAtom({
  accept,
  id,
  name,
  required = false,
}: FileInputAtomProps) {
  return (
    <input
      accept={accept}
      className="w-full rounded-card border border-dashed border-cloud-dark bg-white p-3 text-sm text-navy file:mr-3 file:rounded-card file:border-0 file:bg-navy file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white hover:file:bg-navy-dark focus:outline-2 focus:outline-gold/60"
      id={id}
      name={name}
      required={required}
      type="file"
    />
  );
}
