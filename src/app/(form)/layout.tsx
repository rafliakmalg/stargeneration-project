// Single focused layout for every create/edit form (no sidebar).
// Later: FormTemplate (title + Kembali/Batal, form centered).
export default function FormLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="min-h-screen bg-gray-50">
      <main className="mx-auto w-full max-w-2xl px-4 py-8">{children}</main>
    </div>
  );
}
