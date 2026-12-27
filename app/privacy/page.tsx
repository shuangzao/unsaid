import type { Metadata } from 'next'
import LegalPage from '../../src/presentation/components/LegalPage'

export const metadata: Metadata = {
  title: 'Kebijakan Privasi — Unsaid',
  description: 'Kebijakan privasi Unsaid: data yang dikumpulkan, tujuan, dan hak pengguna.',
}

export default function Page() {
  return (
    <LegalPage
      title="Kebijakan Privasi"
      updated="27 Desember 2026"
      intro="Unsaid (unsaid.invitnesia.com) adalah papan pengakuan anonim. Kebijakan ini menjelaskan data yang kami kumpulkan, mengapa, dan pilihanmu. English summary: Unsaid is an anonymous confession board. We collect only the content you submit and a pseudonymous device identifier needed to run moderation, reactions, and abuse prevention. We do not sell personal data."
      sections={[
        {
          heading: 'Data yang kami kumpulkan',
          body: [
            'Konten yang kamu kirim: teks pengakuan dan komentar, kategori, warna kartu, nama samaran (alias) bila kamu isi, kampus bila kamu pilih, hashtag, dan username Instagram yang kamu sebut secara sukarela di editor.',
            'Pengenal perangkat samaran: sidik jari perangkat (fingerprint) yang di-hash di server untuk mengenali satu HP satu ID akun tanpa login, menegakkan batas anti-spam, satu reaksi per pengguna, laporan, dan kepemilikan pengakuanmu. Kami tidak mengumpulkan nama asli, alamat email, atau kata sandi untuk memakai papan.',
            'Interaksi: reaksi, komentar, laporan, dan token notifikasi push (Firebase) bila kamu mengaktifkan notifikasi. Data teknis dasar seperti waktu pengiriman disimpan untuk moderasi dan keamanan.',
          ],
        },
        {
          heading: 'Cara kami memakai data',
          body: [
            'Menampilkan pengakuan yang lolos moderasi di papan, menjalankan reaksi dan komentar, mencegah spam dan penyalahgunaan, meninjau laporan, dan mengirim notifikasi yang kamu aktifkan.',
            'Moderasi: teks pengakuan dan komentar dinilai filter lokal dan layanan AI moderasi sebelum tampil. Yang meragukan ditahan di antrean dan tidak ditampilkan maupun diposting ke Instagram.',
            'Instagram: bila kamu menekan “Posting ke IG” pada pengakuanmu sendiri yang sudah tampil, kartu gambar dan caption (termasuk hashtag dan mention yang kamu tulis) diposting ke akun Instagram resmi Unsaid @unsaid.official.menfess melalui API resmi Meta. Saran hashtag/mention di editor berasal dari data Unsaid dan layanan saran kata; kami tidak mengakses akun Instagram pribadimu.',
          ],
        },
        {
          heading: 'Berbagi data',
          body: [
            'Kami tidak menjual data pribadi. Data diproses oleh penyedia infrastruktur yang kami pakai untuk menjalankan layanan: Cloudflare (hosting), Neon (database), Firebase (notifikasi), layanan AI moderasi, dan Meta (posting Instagram atas tindakanmu). Konten yang tampil di papan bersifat publik; jangan tulis data pribadi siapa pun di pengakuan.',
          ],
        },
        {
          heading: 'Penyimpanan dan penghapusan',
          body: [
            'Pengakuan dan komentar disimpan selama tampil di papan atau sampai kamu menghapusnya. Kamu bisa menghapus pengakuan dan komentarmu sendiri dari halaman Saya. Instruksi lengkap ada di halaman Penghapusan Data (/data-deletion).',
          ],
        },
        {
          heading: 'Hak dan kontak',
          body: [
            'Kamu dapat meminta akses, koreksi, atau penghapusan data yang terkait perangkatmu melalui email dadananarky123@gmail.com. Sertakan kode pemulihan atau tautan pengakuan agar kami dapat memverifikasi kepemilikan tanpa meminta identitas asli.',
            'Kebijakan ini dapat berubah; versi terbaru selalu ada di halaman ini dengan tanggal pembaruan.',
          ],
        },
      ]}
    />
  )
}
