// General helpers. Names start with a verb prefix: format…, calculate…, is…

const rupiahFormatter = new Intl.NumberFormat("id-ID", {
  currency: "IDR",
  maximumFractionDigits: 0,
  style: "currency",
});

export function formatRupiah(amount: number): string {
  return rupiahFormatter.format(amount);
}

const dateWIBFormatter = new Intl.DateTimeFormat("id-ID", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Jakarta",
});

export function formatDateWIB(date: Date | string): string {
  return `${dateWIBFormatter.format(new Date(date))} WIB`;
}
