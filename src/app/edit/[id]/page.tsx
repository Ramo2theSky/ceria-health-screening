'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { hitungUsia, klasifikasiIMT, klasifikasiTD, klasifikasiGulaDarah, butuhKlasifikasiGulaDarah, klasifikasiKolesterol, klasifikasiLP, statusKeseluruhan, type JenisGulaDarah } from '@/lib/klasifikasi';
import { supabase } from '@/lib/supabase';
import { isSuperAdmin, getCurrentPosyanduId, getPosyanduList, getPosyanduName, type Posyandu } from '@/lib/posyandu';
import { formatTanggal } from '@/lib/formatters';
import { logActivity } from '@/lib/activity-log';
import AppShell from '@/components/AppShell';

interface Pemeriksaan {
  id: string;
  nik: string;
  nama_lengkap: string | null;
  tanggal_lahir: string;
  jenis_kelamin: 'L' | 'P';
  no_telepon: string | null;
  alamat: string | null;
  berat_badan: number;
  tinggi_badan: number;
  lingkar_pinggang: number;
  td_sistol: number;
  td_diastol: number;
  gds: number;
  jenis_gula_darah: JenisGulaDarah;
  kolesterol_total: number | null;
  tanggal_periksa: string;
  posyandu_id: string | null;
}

