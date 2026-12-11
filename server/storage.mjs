// Penyimpanan berkas privat di Supabase Storage lewat REST. Kunci rahasia hanya ada di server/.env.
const enc = (path) => path.split("/").map(encodeURIComponent).join("/");

export function buatStorage({ url, key, bucket = "berkas-bantuan", fetchFn = fetch } = {}) {
  if (!url || !key) return null;
  const base = String(url).trim().replace(/\/+$/, "");
  const kepala = (extra = {}) => ({
    apikey: key,
    // Kunci lama (JWT, diawali eyJ) juga dikirim sebagai Bearer; kunci baru (sb_secret_) cukup lewat apikey.
    ...(key.startsWith("eyJ") ? { Authorization: `Bearer ${key}` } : {}),
    ...extra,
  });

  return {
    bucket,
    async simpan(path, bytes, tipe = "application/octet-stream") {
      const res = await fetchFn(`${base}/storage/v1/object/${bucket}/${enc(path)}`, {
        method: "POST",
        headers: kepala({ "Content-Type": tipe, "x-upsert": "false" }),
        body: bytes,
      });
      if (res.ok) return { baru: true };
      const teks = await res.text().catch(() => "");
      if (res.status === 409 || /duplicate|already exists/i.test(teks)) return { baru: false };
      throw new Error(`Supabase menolak unggahan (${res.status}): ${teks.slice(0, 140)}`);
    },
    async tautan(path, detik = 300) {
      const res = await fetchFn(`${base}/storage/v1/object/sign/${bucket}/${enc(path)}`, {
        method: "POST",
        headers: kepala({ "Content-Type": "application/json" }),
        body: JSON.stringify({ expiresIn: detik }),
      });
      if (!res.ok) throw new Error(`Supabase tidak membuat tautan (${res.status}).`);
      const data = await res.json();
      const rel = data.signedURL ?? data.signedUrl;
      if (!rel) throw new Error("Supabase tidak mengembalikan tautan.");
      return rel.startsWith("http") ? rel : `${base}/storage/v1${rel.startsWith("/") ? "" : "/"}${rel}`;
    },
  };
}
