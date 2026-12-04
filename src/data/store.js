// PENYIMPANAN SEMENTARA (di memori). Hilang saat server restart.
// TODO: ganti dengan database (Neon/PostgreSQL) saat skema tabel sudah disepakati.
export const contents = new Map();

// Metadata unggahan (durasi) per fileKey. Dipakai agar layanan AI punya batas durasi klip.
export const uploadMeta = new Map();

export const settings = {
  logoKey: null,
  slogan: '',
  tone: '',
};

let counter = 0;
export function nextId() {
  counter += 1;
  return `cnt_${Date.now().toString(36)}_${counter}`;
}
