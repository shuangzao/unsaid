import type { Metadata } from 'next'
import LegalPage from '../../src/presentation/components/LegalPage'

export const metadata: Metadata = {
  title: 'Syarat Layanan — Unsaid',
  description: 'Syarat layanan Unsaid: aturan pakai papan pengakuan anonim.',
}

export default function Page() {
  return (
    <LegalPage
      title="Syarat Layanan"
      updated="27 Desember 2026"
      intro="Dengan memakai Unsaid (unsaid.invitnesia.com), kamu menyetujui syarat ini. English summary: by using Unsaid you agree to post lawfully, accept moderation, and understand approved confessions are public and may be posted to the official Unsaid Instagram account at your request."
      sections={[
        {
          heading: 'Layanan',
          body: [
            'Unsaid adalah papan pengakuan anonim untuk kampus dan umum. Kamu dapat menulis pengakuan, memberi reaksi, berkomentar, membagikan kartu gambar, dan meminta pengakuanmu sendiri diposting ke akun Instagram resmi Unsaid @unsaid.official.menfess. Layanan disediakan apa adanya dan dapat berubah atau berhenti sewaktu-waktu.',
          ],
        },
        {
          heading: 'Konten yang dilarang',
          body: [
            'Dilarang dan akan ditahan atau ditolak moderasi: ujaran kebencian berbasis suku, agama, ras, antargolongan, atau identitas; ancaman kekerasan; pelecehan dan perundungan terarah; menyebar data pribadi orang lain (doxing); fitnah dan tuduhan menyebut nama orang; konten seksual melibatkan anak; dorongan bunuh diri atau menyakiti diri; penipuan; spam; promosi judi online dalam pola apa pun; dan ajakan melakukan tindak kriminal. Layanan ini taat hukum Indonesia, termasuk UU ITE dan perlindungan data pribadi.',
            'Kamu bertanggung jawab atas konten yang kamu kirim. Jangan menulis nama lengkap, alamat, nomor telepon, atau data pribadi siapa pun.',
          ],
        },
        {
          heading: 'Moderasi',
          body: [
            'Pengakuan dan komentar dinilai filter lokal dan AI moderasi sebelum tampil. Yang meragukan masuk antrean, tidak tampil, dan tidak diposting ke Instagram. Alasan penahanan atau penolakan ditampilkan di halaman Saya. Kartu yang dilaporkan tiga perangkat berbeda otomatis disembunyikan dan ditinjau. Kami dapat menyembunyikan atau menghapus konten dan membatasi perangkat yang melanggar.',
          ],
        },
        {
          heading: 'Kontenmu dan Instagram',
          body: [
            'Kamu tetap pemilik kontenmu. Dengan mengirim pengakuan, kamu memberi Unsaid izin menampilkan, membagikan sebagai kartu gambar, dan — hanya bila kamu menekan “Posting ke IG” — mempostingnya ke akun Instagram resmi Unsaid melalui API resmi Meta, termasuk hashtag dan mention yang kamu tulis. Pengakuan yang tampil bersifat publik; orang lain dapat membagikannya.',
          ],
        },
        {
          heading: 'Batasan dan hukum',
          body: [
            'Kami berupaya menjaga papan aman, tetapi tidak menjamin layanan bebas gangguan atau semua konten pantas. Sejauh diizinkan hukum, Unsaid tidak bertanggung jawab atas kerugian tidak langsung dari pemakaian layanan. Syarat ini tunduk pada hukum Republik Indonesia.',
            'Pertanyaan: dadananarky123@gmail.com.',
          ],
        },
      ]}
    />
  )
}
