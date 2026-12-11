#!/usr/bin/env python3
"""Menambahkan fitur simpan berkas ke src/components/bantuan-trace/OnChainWorkspace.tsx.
Jalankan dari folder proyek:  python3 tambah-berkas.py
Aman dijalankan ulang; berhenti tanpa mengubah apa pun bila ada bagian yang tidak cocok."""
import sys, pathlib

p = pathlib.Path("src/components/bantuan-trace/OnChainWorkspace.tsx")
s = p.read_text()
if "BerkasCatatan" in s:
    print("Sudah terpasang, tidak ada yang diubah."); sys.exit(0)

edit = [
 ('import { StatusBadge } from "@/components/bantuan-trace/StatusTimeline";',
  'import { BerkasCatatan } from "@/components/bantuan-trace/BerkasCatatan";\nimport { StatusBadge } from "@/components/bantuan-trace/StatusTimeline";'),
 ('import { explorerAddress, explorerTx } from "@/lib/solana/config";',
  'import { unggahBerkas } from "@/lib/solana/berkas";\nimport { explorerAddress, explorerTx } from "@/lib/solana/config";'),
 ('  const [formError, setFormError] = useState("");\n\n  function submit(event: FormEvent<HTMLFormElement>) {',
  '  const [formError, setFormError] = useState("");\n  const [infoBerkas, setInfoBerkas] = useState("");\n  const [versi, setVersi] = useState(0);\n\n  function submit(event: FormEvent<HTMLFormElement>) {'),
 ('    void run(() => txAjukan(address, wallet, file, all)).then(() => {',
  '    setInfoBerkas("");\n    void run(async () => {\n      const dibuat = await txAjukan(address, wallet, file, all);\n      const hasil = await unggahBerkas(address, dibuat.code, file);\n      setInfoBerkas(\n        hasil.ok\n          ? "Salinan berkas tersimpan privat di penyimpanan server."\n          : `Salinan berkas belum tersimpan: ${hasil.pesan} Catatan di blockchain tetap berhasil.`,\n      );\n      setVersi((n) => n + 1);\n      return dibuat;\n    }).then(() => {'),
 ('Berkas tidak diunggah. Hanya hash-nya yang dicatat.',
  'Hash dicatat di blockchain. Salinan berkas (opsional) disimpan privat di server, bukan di blockchain.'),
 ('          {formError ? <p className="error-message" role="alert">{formError}</p> : null}\n          <Button type="submit" size="lg" disabled={busy}>{busy ? "Menunggu Phantom…" : "Catat di blockchain"}</Button>',
  '          {formError ? <p className="error-message" role="alert">{formError}</p> : null}\n          {infoBerkas ? <p className="field-help" role="status">{infoBerkas}</p> : null}\n          <Button type="submit" size="lg" disabled={busy}>{busy ? "Menunggu Phantom…" : "Catat di blockchain"}</Button>'),
 ('              <RecordRow key={record.pda} record={record}>\n                {record.code ? (\n                  <>\n                    {canChangeStatus(record.status, AID_STATUS.DISETUJUI)',
  '              <RecordRow key={record.pda} record={record}>\n                {record.code ? (\n                  <>\n                    <BerkasCatatan address={address} code={record.code} versi={versi} />\n                    {canChangeStatus(record.status, AID_STATUS.DISETUJUI)'),
]
for lama, baru in edit:
    if s.count(lama) != 1:
        print("GAGAL: bagian ini tidak ditemukan persis satu kali:\n", lama[:90]); sys.exit(1)
    s = s.replace(lama, baru)
p.write_text(s)
print("Selesai: OnChainWorkspace.tsx diperbarui.")