export default function EditPage() {
  const router = useRouter();
  const params = useParams();
  const id = params.id as string;

  const [data, setData] = useState<Pemeriksaan | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Editable fields
  const [namaLengkap, setNamaLengkap] = useState('');
  const [noHP, setNoHP] = useState('');
  const [alamat, setAlamat] = useState('');
  const [beratBadan, setBeratBadan] = useState('');
  const [tinggiBadan, setTinggiBadan] = useState('');
  const [lingkarPinggang, setLingkarPinggang] = useState('');
  const [tdSistol, setTdSistol] = useState('');
  const [tdDiastol, setTdDiastol] = useState('');
  const [gds, setGds] = useState('');
  const [jenisGulaDarah, setJenisGulaDarah] = useState<JenisGulaDarah | ''>('');
  const [kolesterol, setKolesterol] = useState('');
  const [tanggalPeriksa, setTanggalPeriksa] = useState('');

  // Posyandu state
  const [isAdmin, setIsAdmin] = useState(false);
  const [posyanduList, setPosyanduList] = useState<Posyandu[]>([]);
  const [selectedPosyanduId, setSelectedPosyanduId] = useState<string>('');
  const [canEdit, setCanEdit] = useState(false);
  const [posyanduName, setPosyanduName] = useState<string>('-');

  useEffect(() => {
    async function load() {
      const { data: result, error } = await supabase
        .from('pemeriksaan')
        .select('*')
        .eq('id', id)
        .is('dihapus_pada', null)
        .single();

      if (error || !result) {
        alert('Data tidak ditemukan');
        router.push('/daftar');
        return;
      }

      const admin = await isSuperAdmin();
      setIsAdmin(admin);

      if (!admin) {
        const posId = await getCurrentPosyanduId();
        if (!result.posyandu_id || result.posyandu_id !== posId) {
          alert('Anda tidak memiliki akses untuk mengedit data ini');
          router.push('/daftar');
          return;
        }
        setCanEdit(true);
        if (result.posyandu_id) {
          const name = await getPosyanduName(result.posyandu_id);
          setPosyanduName(name);
        }
      } else {
        setCanEdit(true);
        const list = await getPosyanduList();
        setPosyanduList(list);
        setSelectedPosyanduId(result.posyandu_id || '');
        if (result.posyandu_id) {
          const name = await getPosyanduName(result.posyandu_id);
          setPosyanduName(name);
        }
      }

      setData(result);
      setNamaLengkap(result.nama_lengkap || '');
      setNoHP(result.no_telepon || '');
      setAlamat(result.alamat || '');
      setBeratBadan(String(result.berat_badan));
      setTinggiBadan(String(result.tinggi_badan));
      setLingkarPinggang(String(result.lingkar_pinggang));
      setTdSistol(String(result.td_sistol));
      setTdDiastol(String(result.td_diastol));
      setGds(String(result.gds));
      setJenisGulaDarah(result.jenis_gula_darah || 'sewaktu');
      setKolesterol(result.kolesterol_total !== null ? String(result.kolesterol_total) : '');
      setTanggalPeriksa(result.tanggal_periksa);

      setLoading(false);
    }
    load();
  }, [id, router]);

  const getHasil = useCallback(() => {
    const bb = parseFloat(beratBadan);
    const tb = parseFloat(tinggiBadan);
    const sistol = parseInt(tdSistol);
    const diastol = parseInt(tdDiastol);
    const gdsNum = parseInt(gds);
    const kol = kolesterol ? parseInt(kolesterol) : null;
    const lp = parseFloat(lingkarPinggang);

    if (isNaN(bb) || isNaN(tb) || isNaN(sistol) || isNaN(diastol) || isNaN(gdsNum) || isNaN(lp)) return null;

    const jenisGD = (jenisGulaDarah || 'sewaktu') as JenisGulaDarah;
    const hasilIMT = klasifikasiIMT(bb, tb);
    const hasilTD = klasifikasiTD(sistol, diastol);
    const hasilGDS = klasifikasiGulaDarah(gdsNum, jenisGD);
    const hasilKol = klasifikasiKolesterol(kol);
    const hasilLP = klasifikasiLP(lp, data?.jenis_kelamin || 'L');
    const keseluruhan = statusKeseluruhan([hasilIMT, hasilTD, hasilGDS, hasilKol, hasilLP]);

    return {
      imt: { ...hasilIMT, nilai: (bb / Math.pow(tb / 100, 2)).toFixed(1) },
      td: { ...hasilTD, nilai: `${sistol}/${diastol}` },
      gds: { ...hasilGDS, nilai: gdsNum.toString(), jenis: jenisGD },
      kolesterol: hasilKol ? { ...hasilKol, nilai: kol!.toString() } : null,
      lp: { ...hasilLP, nilai: lp.toString() },
      keseluruhan,
    };
  }, [beratBadan, tinggiBadan, tdSistol, tdDiastol, gds, kolesterol, lingkarPinggang, jenisGulaDarah, data]);

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};
    const bb = parseFloat(beratBadan);
    const tb = parseFloat(tinggiBadan);
    const lp = parseFloat(lingkarPinggang);
    const sistol = parseInt(tdSistol);
    const diastol = parseInt(tdDiastol);
    const gdsNum = parseInt(gds);
    const kol = kolesterol ? parseInt(kolesterol) : null;

    if (!namaLengkap.trim()) newErrors.namaLengkap = 'Nama lengkap wajib diisi';
    if (isNaN(bb) || bb < 10 || bb > 250) newErrors.beratBadan = 'Berat badan tidak wajar';
    if (isNaN(tb) || tb < 50 || tb > 220) newErrors.tinggiBadan = 'Tinggi badan tidak wajar';
    if (isNaN(lp) || lp < 30 || lp > 200) newErrors.lingkarPinggang = 'Lingkar pinggang tidak wajar';
    if (isNaN(sistol) || sistol < 60 || sistol > 300) newErrors.tdSistol = 'Tekanan darah sistolik tidak wajar';
    if (isNaN(diastol) || diastol < 30 || diastol > 200) newErrors.tdDiastol = 'Tekanan darah diastolik tidak wajar';
    if (!isNaN(sistol) && !isNaN(diastol) && sistol >= 60 && diastol >= 30 && diastol >= sistol) newErrors.tdDiastol = 'Diastolik harus lebih rendah dari sistolik';
    if (isNaN(gdsNum) || gdsNum < 40 || gdsNum > 600) newErrors.gds = 'GDS tidak wajar';
    if (!isNaN(gdsNum) && gdsNum >= 40 && gdsNum <= 600 && butuhKlasifikasiGulaDarah(gdsNum) && !jenisGulaDarah) {
      newErrors.gds = 'Pilih jenis gula darah (Puasa/Sewaktu)';
    }
    if (kol !== null && (isNaN(kol) || kol < 50 || kol > 500)) newErrors.kolesterol = 'Kolesterol tidak wajar';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) return;
    setSaving(true);
    try {
      const { data: authData, error: authError } = await supabase.auth.getUser();
      if (authError || !authData.user) {
        alert('Sesi login tidak valid. Silakan login ulang.');
        router.push('/login');
        return;
      }

      const updates: Record<string, string | number | null> = {
        nama_lengkap: namaLengkap.toUpperCase() || null,
        no_telepon: noHP || null,
        alamat: alamat.toUpperCase() || null,
        berat_badan: parseFloat(beratBadan),
        tinggi_badan: parseFloat(tinggiBadan),
        lingkar_pinggang: parseFloat(lingkarPinggang),
        td_sistol: parseInt(tdSistol),
        td_diastol: parseInt(tdDiastol),
        gds: parseInt(gds),
        jenis_gula_darah: (jenisGulaDarah || 'sewaktu') as JenisGulaDarah,
        kolesterol_total: kolesterol ? parseInt(kolesterol) : null,
        tanggal_periksa: tanggalPeriksa,
        catatan: getHasil()?.keseluruhan || null,
      };

      if (isAdmin) {
        updates.posyandu_id = selectedPosyanduId || null;
      }

      const { error } = await supabase
        .from('pemeriksaan')
        .update(updates)
        .eq('id', id);

      if (error) throw error;

      logActivity('update', data!.nik, `Data warga ${data!.nik} diperbarui`);
      alert('Data berhasil diperbarui!');
      router.push('/daftar');
    } catch (err) {
      const message = err instanceof Error ? err.message : JSON.stringify(err);
      alert(`Gagal menyimpan: ${message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <AppShell>
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-[var(--color-tinta-lembut)]">Memuat data...</p>
        </div>
      </AppShell>
    );
  }

  if (!data) return null;

  const usia = hitungUsia(data.tanggal_lahir, new Date());
  const imt = (parseFloat(beratBadan) / Math.pow(parseFloat(tinggiBadan) / 100, 2)).toFixed(1);

  return (
    <AppShell>
      <div className="bg-[var(--color-kertas)] min-h-[calc(100vh-52px)] md:min-h-screen">
        <main className="px-4 py-6 pb-20 max-w-lg mx-auto">
          <div className="mb-6">
            <h1 className="text-xl font-bold text-[var(--color-tinta)]">Edit Data Warga</h1>
            <p className="text-xs text-[var(--color-tinta-lembut)] mt-1">
              NIK: {data.nik} · Usia {usia} tahun
            </p>
          </div>

          {/* Identitas — read-only */}
          <div className="bg-white rounded-2xl border border-[var(--color-garis)] p-4 mb-4 space-y-3">
            <p className="text-xs font-semibold text-[var(--color-tinta-lembut)] uppercase tracking-wide">Identitas (tidak bisa diubah)</p>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p className="text-[var(--color-tinta-lembut)] text-xs">NIK</p>
                <p className="font-mono font-bold text-[var(--color-tinta)]">{data.nik}</p>
              </div>
              <div>
                <p className="text-[var(--color-tinta-lembut)] text-xs">Tanggal Lahir</p>
                <p className="font-bold text-[var(--color-tinta)]">{formatTanggal(data.tanggal_lahir)}</p>
              </div>
              <div>
                <p className="text-[var(--color-tinta-lembut)] text-xs">Jenis Kelamin</p>
                <p className="font-bold text-[var(--color-tinta)]">{data.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan'}</p>
              </div>
              <div>
                <p className="text-[var(--color-tinta-lembut)] text-xs">Posyandu</p>
                <p className="font-bold text-[var(--color-tinta)]">
                  {posyanduName}
                </p>
              </div>
            </div>
          </div>

          {/* Identitas — editable */}
          <div className="bg-white rounded-2xl border border-[var(--color-garis)] p-4 mb-4 space-y-3">
            <p className="text-xs font-semibold text-[var(--color-tinta-lembut)] uppercase tracking-wide">Data Diri</p>
            <EditField label="Nama Lengkap" value={namaLengkap} onChange={(v) => setNamaLengkap(v.toUpperCase())} error={errors.namaLengkap} />
            <EditField label="No. HP" value={noHP} onChange={setNoHP} inputMode="numeric" />
            <div>
              <label className="block text-xs font-semibold text-[var(--color-tinta-lembut)] mb-1.5 ml-1">Alamat</label>
              <textarea
                value={alamat}
                onChange={(e) => setAlamat(e.target.value.toUpperCase())}
                rows={2}
                className="w-full px-4 py-3 bg-white border border-[var(--color-garis)] rounded-xl text-sm text-[var(--color-tinta)] focus:outline-none focus:border-[var(--color-hutan)] focus:ring-2 focus:ring-[var(--color-hutan)]/10 transition-all resize-none"
              />
            </div>
          </div>

          {/* Pengukuran */}
          <div className="bg-white rounded-2xl border border-[var(--color-garis)] p-4 mb-4 space-y-3">
            <p className="text-xs font-semibold text-[var(--color-tinta-lembut)] uppercase tracking-wide">Pengukuran</p>
            <EditField label="Tanggal Periksa" type="date" value={tanggalPeriksa} onChange={setTanggalPeriksa} />
            <div className="grid grid-cols-2 gap-3">
              <EditField label="Berat Badan" hint="kg" type="number" value={beratBadan} onChange={setBeratBadan} error={errors.beratBadan} inputMode="decimal" />
              <EditField label="Tinggi Badan" hint="cm" type="number" value={tinggiBadan} onChange={setTinggiBadan} error={errors.tinggiBadan} inputMode="decimal" />
            </div>

            {/* IMT badge */}
            {parseFloat(beratBadan) > 0 && parseFloat(tinggiBadan) > 0 && (
              <div className="px-4 py-3 rounded-xl text-sm bg-[var(--color-kertas-dalam)]">
                <span className="font-semibold">IMT: {imt}</span>
              </div>
            )}

            <EditField label="Lingkar Pinggang" hint="cm" type="number" value={lingkarPinggang} onChange={setLingkarPinggang} error={errors.lingkarPinggang} inputMode="decimal" />
            <div className="grid grid-cols-2 gap-3">
              <EditField label="TD Sistolik" hint="mmHg" type="number" value={tdSistol} onChange={setTdSistol} error={errors.tdSistol} inputMode="numeric" />
              <EditField label="TD Diastolik" hint="mmHg" type="number" value={tdDiastol} onChange={setTdDiastol} error={errors.tdDiastol} inputMode="numeric" />
            </div>
            <EditField label="Gula Darah (GDS/GDP)" hint="mg/dL" type="number" value={gds} onChange={(v) => {
              setGds(v);
              const gdsNum = parseInt(v);
              if (!isNaN(gdsNum) && butuhKlasifikasiGulaDarah(gdsNum)) {
                setJenisGulaDarah('');
              } else {
                setJenisGulaDarah('sewaktu');
              }
            }} error={errors.gds} inputMode="numeric" />

            {gds && butuhKlasifikasiGulaDarah(parseInt(gds)) && (
              <div className="flex gap-2">
                <button type="button" onClick={() => setJenisGulaDarah('puasa')} className={`flex-1 py-2.5 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${jenisGulaDarah === 'puasa' ? 'border-[var(--color-hutan)] bg-[var(--color-hutan)] text-white' : 'border-[var(--color-garis)] bg-white text-[var(--color-tinta)] hover:border-[var(--color-hutan)]'}`}>Puasa (GDP)</button>
                <button type="button" onClick={() => setJenisGulaDarah('sewaktu')} className={`flex-1 py-2.5 px-3 rounded-xl border-2 text-sm font-semibold transition-all ${jenisGulaDarah === 'sewaktu' ? 'border-[var(--color-hutan)] bg-[var(--color-hutan)] text-white' : 'border-[var(--color-garis)] bg-white text-[var(--color-tinta)] hover:border-[var(--color-hutan)]'}`}>Sewaktu (GDS)</button>
              </div>
            )}

            <EditField label="Kolesterol Total" hint="mg/dL · Opsional" type="number" value={kolesterol} onChange={setKolesterol} error={errors.kolesterol} inputMode="numeric" />

            {/* Posyandu Selector (Super Admin only) */}
            {isAdmin && posyanduList.length > 0 && (
              <div>
                <label className="block text-xs font-semibold text-[var(--color-tinta-lembut)] mb-1.5 ml-1">Posyandu</label>
                <select
                  value={selectedPosyanduId}
                  onChange={(e) => setSelectedPosyanduId(e.target.value)}
                  className="w-full px-4 py-3 bg-white border border-[var(--color-garis)] rounded-xl text-sm text-[var(--color-tinta)] focus:outline-none focus:border-[var(--color-hutan)] focus:ring-2 focus:ring-[var(--color-hutan)]/10 transition-all"
                >
                  {posyanduList.map((p) => (
                    <option key={p.id} value={p.id}>{p.nama}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* Nav buttons */}
          <div className="flex gap-3">
            <button
              onClick={() => router.push('/daftar')}
              className="flex-1 py-3.5 rounded-xl border border-[var(--color-garis)] text-[var(--color-tinta)] font-semibold text-sm hover:bg-white transition-colors"
            >
              Batal
            </button>
            <button
              onClick={handleSave}
              disabled={saving || !canEdit}
              className="flex-1 py-3.5 rounded-xl bg-[var(--color-padi)] text-white font-semibold text-sm hover:brightness-110 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {saving ? 'Menyimpan...' : 'Simpan Perubahan'}
              {!saving && (
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M5 12l5 5L20 7"/></svg>
              )}
            </button>
          </div>
        </main>
      </div>
    </AppShell>
  );
}

function EditField({
  label,
  hint,
  type = 'text',
  value,
  onChange,
  error,
  inputMode,
}: {
  label: string;
  hint?: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  error?: string;
  inputMode?: React.InputHTMLAttributes<HTMLInputElement>['inputMode'];
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-[var(--color-tinta-lembut)] mb-1.5 ml-1">{label}</label>
      <input
        type={type}
        inputMode={inputMode}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={hint}
        className={`w-full px-4 py-3 bg-white border rounded-xl text-sm text-[var(--color-tinta)] placeholder:text-[var(--color-tinta-lembut)]/50 focus:outline-none focus:border-[var(--color-hutan)] focus:ring-2 focus:ring-[var(--color-hutan)]/10 transition-all ${
          error ? 'border-[var(--color-merah-risiko)]' : 'border-[var(--color-garis)]'
        }`}
      />
      {error && <p className="text-[var(--color-merah-risiko)] text-xs mt-1 ml-1">{error}</p>}
    </div>
  );
}
