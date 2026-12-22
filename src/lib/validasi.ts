export interface ValidasiError {
  field: string;
  message: string;
}

export function validasiNIK(nik: string): ValidasiError | null {
  if (!nik || nik.trim().length === 0) return { field: 'nik', message: 'NIK wajib diisi' };
  if (nik.length !== 16) return { field: 'nik', message: 'NIK harus 16 angka' };
  if (!/^\d+$/.test(nik)) return { field: 'nik', message: 'NIK hanya boleh berisi angka' };
  return null;
}

export function validasiJenisKelamin(jk: string): ValidasiError | null {
  const clean = jk.replace(/[^LP]/g, '').trim().toUpperCase();
  if (clean !== 'L' && clean !== 'P') return { field: 'jenisKelamin', message: 'Pilih Laki-laki atau Perempuan' };
  return null;
}

export function validasiBeratBadan(bb: number): ValidasiError | null {
  if (bb < 10 || bb > 250) return { field: 'beratBadan', message: 'Berat badan tidak wajar' };
  return null;
}

export function validasiTinggiBadan(tb: number): ValidasiError | null {
  if (tb < 50 || tb > 220) return { field: 'tinggiBadan', message: 'Tinggi badan tidak wajar' };
  return null;
}

export function validasiGDS(gds: number): ValidasiError | null {
  if (gds < 40 || gds > 600) return { field: 'gds', message: 'GDS tidak wajar' };
  return null;
}

export function validasiKolesterol(kol: number): ValidasiError | null {
  if (kol < 50 || kol > 500) return { field: 'kolesterol', message: 'Kolesterol tidak wajar' };
  return null;
}

export function parseNIKToTanggalLahir(nik: string): { tanggal: string; jenisKelamin: 'L' | 'P' } | null {
  if (nik.length !== 16 || !/^\d+$/.test(nik)) return null;

  const digit78 = parseInt(nik.substring(6, 8), 10);
  const month = parseInt(nik.substring(8, 10), 10);
  const year2digit = parseInt(nik.substring(10, 12), 10);

  if (month < 1 || month > 12) return null;

  let day = digit78;
  let jk: 'L' | 'P' = 'L';

  if (digit78 > 40) {
    day = digit78 - 40;
    jk = 'P';
  }

  if (day < 1 || day > 31) return null;

  const now = new Date();
  const currentYearShort = now.getFullYear() % 100;
  let year = year2digit + 2000;
  if (year2digit > currentYearShort) {
    year -= 100;
  }

  const padded = (n: number) => String(n).padStart(2, '0');
  const tanggal = `${year}-${padded(month)}-${padded(day)}`;

  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) return null;

  return { tanggal, jenisKelamin: jk };
}

export function validasiTanggalLahir(tanggal: string): ValidasiError | null {
  if (!tanggal) return { field: 'tanggalLahir', message: 'Tanggal lahir wajib diisi' };
  const tgl = new Date(tanggal);
  const now = new Date();
  const year = tgl.getFullYear();
  if (year < 1900 || year > now.getFullYear()) {
    return { field: 'tanggalLahir', message: 'Tahun lahir tidak valid (1900-' + now.getFullYear() + ')' };
  }
  return null;
}

export function validasiTD(sistol: number, diastol: number): ValidasiError | null {
  if (sistol <= 0) return { field: 'tdSistol', message: 'Tekanan darah sistolik wajib diisi' };
  if (diastol <= 0) return { field: 'tdDiastol', message: 'Tekanan darah diastolik wajib diisi' };
  if (sistol < 60 || sistol > 300) return { field: 'tdSistol', message: 'Tekanan darah sistolik tidak wajar' };
  if (diastol < 30 || diastol > 200) return { field: 'tdDiastol', message: 'Tekanan darah diastolik tidak wajar' };
  if (diastol >= sistol) return { field: 'tdDiastol', message: 'Diastolik harus lebih rendah dari sistolik' };
  return null;
}

export function sanitasiJenisKelamin(jk: string): 'L' | 'P' {
  const clean = jk.replace(/[^LP]/g, '').trim().toUpperCase();
  return clean as 'L' | 'P';
}

export function formatTanggalDDMMYYYY(tanggal: string): Date | null {
  const clean = tanggal.trim();
  if (!clean) return null;

  let day: number, month: number, year: number;

  if (/^\d{4}-\d{2}-\d{2}$/.test(clean)) {
    [year, month, day] = clean.split('-').map(Number);
  } else {
    const separator = clean.includes('/') ? '/' : clean.includes('-') ? '-' : clean.includes('.') ? '.' : null;
    if (!separator) return null;

    const parts = clean.split(separator).map((part) => part.trim());
    if (parts.length !== 3) return null;
    [day, month, year] = parts.map(Number);
  }

  if (!day || !month || !year) return null;
  if (month < 1 || month > 12) return null;
  if (day < 1 || day > 31) return null;

  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (parsed.getUTCFullYear() !== year || parsed.getUTCMonth() !== month - 1 || parsed.getUTCDate() !== day) return null;
  return parsed;
}

export function parseTanggalToISO(tanggal: string): string | null {
  const date = formatTanggalDDMMYYYY(tanggal);
  if (!date) return null;
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}