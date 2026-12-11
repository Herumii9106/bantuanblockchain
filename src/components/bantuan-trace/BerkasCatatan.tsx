import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { bukaBerkas, daftarBerkas, type BerkasTercatat } from "@/lib/solana/berkas";

const ukuranTeks = (b: number) => (b < 1024 ? `${b} B` : b < 1024 * 1024 ? `${(b / 1024).toFixed(1)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

// Tampil di baris catatan milik penyalur: nama berkas yang tersimpan dan tombol unduh (butuh tanda tangan Phantom).
export function BerkasCatatan({ address, code, versi }: { address: string; code: string; versi: number }) {
  const [daftar, setDaftar] = useState<BerkasTercatat[]>([]);
  const [pesan, setPesan] = useState("");
  const [sibuk, setSibuk] = useState(false);

  useEffect(() => {
    let batal = false;
    void daftarBerkas(code).then((d) => !batal && setDaftar(d));
    return () => {
      batal = true;
    };
  }, [code, versi]);

  if (daftar.length === 0) return null;

  async function unduh(hash: string) {
    setSibuk(true);
    setPesan("");
    const hasil = await bukaBerkas(address, code, hash);
    if (!hasil.ok) setPesan(hasil.pesan);
    setSibuk(false);
  }

  return (
    <div className="grid gap-1 text-xs text-muted-foreground">
      {daftar.map((b) => (
        <div key={b.hash} className="flex flex-wrap items-center gap-2">
          <span>Berkas tersimpan: <span className="font-medium text-foreground">{b.nama}</span> ({ukuranTeks(b.ukuran)})</span>
          <Button type="button" size="sm" variant="outline" disabled={sibuk} onClick={() => void unduh(b.hash)}>
            {sibuk ? "Menunggu Phantom…" : "Unduh berkas"}
          </Button>
        </div>
      ))}
      {pesan ? <p className="error-message" role="alert">{pesan}</p> : null}
    </div>
  );
}
