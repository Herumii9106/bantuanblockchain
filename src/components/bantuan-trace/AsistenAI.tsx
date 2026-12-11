import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp, Bot, ChevronLeft, History, MessageSquarePlus, Trash2, X } from "lucide-react";

type Jejak = { tool: string; output: unknown };
type Pesan = { id: number; dari: "user" | "ai"; teks: string; jejak?: Jejak[]; galat?: boolean };
type Ringkas = { id: string; judul: string; diperbarui: number };

const MAKS = 500;
const SARAN = [
  "Cek BT-001, sudah dicatat belum?",
  "Berapa catatan yang sudah dibuat?",
  "Apa langkah penyalur?",
  "Apa arti hasil SESUAI?",
];

const waktu = (ms: number) =>
  new Date(ms).toLocaleString("id-ID", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

function Avatar() {
  return (
    <span className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
      <Bot aria-hidden="true" className="size-4" />
    </span>
  );
}

export function AsistenAI() {
  const [buka, setBuka] = useState(false);
  const [layar, setLayar] = useState<"chat" | "riwayat">("chat");
  const [daftar, setDaftar] = useState<Ringkas[]>([]);
  const [aktif, setAktif] = useState<string | null>(null);
  const [pesan, setPesan] = useState<Pesan[]>([]);
  const [isi, setIsi] = useState("");
  const [loading, setLoading] = useState(false);
  const akhir = useRef<HTMLDivElement>(null);
  const kolom = useRef<HTMLTextAreaElement>(null);
  const idBaru = useRef(-1);

  const muatDaftar = useCallback(async () => {
    try {
      const res = await fetch("/api/percakapan");
      if (res.ok) setDaftar(await res.json());
    } catch {
      /* server belum jalan: daftar kosong */
    }
  }, []);

  useEffect(() => {
    akhir.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [pesan, loading, layar]);

  useEffect(() => {
    if (!buka) return;
    void muatDaftar();
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setBuka(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [buka, muatDaftar]);

  useEffect(() => {
    if (layar === "chat" && buka) kolom.current?.focus();
  }, [layar, buka]);

  useEffect(() => {
    const el = kolom.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 96)}px`;
  }, [isi, buka, layar]);

  function baru() {
    setAktif(null);
    setPesan([]);
    setLayar("chat");
  }

  async function bukaPercakapan(id: string) {
    try {
      const res = await fetch(`/api/percakapan/${id}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setAktif(id);
      setPesan(data.pesan as Pesan[]);
      setLayar("chat");
    } catch {
      void muatDaftar();
    }
  }

  async function hapus(id: string) {
    if (!window.confirm("Hapus percakapan ini?")) return;
    try {
      await fetch(`/api/percakapan/${id}`, { method: "DELETE" });
    } catch {
      /* abaikan */
    }
    if (aktif === id) {
      setAktif(null);
      setPesan([]);
    }
    void muatDaftar();
  }

  async function kirim(teks?: string) {
    const p = (teks ?? isi).trim();
    if (!p || p.length > MAKS || loading) return;
    setIsi("");
    setPesan((m) => [...m, { id: idBaru.current--, dari: "user", teks: p }]);
    setLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pertanyaan: p, percakapan_id: aktif ?? undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error ?? "Server AI tidak merespons.");
      if (data.percakapan_id) setAktif(data.percakapan_id);
      setPesan((m) => [...m, { id: idBaru.current--, dari: "ai", teks: String(data.jawaban ?? ""), jejak: data.jejak }]);
      void muatDaftar();
    } catch (e) {
      const msg = e instanceof Error ? e.message : "";
      setPesan((m) => [
        ...m,
        {
          id: idBaru.current--,
          dari: "ai",
          galat: true,
          teks: msg && msg !== "Failed to fetch" ? msg : "Server AI belum jalan. Jalankan `npm run server` di terminal lain.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  if (!buka) {
    return (
      <button
        type="button"
        onClick={() => setBuka(true)}
        aria-label="Buka asisten AI"
        className="fixed bottom-5 right-5 z-50 grid size-14 place-items-center rounded-full bg-primary text-primary-foreground shadow-xl transition-transform hover:scale-105"
      >
        <Bot aria-hidden="true" className="size-6" />
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Asisten AI BantuanTrace"
      className="fixed bottom-5 right-5 z-50 flex h-[36rem] max-h-[calc(100vh-2.5rem)] w-[calc(100vw-2.5rem)] max-w-[24rem] flex-col overflow-hidden rounded-2xl border border-border bg-background shadow-2xl"
    >
      <header className="flex items-center gap-2 border-b border-border px-3 py-3">
        {layar === "riwayat" ? (
          <button type="button" onClick={() => setLayar("chat")} aria-label="Kembali ke chat" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted">
            <ChevronLeft aria-hidden="true" className="size-5" />
          </button>
        ) : (
          <button type="button" onClick={() => setLayar("riwayat")} aria-label="Riwayat percakapan" title="Riwayat" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted">
            <History aria-hidden="true" className="size-5" />
          </button>
        )}
        <div className="relative">
          <Avatar />
          <span className="absolute -bottom-0.5 -right-0.5 size-2.5 rounded-full border-2 border-background bg-green-500" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight">{layar === "riwayat" ? "Riwayat" : "Asisten BantuanTrace"}</p>
          <p className="text-xs text-muted-foreground">{layar === "riwayat" ? `${daftar.length} percakapan` : "AI · hanya membaca"}</p>
        </div>
        <button type="button" onClick={baru} aria-label="Percakapan baru" title="Percakapan baru" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
          <MessageSquarePlus aria-hidden="true" className="size-5" />
        </button>
        <button type="button" onClick={() => setBuka(false)} aria-label="Tutup" className="grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground">
          <X aria-hidden="true" className="size-5" />
        </button>
      </header>

      {layar === "riwayat" ? (
        <ul className="flex-1 space-y-0.5 overflow-y-auto p-2">
          {daftar.length === 0 ? <li className="px-3 py-6 text-center text-sm text-muted-foreground">Belum ada percakapan.</li> : null}
          {daftar.map((r) => (
            <li key={r.id} className="group relative">
              <button
                type="button"
                onClick={() => void bukaPercakapan(r.id)}
                className={`w-full rounded-lg px-3 py-2.5 pr-10 text-left hover:bg-muted ${aktif === r.id ? "bg-muted" : ""}`}
              >
                <span className="block truncate text-sm">{r.judul}</span>
                <span className="block text-[11px] text-muted-foreground">{waktu(r.diperbarui)}</span>
              </button>
              <button
                type="button"
                onClick={() => void hapus(r.id)}
                aria-label={`Hapus percakapan ${r.judul}`}
                className="absolute right-1.5 top-2.5 rounded-md p-1.5 text-muted-foreground hover:text-destructive"
              >
                <Trash2 aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
            <div className="flex items-end gap-2">
              <Avatar />
              <div>
                <p className="mb-1 text-xs text-muted-foreground">
                  BantuanTrace AI <span className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium">Bot</span>
                </p>
                <div className="max-w-[16.5rem] rounded-2xl rounded-bl-sm bg-muted px-3 py-2 text-sm leading-6">
                  Halo! Saya bisa mengecek catatan bantuan di blockchain dan menjelaskan langkah tiap peran. Mau tanya apa?
                </div>
              </div>
            </div>

            {pesan.length === 0 ? (
              <div className="flex flex-wrap justify-end gap-2 pt-1">
                {SARAN.map((s) => (
                  <button key={s} type="button" onClick={() => void kirim(s)} className="rounded-full border border-primary px-3 py-1.5 text-xs text-primary hover:bg-primary hover:text-primary-foreground">
                    {s}
                  </button>
                ))}
              </div>
            ) : null}

            {pesan.map((m) =>
              m.dari === "user" ? (
                <div key={m.id} className="flex justify-end">
                  <div className="max-w-[80%] whitespace-pre-wrap rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm leading-6 text-primary-foreground">{m.teks}</div>
                </div>
              ) : (
                <div key={m.id} className="flex items-end gap-2">
                  <Avatar />
                  <div className="min-w-0 max-w-[80%]">
                    <div className={`whitespace-pre-wrap rounded-2xl rounded-bl-sm px-3 py-2 text-sm leading-6 ${m.galat ? "border border-destructive/40 text-destructive" : "bg-muted"}`}>
                      {m.teks}
                    </div>
                    {m.jejak && m.jejak.length > 0 ? (
                      <details className="mt-1 text-xs text-muted-foreground">
                        <summary className="cursor-pointer">Langkah yang dijalankan ({m.jejak.length})</summary>
                        <pre className="mt-1 overflow-x-auto rounded-md border border-border p-2 font-mono">{JSON.stringify(m.jejak, null, 2)}</pre>
                      </details>
                    ) : null}
                  </div>
                </div>
              ),
            )}

            {loading ? (
              <div className="flex items-end gap-2">
                <Avatar />
                <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-muted px-4 py-3" aria-label="AI sedang mengetik">
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.3s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground [animation-delay:-0.15s]" />
                  <span className="size-1.5 animate-bounce rounded-full bg-muted-foreground" />
                </div>
              </div>
            ) : null}
            <div ref={akhir} />
          </div>

          <form
            className="border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void kirim();
            }}
          >
            <div className="flex items-end gap-2 rounded-2xl border border-border px-3 py-2 focus-within:border-primary">
              <textarea
                ref={kolom}
                value={isi}
                maxLength={MAKS}
                rows={1}
                onChange={(e) => setIsi(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void kirim();
                  }
                }}
                aria-label="Pertanyaan"
                placeholder="Tulis pesan…"
                className="max-h-24 min-h-6 flex-1 resize-none bg-transparent text-sm leading-6 outline-none placeholder:text-muted-foreground"
              />
              <button
                type="submit"
                disabled={loading || !isi.trim()}
                aria-label="Kirim"
                className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground transition-opacity disabled:opacity-30"
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
            </div>
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              Ditenagai Groq · AI bisa keliru, cek ulang di Explorer · Jangan kirim data pribadi
            </p>
          </form>
        </>
      )}
    </div>
  );
}
