// Single layout for every role. Later: DashboardTemplate + role menu from lib/navigation.ts.
export default function DashboardLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return <div className="min-h-screen p-6">{children}</div>;
}
