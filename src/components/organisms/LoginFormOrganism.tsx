"use client";

import { useActionState } from "react";
import { AlertAtom } from "@/components/atoms/AlertAtom";
import { ButtonAtom } from "@/components/atoms/ButtonAtom";
import { InputAtom } from "@/components/atoms/InputAtom";
import { FormFieldMolecule } from "@/components/molecules/FormFieldMolecule";

export type LoginFormState = {
  email: string;
  error: string | null;
};

type LoginFormOrganismProps = {
  onSubmit: (state: LoginFormState, formData: FormData) => Promise<LoginFormState>;
};

export function LoginFormOrganism({ onSubmit }: LoginFormOrganismProps) {
  const [state, formAction, pending] = useActionState(onSubmit, {
    email: "",
    error: null,
  });

  return (
    <form
      action={formAction}
      className="flex flex-col gap-4"
    >
      <div>
        <h1 className="text-xl font-bold text-navy">Masuk</h1>
        <p className="mt-1 text-sm text-cloud-dark">Gunakan akun yang diberikan admin.</p>
      </div>
      {state.error && <AlertAtom>{state.error}</AlertAtom>}
      <FormFieldMolecule
        htmlFor="email"
        label="Email"
      >
        <InputAtom
          autoComplete="email"
          defaultValue={state.email}
          id="email"
          key={state.email}
          name="email"
          placeholder="nama@stargeneration.test"
          required
          type="email"
        />
      </FormFieldMolecule>
      <FormFieldMolecule
        htmlFor="password"
        label="Password"
      >
        <InputAtom
          autoComplete="current-password"
          id="password"
          name="password"
          required
          type="password"
        />
      </FormFieldMolecule>
      <ButtonAtom
        disabled={pending}
        fullWidth
        type="submit"
      >
        {pending ? "Memproses…" : "Masuk"}
      </ButtonAtom>
    </form>
  );
}
