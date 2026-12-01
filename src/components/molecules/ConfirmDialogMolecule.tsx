"use client";

import { useRef, useState, useTransition } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";

type ConfirmDialogMoleculeProps = {
  confirmLabel: string;
  message: string;
  // Mengembalikan pesan error, atau null bila berhasil (dialog lalu ditutup).
  onConfirm: () => Promise<string | null>;
  title: string;
  triggerLabel: string;
  triggerVariant?: "danger" | "primary" | "secondary";
};

// Konfirmasi ya/tidak tanpa isian (aksi yang butuh isian memakai halaman form).
export function ConfirmDialogMolecule({
  confirmLabel,
  message,
  onConfirm,
  title,
  triggerLabel,
  triggerVariant = "primary",
}: ConfirmDialogMoleculeProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirm() {
    startTransition(async () => {
      const result = await onConfirm();
      setError(result);
      if (!result) {
        dialogRef.current?.close();
      }
    });
  }

  return (
    <>
      <ButtonAtom
        onClick={() => {
          setError(null);
          dialogRef.current?.showModal();
        }}
        variant={triggerVariant}
      >
        {triggerLabel}
      </ButtonAtom>
      <dialog
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-card bg-white p-0 text-navy shadow-xl backdrop:bg-navy/50"
        ref={dialogRef}
      >
        <div className="flex flex-col gap-4 p-6">
          <h2 className="text-lg font-bold">{title}</h2>
          <p className="text-sm text-navy/80">{message}</p>
          {error && <AlertAtom>{error}</AlertAtom>}
          <div className="flex justify-end gap-2">
            <ButtonAtom
              disabled={pending}
              onClick={() => dialogRef.current?.close()}
              variant="secondary"
            >
              Batal
            </ButtonAtom>
            <ButtonAtom
              disabled={pending}
              onClick={confirm}
              variant={triggerVariant === "danger" ? "danger" : "primary"}
            >
              {pending ? "Memproses…" : confirmLabel}
            </ButtonAtom>
          </div>
        </div>
      </dialog>
    </>
  );
}
