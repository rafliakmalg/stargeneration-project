import { BadgeAtom } from "@/components/atoms/BadgeAtom";

type PaymentInstructionMoleculeProps = {
  invoiceNumber?: string;
};

// Rekening contoh: pembayaran di aplikasi ini disimulasikan, tanpa payment gateway.
export function PaymentInstructionMolecule({ invoiceNumber }: PaymentInstructionMoleculeProps) {
  return (
    <div className="flex flex-col gap-2 rounded-card border border-gold/60 bg-gold/10 p-4 text-sm text-navy">
      <div className="flex flex-wrap items-center gap-2">
        <p className="font-bold">Cara membayar</p>
        <BadgeAtom tone="gold">Simulasi</BadgeAtom>
      </div>
      <p>
        Transfer ke
        {" "}
        <span className="font-semibold">Bank Contoh 000-000-0000</span>
        {" "}
        a.n. Star Generation.
      </p>
      <p>
        Cantumkan
        {" "}
        {invoiceNumber ? <span className="font-semibold">{invoiceNumber}</span> : "nomor invoice"}
        {" "}
        di berita transfer, lalu unggah bukti transfer. Admin akan memverifikasi pembayaran Anda.
      </p>
    </div>
  );
}
