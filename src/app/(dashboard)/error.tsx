"use client";

import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex max-w-lg flex-col items-start gap-3">
      <AlertAtom>Terjadi kesalahan: {error.message}</AlertAtom>
      <ButtonAtom
        onClick={reset}
        variant="secondary"
      >
        Coba lagi
      </ButtonAtom>
    </div>
  );
}
