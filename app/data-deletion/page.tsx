import type { Metadata } from 'next'
import LegalPage from '../../src/presentation/components/LegalPage'

export const metadata: Metadata = {
  title: 'Penghapusan Data — Unsaid',
  description: 'Cara menghapus pengakuan, komentar, dan data perangkatmu di Unsaid.',
}

export default function Page() {
  return (
    <LegalPage
      title="Penghapusan Data"
      updated="27 Desember 2026"
      intro="Halaman ini menjelaskan cara menghapus datamu dari Unsaid (unsaid.invitnesia.com). English summary: delete your own confessions and comments in the app under Saya (Me), or email us with your recovery code or confession link and we will delete the associated data."
      sections={[
        {
          heading: 'Hapus sendiri di aplikasi',
          body: [
            'Buka halaman Saya (/me) di perangkat yang sama. Pada pengakuanmu, buka menu titik tiga lalu pilih Hapus dan konfirmasi. Komentarmu sendiri dapat dihapus dari ikon hapus pada komentar. Penghapusan berlaku segera: pengakuan hilang dari papan dan tidak lagi dapat dibagikan dari Unsaid.',
            'Satu HP satu ID akun: kepemilikan dikenali dari sidik jari perangkat. Bila kamu ganti HP atau browser, klaim akunmu dulu dengan kode pemulihan di halaman Saya, lalu hapus seperti di atas.',
          ],
        },
        {
          heading: 'Minta penghapusan lewat email',
          body: [
            'Kirim email ke dadananarky123@gmail.com dengan subjek “Hapus data Unsaid”. Sertakan salah satu bukti kepemilikan: kode pemulihanmu, atau tautan pengakuan (/confessions/...) beserta alias yang kamu pakai. Kami tidak meminta KTP atau identitas asli.',
            'Kami menghapus pengakuan, komentar, reaksi, dan pengenal perangkat yang terkait, lalu membalas konfirmasi. Permintaan diproses paling lambat 14 hari kerja, biasanya jauh lebih cepat.',
          ],
        },
        {
          heading: 'Postingan Instagram',
          body: [
            'Bila pengakuanmu pernah diposting ke @unsaid.official.menfess, sebutkan tautan postingannya dalam email yang sama dan kami menghapus postingan tersebut dari akun Instagram resmi Unsaid. Salinan yang sudah dibagikan pihak lain di luar kendali kami tidak dapat kami tarik.',
          ],
        },
        {
          heading: 'Data yang mungkin tertahan',
          body: [
            'Catatan moderasi minimal (alasan penolakan dan hitungan laporan) dapat disimpan terbatas untuk mencegah penyalahgunaan berulang, tanpa menampilkan kontenmu ke publik. Token notifikasi terhapus saat kamu menonaktifkan notifikasi atau meminta penghapusan.',
          ],
        },
      ]}
    />
  )
}
