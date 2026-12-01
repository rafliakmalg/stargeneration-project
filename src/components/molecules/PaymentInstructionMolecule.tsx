type PaymentInstructionMoleculeProps = {
  invoiceNumber?: string;
};

export function PaymentInstructionMolecule({ invoiceNumber }: PaymentInstructionMoleculeProps) {
  return (
    <div className="flex flex-col gap-2 rounded-card border border-gold/60 bg-gold/10 p-4 text-sm text-navy">
      <p className="font-bold">Cara membayar</p>
      <p>
        Transfer ke
        {" "}
        <span className="font-semibold">BCA 527-081-2345</span>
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
