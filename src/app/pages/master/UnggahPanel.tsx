import { useRef, useState } from "react";
import { Download, FileSpreadsheet, KeyRound, Upload, X } from "lucide-react";
import * as XLSX from "xlsx";
import { toast } from "sonner";
import { berkasKeBase64 } from "@/app/api/klien";
import { HEADER_UNGGAH_KARYAWAN, unggahMaster, type HasilUnggah } from "@/app/api/master";
import { cn } from "@/app/utils/cn";
import UnggahHasil from "@/app/pages/master/UnggahHasil";

const MAKS_BYTE = 4 * 1024 * 1024;

/** Unduh template format 12 kolom; kolom REG NO & ID KARYAWAN bertipe teks agar nol di depan tidak hilang. */
function unduhTemplate() {
  const contoh = [
    "1",
    "05194",
    "05194",
    "ANIS SANDI",
    "PT RSUP (Industry)",
    "HRF",
    "HRF",
    "HR STRATEGIC",
    "HR STRATEGIC SPECIALIST",
    "CIS2",
    "CIS2-1",
    "KOMITE",
  ];
  const ws = XLSX.utils.aoa_to_sheet([[...HEADER_UNGGAH_KARYAWAN], contoh]);
  for (let r = 1; r <= 200; r += 1) {
    for (const c of [1, 2]) {
      const ref = XLSX.utils.encode_cell({ r, c });
      ws[ref] = { ...(ws[ref] ?? { v: "" }), t: "s", z: "@" };
    }
  }
  ws["!ref"] = XLSX.utils.encode_range({
    s: { r: 0, c: 0 },
    e: { r: 200, c: HEADER_UNGGAH_KARYAWAN.length - 1 },
  });
  ws["!cols"] = HEADER_UNGGAH_KARYAWAN.map((h) => ({ wch: Math.max(8, h.length + 4) }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Sheet1");
  XLSX.writeFile(wb, "Format_Upload Data Karyawan_Santan.xlsx");
}

/**
 * Panel unggah Master Karyawan (FR-MK-001…004, PR-201).
 * Berkas dibaca di peramban → base64 → `master?action=unggah` (format 12 kolom).
 */
export default function UnggahPanel({
  onSelesai,
  onTutup,
}: {
  onSelesai: () => void;
  onTutup: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [berkas, setBerkas] = useState<File | null>(null);
  const [memproses, setMemproses] = useState(false);
  const [galat, setGalat] = useState("");
  const [hasil, setHasil] = useState<HasilUnggah | null>(null);

  const pilihBerkas = (f: File | null) => {
    setHasil(null);
    setGalat("");
    if (!f) {
      setBerkas(null);
      return;
    }
    const nama = f.name.toLowerCase();
    if (!nama.endsWith(".xlsx") && !nama.endsWith(".xls") && !nama.endsWith(".csv")) {
      setBerkas(null);
      setGalat("Berkas harus .xlsx / .xls / .csv");
      return;
    }
    if (f.size > MAKS_BYTE) {
      setBerkas(null);
      setGalat("Ukuran berkas melebihi 4 MB (batas payload server).");
      return;
    }
    setBerkas(f);
  };

  const kirim = async () => {
    if (!berkas) {
      setGalat("Pilih berkas terlebih dahulu.");
      return;
    }
    setGalat("");
    setHasil(null);
    setMemproses(true);
    try {
      const base64 = await berkasKeBase64(berkas);
      const res = await unggahMaster(berkas.name, base64);
      if (res.ok) {
        setHasil(res.data);
        toast.success(
          `Unggah selesai: ${res.data.jumlah_diterima} diterima, ${res.data.jumlah_ditolak} ditolak`,
        );
        onSelesai();
      } else if (res.offline) {
        setGalat("Server /api belum aktif — unggah master hanya tersedia saat /api berjalan.");
      } else {
        setGalat(`${res.kode}: ${res.pesan}`);
      }
    } catch (e) {
      setGalat(e instanceof Error ? e.message : "Gagal membaca berkas");
    } finally {
      setMemproses(false);
    }
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-start justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-[#1A284F]">
            <Upload className="h-4 w-4" />
            Unggah Master Karyawan (12 kolom)
          </h2>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Header baris pertama: {HEADER_UNGGAH_KARYAWAN.join(" · ")}. Wajib diisi: ID KARYAWAN,
            NAMA, UNIT USAHA, DIVISI, DEPARTEMEN, PERAN, KODE, ROLE. Baris gagal tidak membatalkan
            baris lain.
          </p>
          <p className="mt-1.5 flex items-start gap-1.5 text-[11px] text-[#1E4E8C]">
            <KeyRound className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            <span>
              ID KARYAWAN adalah kode unik sekaligus kredensial login — format kolom sebagai{" "}
              <strong>Teks</strong> agar nol di depan (mis. 05194) tidak hilang. KODE harus sesuai
              PERAN (mis. CIS2-1 untuk CIS2). ROLE menentukan hak akses aplikasi; pisahkan dengan
              koma bila lebih dari satu.
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={onTutup}
          aria-label="Tutup panel unggah"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-[#F4F6FC] hover:text-[#1A284F]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <input
          ref={inputRef}
          type="file"
          accept=".xlsx,.xls,.csv"
          className="hidden"
          onChange={(e) => pilihBerkas(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          onClick={unduhTemplate}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-[#1E4E8C] transition-colors hover:bg-[#EAF2FB]"
        >
          <Download className="h-4 w-4" />
          Unduh format
        </button>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-[#F4F6FC] hover:text-[#1A284F]"
        >
          <FileSpreadsheet className="h-4 w-4" />
          Pilih berkas
        </button>
        <span className="text-xs text-slate-500">
          {berkas ? `${berkas.name} (${Math.round(berkas.size / 1024)} KB)` : "Belum ada berkas"}
        </span>
        <button
          type="button"
          onClick={kirim}
          disabled={memproses || !berkas}
          className={cn(
            "ml-auto flex items-center gap-2 rounded-xl bg-[#1A284F] px-3.5 py-2 text-xs font-semibold text-white transition-colors",
            memproses || !berkas ? "cursor-not-allowed opacity-50" : "hover:bg-[#131d3b]",
          )}
        >
          <Upload className="h-3.5 w-3.5" />
          {memproses ? "Memproses…" : "Unggah"}
        </button>
      </div>

      {galat && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-800">
          {galat}
        </div>
      )}

      {hasil && <UnggahHasil hasil={hasil} />}
    </div>
  );
}
