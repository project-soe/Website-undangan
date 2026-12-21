export type SectionField = {
  key: string;
  label: string;
  kind?: "text" | "textarea" | "url";
  placeholder?: string;
};

export type SectionDefinition = {
  type: string;
  label: string;
  description: string;
  fields: SectionField[];
  defaults: Record<string, string>;
};

export const SECTION_DEFINITIONS: SectionDefinition[] = [
  {
    type: "hero",
    label: "Sampul / Hero",
    description: "Bagian pembuka yang tampil paling atas.",
    fields: [
      { key: "eyebrow", label: "Teks kecil", placeholder: "The Wedding Of" },
      { key: "title", label: "Judul utama", placeholder: "Andi & Sinta" },
      { key: "subtitle", label: "Subjudul", placeholder: "Dua hati, satu cerita", kind: "textarea" },
      { key: "image_url", label: "URL gambar sampul", kind: "url", placeholder: "https://..." },
      { key: "button_label", label: "Teks tombol", placeholder: "Buka Undangan" },
    ],
    defaults: { eyebrow: "The Wedding Of", title: "Nama Acara", subtitle: "Kami mengundang Anda untuk hadir.", image_url: "", button_label: "Buka Undangan" },
  },
  {
    type: "introduction",
    label: "Pengantar",
    description: "Salam pembuka dan pengantar acara.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Assalamu’alaikum Warahmatullahi Wabarakatuh" },
      { key: "body", label: "Isi pengantar", kind: "textarea" },
    ],
    defaults: { heading: "Salam Pembuka", body: "Dengan penuh rasa syukur, kami mengundang Anda untuk hadir." },
  },
  {
    type: "quote",
    label: "Kutipan",
    description: "Kutipan, doa, atau pesan khusus.",
    fields: [
      { key: "quote", label: "Kutipan", kind: "textarea" },
      { key: "author", label: "Sumber / penulis" },
    ],
    defaults: { quote: "Cinta adalah perjalanan yang tumbuh dalam doa dan kebersamaan.", author: "" },
  },
  {
    type: "story",
    label: "Cerita",
    description: "Cerita perjalanan atau latar belakang acara.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Kisah Kami" },
      { key: "body", label: "Cerita", kind: "textarea" },
      { key: "date_label", label: "Tanggal / label waktu" },
    ],
    defaults: { heading: "Kisah Kami", body: "", date_label: "" },
  },
  {
    type: "gallery",
    label: "Galeri",
    description: "Judul dan pengantar galeri foto.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Galeri Kami" },
      { key: "description", label: "Deskripsi", kind: "textarea" },
    ],
    defaults: { heading: "Galeri", description: "Momen-momen istimewa." },
  },
  {
    type: "schedule",
    label: "Jadwal Acara",
    description: "Pengantar untuk daftar jadwal yang dikelola terpisah.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Rangkaian Acara" },
      { key: "description", label: "Deskripsi", kind: "textarea" },
    ],
    defaults: { heading: "Rangkaian Acara", description: "Berikut rangkaian acara kami." },
  },
  {
    type: "location",
    label: "Lokasi",
    description: "Pengantar lokasi acara. Alamat dan peta diatur pada jadwal.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Lokasi Acara" },
      { key: "description", label: "Deskripsi", kind: "textarea" },
    ],
    defaults: { heading: "Lokasi Acara", description: "Kami menantikan kehadiran Anda." },
  },
  {
    type: "rsvp",
    label: "Konfirmasi Kehadiran",
    description: "Pengantar formulir RSVP.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Konfirmasi Kehadiran" },
      { key: "description", label: "Deskripsi", kind: "textarea" },
      { key: "deadline", label: "Batas konfirmasi" },
    ],
    defaults: { heading: "Konfirmasi Kehadiran", description: "Mohon konfirmasi kehadiran Anda.", deadline: "" },
  },
  {
    type: "wishes",
    label: "Ucapan",
    description: "Pengantar kolom doa dan ucapan.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Ucapan & Doa" },
      { key: "description", label: "Deskripsi", kind: "textarea" },
    ],
    defaults: { heading: "Ucapan & Doa", description: "Tinggalkan doa dan ucapan terbaik Anda." },
  },
  {
    type: "closing",
    label: "Penutup",
    description: "Pesan penutup undangan.",
    fields: [
      { key: "heading", label: "Judul", placeholder: "Terima Kasih" },
      { key: "message", label: "Pesan", kind: "textarea" },
      { key: "signature", label: "Nama keluarga / penyelenggara" },
    ],
    defaults: { heading: "Terima Kasih", message: "Merupakan kehormatan bagi kami atas kehadiran dan doa Anda.", signature: "Keluarga Besar" },
  },
];

export function getSectionDefinition(type: string) {
  return SECTION_DEFINITIONS.find((item) => item.type === type) ?? null;
}
