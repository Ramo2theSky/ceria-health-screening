export function maskNIK(nik: string): string {
  if (nik.length <= 8) return nik;

  const prefix = nik.slice(0, 4);
  const suffix = nik.slice(-4);
  const maskedLength = Math.max(nik.length - 8, 4);

  return `${prefix}${'*'.repeat(maskedLength)}${suffix}`;
}

export function formatTanggal(tanggal: string): string {
  if (!tanggal) return '-';
  if (/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
    const [y, m, d] = tanggal.split('-');
    return `${d}/${m}/${y}`;
  }
  return tanggal;
}