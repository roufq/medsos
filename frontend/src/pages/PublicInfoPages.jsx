import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Info, ShieldCheck, FileText, Megaphone, TrendingUp, Map, ExternalLink,
  CheckCircle2, Sparkles, Globe, Users, ShoppingBag, Play, Lock, Building2,
  BarChart3, Mail, ArrowRight, FileCode2, Send, Loader2
} from 'lucide-react';
import AppLayout from '../components/modern/AppLayout';
import { useLanguage } from '../context/LanguageContext';
import api from '../api/axios';
import { notify } from '../utils/feedback';

const FOOTER_LINKS = [
  { id: 'about', path: '/about', label: 'About Us', icon: Info },
  { id: 'advertise', path: '/advertise', label: 'Advertise', icon: Megaphone },
  { id: 'investor-relations', path: '/investor-relations', label: 'Investor Relations', icon: TrendingUp },
  { id: 'terms', path: '/terms', label: 'Terms & Conditions', icon: FileText },
  { id: 'privacy', path: '/privacy', label: 'Privacy Policy', icon: ShieldCheck },
  { id: 'sitemaps', path: '/sitemaps', label: 'Sitemaps Directory', icon: Map },
];

function PublicInfoNav({ current }) {
  const { t } = useLanguage();
  return (
    <nav aria-label={t('Navigasi informasi platform')} className="flex flex-wrap gap-2 mb-6 pb-4 border-b border-border-subtle/50">
      {FOOTER_LINKS.map(({ id, path, label, icon: Icon }) => {
        const active = current === id;
        return (
          <Link
            key={id}
            to={path}
            aria-current={active ? 'page' : undefined}
            className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-bold transition-all ${
              active
                ? 'bg-primary text-white shadow-xs'
                : 'bg-surface-container-low text-text-secondary hover:bg-surface-container hover:text-text-primary'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{t(label)}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function AboutPage() {
  const { t } = useLanguage();
  return (
    <AppLayout currentTab="about" wide>
      <div className="postter-page-panel space-y-8">
        <PublicInfoNav current="about" />
        <header className="space-y-3 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <Sparkles className="w-3.5 h-3.5" />
            {t('Tentang postter.us')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{t('Ruang Terbuka untuk Cerita, Visual, Video, dan Karya Komunitas')}</h1>
          <p className="text-sm sm:text-base text-text-secondary leading-relaxed">
            {t('postter.us adalah platform sosial modern yang menggabungkan feed komunitas, eksplorasi visual, streaming video & Shorts, serta katalog Shop dalam satu ekosistem yang cepat, transparan, dan mudah diakses siapa saja.')}
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            {
              icon: Globe,
              title: 'Akses Terbuka & Inklusif',
              desc: 'Pengunjung dapat langsung menikmati Beranda, Explore, Video, dan katalog produk Shop secara publik tanpa hambatan sebelum membuat akun.',
            },
            {
              icon: Play,
              title: 'Ekosistem Kreator Multi-Format',
              desc: 'Dukungan penuh untuk artikel panjang, galeri poster beresolusi tinggi, video berdurasi panjang hingga 30 menit, serta video vertikal Shorts.',
            },
            {
              icon: ShoppingBag,
              title: 'Komersial & UMKM Terintegrasi',
              desc: 'Kreator dan penjual lokal dapat memamerkan produk lengkap dengan harga, kondisi, stok, dan terhubung langsung dengan pembeli melalui pesan instan.',
            },
          ].map(({ icon: Icon, title, desc }) => (
            <article key={title} className="rounded-2xl border border-border-subtle/50 bg-surface-container-low/50 p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold">{t(title)}</h2>
              <p className="text-xs text-text-secondary leading-relaxed">{t(desc)}</p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-border-subtle/50 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="space-y-3">
            <h2 className="text-xl font-bold">{t('Visi & Komitmen Kami')}</h2>
            <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">
              {t('Kami membangun postter.us dengan prinsip bahwa karya kreatif dan produk komunitas layak ditemukan secara organik. Kami menjaga keamanan pengguna melalui moderasi berlapis, kontrol privasi akun penuh, dan autentikasi dua faktor.')}
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <Link to="/explore" className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white">
                <span>{t('Jelajahi Komunitas')}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/advertise" className="inline-flex items-center gap-2 rounded-full border border-border-subtle px-5 py-2.5 text-xs font-bold">
                <span>{t('Beriklan Bersama Kami')}</span>
              </Link>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-center">
            {[
              ['24/7', 'Akses Publik Tanpa Batas'],
              ['6 Format', 'Teks, Foto, Poster, Video, Link, Shop'],
              ['100%', 'Kontrol Privasi & Keamanan Akun'],
              ['Global', 'Dukungan Multi-Bahasa (ID & EN)'],
            ].map(([stat, label]) => (
              <div key={stat} className="rounded-xl bg-surface-container-low p-4 border border-border-subtle/40">
                <div className="text-2xl font-black text-primary">{stat}</div>
                <div className="text-xs text-text-secondary mt-1">{t(label)}</div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

export function TermsPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const sections = isEn ? [
    {
      title: '1. Legal Basis & Acceptance of Terms',
      body: 'These Terms and Conditions constitute a legally binding electronic agreement between you ("User", "Creator", "Seller", "Buyer", or "Advertiser") and postter.us ("Platform"), governed by the laws of the Republic of Indonesia, including Law No. 11 of 2008 as amended by Law No. 1 of 2024 on Electronic Information and Transactions (UU ITE), Government Regulation No. 71 of 2019 on Electronic Systems and Transactions (PP PSTE), and Minister of Communication and Informatics Regulation No. 5 of 2020 on Private Scope Electronic System Operators (PM Kominfo 5/2020). By accessing or using postter.us—including browsing Home, Explore, Videos/Shorts, and Shop without logging in—you acknowledge that you have read, understood, and agreed to be bound by these Terms.',
    },
    {
      title: '2. User Eligibility, Account Registration & Security',
      body: 'To register an account, you must be at least 18 years old or have obtained the consent of a parent or legal guardian. You are required to provide truthful, accurate, and complete registration data (full name, unique username, active email, phone number, and location). You are solely responsible for all activities conducted under your account. postter.us enforces automatic idle session termination after 30 minutes of inactivity and provides Time-Based One-Time Password (TOTP) Two-Factor Authentication (2FA). Administrator accounts are subject to mandatory 2FA policies when enforced by platform settings.',
    },
    {
      title: '3. Content Standards & Technical Publishing Rules',
      body: 'To maintain content quality and prevent spam across the community feed, publications on postter.us are subject to technical validation rules: (a) Post titles must contain 10 to 130 characters; (b) Standard post descriptions require at least 160 characters and up to 6,000 words; (c) Every post must include between 3 and 30 unique hashtags (#) and may mention up to 10 active users (@username); (d) Image posts support 1 to 6 images; (e) Video posts support 1 video up to 30 minutes in duration, while videos lasting 60 to 90 seconds are automatically classified as Shorts; (f) Shop product posts require 1 to 6 product images and allow 1 optional product video lasting 30 to 90 seconds.',
    },
    {
      title: '4. Prohibited Content & Community Conduct',
      body: 'Under UU ITE and PM Kominfo 5/2020, users are strictly prohibited from uploading, sharing, reposting, or transmitting content via feed or direct messages/voice-video calls that contains: (a) Fraud, phishing, or misleading commercial claims; (b) Hate speech, harassment, bullying, or discrimination based on ethnicity, religion, race, or inter-group relations (SARA); (c) Pornography, non-consensual sexual content, or child exploitation; (d) Gambling, narcotics, illegal weapons, counterfeit goods, or prohibited medicines; (e) Copyright or trademark infringement without authorization from the rightful owner; or (f) Malware, automated scraping, or attempts to disrupt platform security.',
    },
    {
      title: '5. Intellectual Property Rights & Platform License',
      body: 'You retain full ownership and copyright over the original text, photos, posters, videos, and product catalogs you create and upload to postter.us. By publishing content with "Public" visibility, you grant postter.us a worldwide, non-exclusive, royalty-free license to host, transcode (via FFmpeg), display, distribute, generate link previews/OpenGraph metadata, provide third-party iframe embeds (/embed/posts/{token}), and index the content in public search engines and Sitemaps (/sitemap.xml). Content set to "Followers Only" or posted under a "Private Account" is excluded from public feeds, embeds, and search engine indexing.',
    },
    {
      title: '6. Social Commerce & Shop Marketplace Rules',
      body: 'The Shop feature allows creators and businesses to list products with currency (ISO 4217 such as IDR or USD), price, category, condition (New or Used), brand, stock availability, payment method, and fulfillment options (Direct Pickup, Cash on Delivery / COD, or Courier Shipping). postter.us acts as an information directory and communication bridge connecting buyers with sellers via encrypted direct messaging. postter.us does not hold escrow funds or act as a party to the physical sale; sellers and buyers bear full legal responsibility for product authenticity, payment settlement, tax compliance, and delivery fulfillment.',
    },
    {
      title: '7. Creator Subscriptions, Daily Quotas & Blue Verified Badge',
      body: 'Free accounts receive a baseline quota of 1 post per day (expandable to 3 posts per day for 1 month via eligible referral bonuses). Users may subscribe to paid creator tiers (3x, 6x, 9x, 12x, 15x, 18x, 21x, or 24x posts per day) across 1, 3, 6, 9, or 12-month billing cycles. Paid subscribers automatically receive the Blue Verified Badge during their active subscription period. If a subscription expires or is downgraded to Free, the daily quota reverts to 1x/day and the subscription Blue Verified Badge is automatically removed (unless the account holds permanent Official Administrator Verification).',
    },
    {
      title: '8. Advertising Campaigns & Sponsored Content',
      body: 'Brands and users submitting advertising campaigns through the Advertise page or Admin Ads console must ensure all banner images, destination URLs, and promotional claims comply with Indonesian advertising regulations and truth-in-advertising standards. All submitted campaigns enter a review queue ("Paused" draft state) before activation across placements (Top Banner, In-Feed, Sidebar, Profile, or Explore) and are clearly labeled as "Ad / Sponsored Content".',
    },
    {
      title: '9. Moderation, Reporting, Account Deletion & Governing Law',
      body: 'Users may report posts or conversations for policy violations. Administrators and Moderators have the authority to review reports, remove violating content, revoke active sessions, or block offending accounts. Users may request account deletion at any time in Settings; deleted accounts are immediately deactivated and permanently purged after a 30-day recovery grace period. Any dispute arising from the use of postter.us shall be resolved amicably or under the exclusive jurisdiction of the courts of the Republic of Indonesia.',
    },
  ] : [
    {
      title: '1. Dasar Hukum & Penerimaan Ketentuan',
      body: 'Syarat dan Ketentuan ini merupakan perjanjian elektronik yang sah dan mengikat secara hukum antara Anda ("Pengguna", "Kreator", "Penjual", "Pembeli", atau "Pengiklan") dan pengelola postter.us ("Platform"), berdasarkan hukum Republik Indonesia termasuk Undang-Undang Nomor 11 Tahun 2008 sebagaimana telah diubah dengan Undang-Undang Nomor 1 Tahun 2024 tentang Informasi dan Transaksi Elektronik (UU ITE), Peraturan Pemerintah Nomor 71 Tahun 2019 tentang Penyelenggaraan Sistem dan Transaksi Elektronik (PP PSTE), serta Peraturan Menteri Komunikasi dan Informatika Nomor 5 Tahun 2020 tentang Penyelenggara Sistem Elektronik Lingkup Privat (PM Kominfo 5/2020). Dengan mengakses atau menggunakan postter.us—termasuk menjelajahi Beranda, Explore, Video/Shorts, dan Shop tanpa login—Anda menyatakan telah membaca, memahami, dan menyetujui seluruh isi Syarat dan Ketentuan ini.',
    },
    {
      title: '2. Kelayakan Pengguna, Pendaftaran Akun & Keamanan Sesi',
      body: 'Untuk mendaftarkan akun, Anda harus berusia minimal 18 tahun atau telah memperoleh persetujuan orang tua/wali yang sah. Anda wajib memberikan data pendaftaran yang benar, akurat, dan lengkap (nama lengkap, username unik, alamat email aktif, nomor telepon, serta wilayah tempat tinggal). Anda bertanggung jawab penuh atas seluruh aktivitas di bawah akun Anda. Demi keamanan, postter.us menerapkan pemutusan sesi otomatis setelah 30 menit tanpa aktivitas (idle timeout) serta mendukung Autentikasi Dua Faktor (2FA) berbasis aplikasi autentikator (TOTP).',
    },
    {
      title: '3. Standar Publikasi & Ketentuan Teknis Konten',
      body: 'Untuk menjaga kualitas informasi dan mencegah spam di linimasa komunitas, setiap publikasi di postter.us wajib memenuhi ketentuan teknis sistem: (a) Judul postingan wajib terdiri dari 10 hingga 130 karakter; (b) Deskripsi postingan non-produk wajib memuat minimal 160 karakter hingga maksimal 6.000 kata; (c) Setiap postingan wajib mencantumkan 3 hingga 30 hashtag unik (#) dan dapat menyebut (mention) hingga 10 akun (@username); (d) Postingan gambar mendukung 1 hingga 6 foto; (e) Postingan video mendukung 1 video berdurasi maksimal 30 menit, di mana video berdurasi 60 hingga 90 detik dikategorikan otomatis sebagai Shorts; (f) Postingan produk Shop wajib menyertakan 1 hingga 6 foto produk dan dapat menyertakan maksimal 1 video produk berdurasi 30 hingga 90 detik.',
    },
    {
      title: '4. Konten yang Dilarang & Etika Komunitas',
      body: 'Sesuai ketentuan UU ITE dan PM Kominfo 5/2020, pengguna dilarang keras mengunggah, membagikan, me-repost, atau mengirimkan melalui pesan/panggilan suara-video konten yang mengandung: (a) Penipuan, phishing, skema ponzi, atau manipulasi informasi; (b) Ujaran kebencian, penghinaan, perundungan (cyberbullying), atau provokasi berbasis SARA; (c) Pornografi, konten seksual non-konsensual, atau eksploitasi anak; (d) Perjudian online, narkotika, obat terlarang, senjata ilegal, atau barang palsu/ilegal; (e) Pelanggaran Hak Kekayaan Intelektual (hak cipta, merek dagang) milik pihak lain tanpa izin; serta (f) Perangkat lunak berbahaya (malware), pengiriman spam otomatis, atau upaya meretas sistem keamanan platform.',
    },
    {
      title: '5. Hak Kekayaan Intelektual & Lisensi Konten',
      body: 'Anda tetap memegang hak milik dan hak cipta penuh atas karya tulisan, foto, poster, video, dan katalog produk orisinal yang Anda unggah ke postter.us. Dengan mempublikasikan konten bervisibilitas "Publik", Anda memberikan lisensi non-eksklusif, bebas royalti, dan berlaku di seluruh dunia kepada postter.us untuk menyimpan, memproses/mengompresi media (melalui FFmpeg), menampilkan, mendistribusikan, membuat pratinjau tautan (OpenGraph), menyediakan kode sematan pihak ketiga (/embed/posts/{token}), serta mengindeks konten tersebut pada mesin pencari dan Sitemap (/sitemap.xml). Konten yang diatur sebagai "Hanya Pengikut" atau dari "Akun Private" dikecualikan dari feed publik, fitur embed, dan indeks mesin pencari.',
    },
    {
      title: '6. Ketentuan Katalog Shop & Transaksi Jual-Beli Komunitas',
      body: 'Fitur Shop memungkinkan kreator dan pelaku usaha menampilkan katalog produk lengkap dengan mata uang (ISO 4217 seperti IDR atau USD), harga, kategori, kondisi barang (Baru atau Bekas), merek, jumlah stok, metode pembayaran, serta opsi pengiriman (Ambil Langsung, COD, atau Jasa Ekspedisi). postter.us berperan sebagai direktori informasi katalog dan sarana komunikasi langsung antara pembeli dan penjual melalui fitur Pesan. Penjual dan pembeli bertanggung jawab penuh secara hukum atas keaslian barang, keakuratan deskripsi, penyelesaian pembayaran, kewajiban perpajakan, serta pengiriman barang.',
    },
    {
      title: '7. Paket Langganan Kreator, Kuota Harian & Lencana Centang Biru',
      body: 'Akun gratis (Free) memperoleh kuota dasar 1x posting per hari (dapat meningkat menjadi 3x/hari selama 1 bulan melalui bonus referral aktif). Pengguna dapat meningkatkan batas publikasi dengan berlangganan paket berbayar (Tier 3x, 6x, 9x, 12x, 15x, 18x, 21x, hingga 24x posting per hari) dengan pilihan durasi 1, 3, 6, 9, atau 12 bulan. Pelanggan paket berbayar otomatis mendapatkan Lencana Centang Biru (Verified Badge) selama masa berlangganan aktif. Apabila masa langganan berakhir atau pengguna kembali ke paket Free, kuota kembali ke 1x posting/hari dan Centang Biru langganan dinonaktifkan otomatis (kecuali akun memiliki status Verifikasi Resmi Permanen dari Administrator).',
    },
    {
      title: '8. Kampanye Periklanan & Konten Bersponsor',
      body: 'Setiap pengiklan yang mengajukan kampanye melalui halaman Advertise maupun konsol Admin Ads wajib memastikan materi visual, tautan tujuan (destination URL), dan klaim promosi mematuhi peraturan periklanan Indonesia dan tidak menyesatkan konsumen. Seluruh pengajuan iklan masuk ke dalam antrean peninjauan Administrator (status draf "Paused") sebelum ditayangkan pada titik penempatan (Top Banner, Feed, Sidebar, Profile, atau Explore) dan diberi penanda transparan "Ad / Iklan · Konten Bersponsor".',
    },
    {
      title: '9. Moderasi, Pelaporan, Penghapusan Akun & Hukum yang Berlaku',
      body: 'Pengguna dapat melaporkan postingan atau percakapan yang melanggar ketentuan melalui fitur Laporkan (Report). Administrator dan Moderator berwenang meninjau laporan, menghapus konten ke tempat sampah maupun secara permanen (purge), mencabut sesi login, atau memblokir akun pelanggar. Pengguna dapat mengajukan penghapusan akun mandiri melalui menu Pengaturan dengan masa tenggang pemulihan 30 hari sebelum data dihapus permanen. Segala perselisihan yang timbul dari penggunaan layanan ini diselesaikan secara musyawarah atau melalui yurisdiksi pengadilan yang berwenang di wilayah hukum Republik Indonesia.',
    },
  ];
  return (
    <AppLayout currentTab="terms" wide>
      <div className="postter-page-panel space-y-6">
        <PublicInfoNav current="terms" />
        <header className="space-y-2 border-b border-border-subtle/50 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <FileText className="w-3.5 h-3.5" />
              {isEn ? 'Terms and Conditions' : 'Syarat dan Ketentuan'}
            </span>
            <span className="text-xs text-text-secondary font-medium">
              {isEn ? 'Compliance: UU ITE No. 1/2024 · PP 71/2019 · PM Kominfo 5/2020' : 'Kepatuhan: UU ITE No. 1/2024 · PP 71/2019 · PM Kominfo 5/2020'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            {isEn ? 'postter.us Terms and Conditions of Use' : 'Syarat dan Ketentuan Penggunaan Layanan postter.us'}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            {isEn
              ? 'Legally binding service agreement governing all visitors, registered users, creators, sellers, buyers, and advertisers.'
              : 'Perjanjian layanan elektronik yang mengatur hak, kewajiban, standar konten, transaksi Shop, langganan, dan tanggung jawab hukum seluruh pengguna.'}
          </p>
        </header>
        <div className="space-y-4">
          {sections.map((sec) => (
            <section key={sec.title} className="rounded-2xl border border-border-subtle/50 bg-surface-container-low/40 p-5 space-y-2">
              <h2 className="text-base font-bold">{sec.title}</h2>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">{sec.body}</p>
            </section>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}

export function PrivacyPage() {
  const { language } = useLanguage();
  const isEn = language === 'en';
  const points = isEn ? [
    {
      title: '1. Regulatory Compliance & Personal Data Controller',
      body: 'postter.us is committed to protecting your privacy and personal data in compliance with Law No. 27 of 2022 on Personal Data Protection of the Republic of Indonesia ("UU PDP"), Law No. 1 of 2024 on Electronic Information and Transactions ("UU ITE"), and international data protection principles (GDPR). This Privacy Policy explains how we collect, process, store, secure, and delete your personal data across our web application and APIs.',
    },
    {
      title: '2. Categories of Personal Data We Collect',
      body: 'We collect personal data strictly on a data-minimization basis: (a) Account & Identity Data: full name, unique username, email address, phone number and country code, gender, birth place, birth date, account type (Personal/Business/Team), location (country, province/state, city), interests, and primary shop category; (b) User-Generated Content: posts, photos, videos, audio/metadata processed by FFmpeg, comments, likes, saved posts, portfolios, and direct messages/attachments; (c) Authentication & Security Data: bcrypt-hashed passwords, OAuth provider identities, TOTP 2FA secrets, login session records (session ID, creation timestamp, last activity timestamp, IP address for security auditing), and verification codes; (d) Privacy-Preserving Traffic & Ad Analytics: page visit paths, referral source categories (direct, search, social, others), and ad impression/click events—explicitly omitting visitor IP addresses, query strings, and browser fingerprinting from ad analytics.',
    },
    {
      title: '3. Legal Basis & Purpose of Data Processing',
      body: 'Under Article 20 of UU PDP, we process your personal data based on: (a) Explicit Consent when you register an account, configure profile settings, or submit an advertising inquiry; (b) Contractual Necessity to deliver core platform features including public/followers feeds, video streaming, Shop catalogs, real-time messaging, and voice/video call signaling; (c) Legitimate Security Interests to prevent fraud, enforce rate limits, audit administrative actions, and protect account integrity; and (d) Legal Obligations under applicable Indonesian regulations.',
    },
    {
      title: '4. Public vs. Private Data Separation (`HidePrivateData` Guarantee)',
      body: 'postter.us enforces strict technical separation between account-owner data and public profile data at the backend model layer (`User.HidePrivateData()`). Your email address, phone number, birth date, birth place, gender, verification timestamps, password change timestamps, and subscription expiration dates are NEVER exposed in public profile APIs, feed responses, comment threads, or search results. When you enable "Private Account" or set a post to "Followers Only", your content is blocked from unapproved users, public guest APIs (`/api/v1/public/*`), OpenGraph share pages, embeds, and `/sitemap.xml`.',
    },
    {
      title: '5. Cookies, CSRF Protection & Automatic Idle Session Expiry',
      body: 'We do not store authentication tokens in browser `localStorage` where they could be exposed to XSS scripts. Instead, postter.us uses secure `HttpOnly` cookies for JWT access and single-use rotating refresh tokens, paired with a double-submit `X-CSRF-Token` header verification (`pkg/csrf`) on all state-changing requests. To protect your account on shared devices, login sessions automatically expire after 30 minutes of inactivity (`login_sessions.last_activity`), with a 1-minute warning synchronized across browser tabs.',
    },
    {
      title: '6. Third-Party Services & Sub-Processors',
      body: 'We do not sell, rent, or trade your personal data to third parties. Data is shared with external services only when explicitly initiated by you: (a) OAuth 2.0 Providers when you choose social sign-in; (b) Email SMTP, SMS, or WhatsApp gateways strictly for delivering 6-digit verification or password-reset codes (valid for 10 minutes); (c) Web Push Notification endpoints when you opt in to browser notifications; and (d) External websites when you generate a link preview or click an external share intent.',
    },
    {
      title: '7. Your Rights as a Personal Data Subject (UU PDP)',
      body: 'In accordance with Articles 5–13 of UU PDP, you have the right to: (a) Access and view your complete personal data and active session info; (b) Rectify or update your profile, contact details, username, and privacy preferences at any time via the Settings page; (c) Restrict visibility by switching your account to Private or blocking specific users (`user_blocks`); (d) Revoke sessions by changing your password (which immediately invalidates all other active tokens via `token_version`); and (e) Request Erasure / Right to be Forgotten.',
    },
    {
      title: '8. Data Retention & 30-Day Account Deletion Policy',
      body: 'Verification codes, OAuth login states, and revoked tokens are automatically purged upon expiration. When you request account deletion in Settings (confirmed via password or typing "DELETE"), your account status immediately changes to `pending_deletion` and becomes invisible to the public. We retain your data for a 30-day recovery window in case you wish to reactivate your account by logging back in. After 30 days, our automated database maintenance job permanently deletes your account record and cascades deletion across all owned posts, media records, likes, comments, follows, and sessions.',
    },
  ] : [
    {
      title: '1. Kepatuhan Regulasi & Pengendali Data Pribadi',
      body: 'postter.us berkomitmen penuh untuk melindungi privasi dan data pribadi Anda sesuai dengan Undang-Undang Nomor 27 Tahun 2022 tentang Pelindungan Data Pribadi Republik Indonesia ("UU PDP"), Undang-Undang Nomor 1 Tahun 2024 tentang Informasi dan Transaksi Elektronik ("UU ITE"), Peraturan Pemerintah Nomor 71 Tahun 2019 ("PP PSTE"), serta standar keamanan data internasional. Kebijakan Privasi ini menjelaskan secara transparan bagaimana kami mengumpulkan, memproses, menyimpan, mengamankan, dan menghapus data pribadi Anda.',
    },
    {
      title: '2. Jenis Data Pribadi yang Kami Kumpulkan',
      body: 'Kami menerapkan prinsip minimalisasi data dan hanya mengumpulkan data yang relevan: (a) Data Identitas & Akun: nama lengkap, username unik, alamat email, nomor telepon beserta kode negara, jenis kelamin, tempat & tanggal lahir, jenis akun (Pribadi/Bisnis/Tim), lokasi (negara, provinsi, kota/kabupaten), minat, serta kategori utama Shop; (b) Konten Buatan Pengguna: postingan teks, foto, poster, video (beserta metadata durasi/resolusi hasil pemrosesan FFmpeg), produk Shop, portofolio, komentar, suka, koleksi tersimpan, serta pesan langsung dan lampirannya; (c) Data Autentikasi & Keamanan: hash kata sandi (bcrypt), identitas OAuth, kunci rahasia 2FA TOTP, catatan sesi login (waktu login, waktu aktivitas terakhir, dan alamat IP untuk audit keamanan akun), serta kode OTP verifikasi; (d) Data Analitik Trafik & Iklan Anonim: jalur halaman yang dikunjungi, kategori sumber rujukan (direct, search, social), serta jumlah impresi dan klik iklan—tanpa menyimpan alamat IP pengunjung, query string sensitif, maupun sidik jari browser pada tabel statistik iklan.',
    },
    {
      title: '3. Dasar Hukum & Tujuan Pemrosesan Data',
      body: 'Mengacu pada Pasal 20 UU PDP, pemrosesan data pribadi Anda didasarkan pada: (a) Persetujuan Eksplisit yang Anda berikan saat mendaftar akun, memperbarui profil, atau mengirim formulir pengajuan iklan; (b) Pelaksanaan Perjanjian Layanan untuk menyediakan fitur Beranda, Explore, streaming Video & Shorts, katalog Shop, pesan instan, dan panggilan suara/video; (c) Kepentingan yang Sah (Legitimate Interest) dalam menjaga keamanan siber, pembatasan laju permintaan (rate limiting), pencegahan spam/penipuan, dan audit moderasi; serta (d) Pemenuhan Kewajiban Hukum sesuai peraturan perundang-undangan yang berlaku.',
    },
    {
      title: '4. Pemisahan Data Publik vs. Privat (Jaminan `HidePrivateData`)',
      body: 'postter.us menerapkan pemisahan teknis yang ketat pada lapisan server (`User.HidePrivateData()`). Alamat email, nomor telepon, tanggal lahir, tempat lahir, jenis kelamin, waktu verifikasi kontak, waktu perubahan kata sandi, serta masa berakhir langganan TIDAK PERNAH dikirimkan ke dalam respons API profil publik, linimasa postingan, daftar komentar, maupun hasil pencarian. Apabila Anda mengaktifkan fitur "Akun Private" atau mengatur visibilitas postingan ke "Hanya Pengikut", konten Anda secara otomatis dikunci dari pengunjung publik, API tamu (`/api/v1/public/*`), fitur embed, dan indeks `/sitemap.xml`.',
    },
    {
      title: '5. Keamanan Cookie HttpOnly, Perlindungan CSRF & Batas Sesi Idle',
      body: 'Demi mencegah pencurian sesi melalui celah skrip lintas situs (XSS), postter.us tidak menyimpan token akses JWT di `localStorage` browser. Token akses dan refresh token sekali-pakai (single-use rotated refresh token) disimpan di dalam cookie `HttpOnly` yang dikombinasikan dengan validasi header `X-CSRF-Token` (`pkg/csrf`) pada setiap permintaan perubahan data. Selain itu, sesi login akan otomatis berakhir setelah 30 menit tanpa aktivitas (`login_sessions.last_activity`) dengan peringatan 1 menit sebelumnya yang tersinkronisasi antar-tab browser.',
    },
    {
      title: '6. Pihak Ketiga & Pemrosesan Eksternal',
      body: 'Kami tidak pernah menjual, menyewakan, atau memperdagangkan data pribadi pengguna kepada pihak ketiga mana pun. Pertukaran data dengan layanan pihak ketiga hanya terjadi atas inisiatif Anda, meliputi: (a) Penyedia Login Sosial (OAuth) saat Anda memilih masuk menggunakan akun pihak ketiga; (b) Layanan pengiriman Email SMTP, SMS, atau WhatsApp semata-mata untuk mengirimkan kode verifikasi 6 digit (berlaku 10 menit); (c) Layanan Web Push Notification browser apabila Anda mengaktifkan notifikasi; serta (d) Situs eksternal ketika Anda memuat pratinjau tautan (link preview) atau menekan tombol berbagi ke media sosial lain.',
    },
    {
      title: '7. Hak-Hak Anda sebagai Subjek Data Pribadi (Pasal 5–13 UU PDP)',
      body: 'Sebagai Subjek Data Pribadi, Anda memiliki hak penuh untuk: (a) Mengakses informasi data pribadi dan status sesi aktif Anda; (b) Memperbaiki atau memperbarui data profil, kontak, username, dan preferensi bahasa/tema kapan saja melalui halaman Pengaturan; (c) Membatasi pemrosesan dan visibilitas dengan mengubah akun menjadi Private atau memblokir pengguna tertentu (`user_blocks`); (d) Mencabut seluruh sesi perangkat lain secara instan dengan mengubah kata sandi (menaikkan `token_version`); serta (e) Mengajukan penghapusan data pribadi (Right to Erasure).',
    },
    {
      title: '8. Masa Retensi Data & Kebijakan Penghapusan Akun 30 Hari',
      body: 'Kode verifikasi OTP, state login OAuth, dan daftar token yang dicabut dihapus secara otomatis oleh sistem segera setelah melewati waktu kedaluwarsa. Ketika Anda mengajukan penghapusan akun melalui halaman Pengaturan (dengan konfirmasi kata sandi atau mengetik "DELETE"), status akun Anda seketika berubah menjadi `pending_deletion` dan tidak lagi dapat diakses oleh publik. Kami memberikan masa tenggang pemulihan selama 30 hari apabila Anda berubah pikiran dan masuk kembali. Setelah melewati 30 hari, sistem pemeliharaan basis data otomatis akan menghapus akun Anda beserta seluruh postingan, media, suka, komentar, relasi pengikut, dan riwayat sesi secara permanen.',
    },
  ];
  return (
    <AppLayout currentTab="privacy" wide>
      <div className="postter-page-panel space-y-6">
        <PublicInfoNav current="privacy" />
        <header className="space-y-2 border-b border-border-subtle/50 pb-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <ShieldCheck className="w-3.5 h-3.5" />
              {isEn ? 'Privacy Policy' : 'Kebijakan Privasi'}
            </span>
            <span className="text-xs text-text-secondary font-medium">
              {isEn ? 'Compliance: UU PDP No. 27/2022 · UU ITE No. 1/2024 · PP 71/2019' : 'Kepatuhan: UU PDP No. 27/2022 · UU ITE No. 1/2024 · PP 71/2019'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black">
            {isEn ? 'Privacy Policy & Personal Data Protection' : 'Kebijakan Privasi & Pelindungan Data Pribadi'}
          </h1>
          <p className="text-xs sm:text-sm text-text-secondary">
            {isEn
              ? 'Complete transparency on how postter.us collects, protects, separates, and deletes your personal data under applicable laws.'
              : 'Transparansi penuh mengenai pengumpulan, pemrosesan, keamanan sesi, hak subjek data, dan penghapusan data pribadi Anda di postter.us.'}
          </p>
        </header>
        <div className="space-y-4">
          {points.map((item) => (
            <section key={item.title} className="rounded-2xl border border-border-subtle/50 bg-surface-container-low/40 p-5 space-y-2">
              <h2 className="text-base font-bold flex items-center gap-2">
                <Lock className="w-4 h-4 text-primary shrink-0" />
                <span>{item.title}</span>
              </h2>
              <p className="text-xs sm:text-sm text-text-secondary leading-relaxed">{item.body}</p>
            </section>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}

export function AdvertisePage() {
  const { t } = useLanguage();
  const [form, setForm] = useState({
    brand_name: '',
    contact: '',
    email: '',
    placement: 'top_banner',
    budget: 'Rp 1.500.000 / minggu',
    start_date: new Date().toISOString().slice(0, 10),
    end_date: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
    banner_url: '',
    target_url: 'https://',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(null);
  const [error, setError] = useState('');

  const placements = [
    { id: 'top_banner', title: 'Top Banner Utama', desc: 'Tampil di bagian paling atas seluruh halaman utama (Beranda, Explore, Video, Shop). Visibilitas tertinggi untuk peluncuran produk.', rate: 'Mulai Rp 1.500.000 / minggu' },
    { id: 'feed', title: 'In-Feed Native Ad', desc: 'Menyatu secara alami di dalam arus linimasa Beranda pengguna aktif dan tamu.', rate: 'Mulai Rp 950.000 / minggu' },
    { id: 'explore', title: 'Explore Discovery Ad', desc: 'Menjangkau pengguna yang sedang mencari inspirasi visual dan tren terbaru di halaman Explore.', rate: 'Mulai Rp 1.100.000 / minggu' },
    { id: 'sidebar', title: 'Right Sidebar Spotlight', desc: 'Kartu eksklusif di panel kanan Beranda desktop tepat di atas Trending Topics.', rate: 'Mulai Rp 750.000 / minggu' },
    { id: 'profile', title: 'Profile Banner Placement', desc: 'Tampil pada halaman kunjungan profil kreator dan komunitas publik.', rate: 'Mulai Rp 650.000 / minggu' },
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      const { data } = await api.post('/public/advertise-inquiry', form);
      setSubmitted(data.message);
      notify.success(data.message);
    } catch (err) {
      const msg = err.response?.data?.error || 'Gagal mengirim pengajuan iklan.';
      setError(msg);
      notify.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppLayout currentTab="advertise" wide>
      <div className="postter-page-panel space-y-8">
        <PublicInfoNav current="advertise" />
        <header className="space-y-3 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <Megaphone className="w-3.5 h-3.5" />
            {t('Postter Advertising Solutions')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{t('Jangkau Audiens, Kreator, dan Pembeli di postter.us')}</h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            {t('Pasang kampanye banner atau konten bersponsor di lokasi strategis dengan pelacakan impresi dan klik transparan secara real-time.')}
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {placements.map((p) => (
            <article
              key={p.id}
              onClick={() => setForm((curr) => ({ ...curr, placement: p.id, budget: p.rate }))}
              className={`cursor-pointer rounded-2xl border p-5 transition-all space-y-2 ${
                form.placement === p.id
                  ? 'border-primary bg-primary/5 shadow-xs'
                  : 'border-border-subtle/50 bg-surface-container-low/40 hover:border-primary/40'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-full bg-surface-container px-2.5 py-0.5 text-[11px] font-bold">{p.id}</span>
                <span className="text-xs font-extrabold text-primary">{t(p.rate)}</span>
              </div>
              <h2 className="text-base font-bold">{t(p.title)}</h2>
              <p className="text-xs text-text-secondary leading-relaxed">{t(p.desc)}</p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-border-subtle/60 bg-surface-container-low/30 p-6">
          <h2 className="text-xl font-bold mb-1">{t('Formulir Pengajuan Kampanye Iklan')}</h2>
          <p className="text-xs text-text-secondary mb-5">
            {t('Pengajuan Anda akan otomatis masuk ke dashboard Admin Ads sebagai draf kampanye untuk ditinjau dan diaktifkan.')}
          </p>
          {submitted ? (
            <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-6 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
              <h3 className="text-base font-bold">{t('Pengajuan Kampanye Diterima!')}</h3>
              <p className="text-xs text-text-secondary max-w-md mx-auto">{t(submitted)}</p>
              <button
                type="button"
                onClick={() => setSubmitted(null)}
                className="rounded-full bg-primary px-5 py-2 text-xs font-bold text-white"
              >
                {t('Kirim Pengajuan Lainnya')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <label className="space-y-1 font-semibold">
                <span>{t('Nama Brand / Perusahaan')} *</span>
                <input
                  required
                  minLength={2}
                  maxLength={120}
                  value={form.brand_name}
                  onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
                  placeholder="Contoh: Kopi Nusantara"
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('Email Bisnis')} *</span>
                <input
                  required
                  type="email"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="ads@perusahaan.com"
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('Nomor Kontak / WhatsApp')}</span>
                <input
                  value={form.contact}
                  onChange={(e) => setForm({ ...form, contact: e.target.value })}
                  placeholder="+62 812..."
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('Lokasi Penempatan (Placement)')}</span>
                <select
                  value={form.placement}
                  onChange={(e) => setForm({ ...form, placement: e.target.value })}
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                >
                  {placements.map((p) => (
                    <option key={p.id} value={p.id}>{p.title} ({p.id})</option>
                  ))}
                </select>
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('URL Tujuan Saat Iklan Diklik')} *</span>
                <input
                  required
                  type="url"
                  value={form.target_url}
                  onChange={(e) => setForm({ ...form, target_url: e.target.value })}
                  placeholder="https://website-anda.com/promo"
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('URL Gambar Banner (Opsional)')}</span>
                <input
                  type="url"
                  value={form.banner_url}
                  onChange={(e) => setForm({ ...form, banner_url: e.target.value })}
                  placeholder="https://website-anda.com/banner.jpg"
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('Tanggal Mulai')}</span>
                <input
                  type="date"
                  value={form.start_date}
                  onChange={(e) => setForm({ ...form, start_date: e.target.value })}
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="space-y-1 font-semibold">
                <span>{t('Tanggal Selesai')}</span>
                <input
                  type="date"
                  value={form.end_date}
                  onChange={(e) => setForm({ ...form, end_date: e.target.value })}
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              <label className="sm:col-span-2 space-y-1 font-semibold">
                <span>{t('Pesan / Brief Kampanye')}</span>
                <textarea
                  rows={3}
                  maxLength={350}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={t('Tuliskan target audiens, judul promo, atau kebutuhan khusus kampanye Anda…')}
                  className="w-full rounded-xl border border-border-subtle bg-transparent px-3.5 py-2.5"
                />
              </label>
              {error && <p role="alert" className="sm:col-span-2 text-error font-semibold">{t(error)}</p>}
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-full bg-primary px-6 py-3 text-xs font-bold text-white disabled:opacity-50"
                >
                  {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                  <span>{submitting ? t('Mengirim…') : t('Kirim Pengajuan Iklan')}</span>
                </button>
              </div>
            </form>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

export function InvestorRelationsPage() {
  const { t } = useLanguage();
  const pillars = [
    {
      icon: BarChart3,
      title: 'Model Monetisasi Berkelanjutan',
      desc: 'Pendapatan ganda dari langganan kreator berjenjang (Tier 3x hingga 24x posting/hari dengan Verified Badge) serta sistem periklanan mandiri (Self-Serve Ad Placements & Sponsored Posts).',
    },
    {
      icon: Building2,
      title: 'Infrastruktur Ringan & Efisien',
      desc: 'Dibangun di atas arsitektur Go (Goravel) dan React SPA dengan konsumsi memori rendah, pemrosesan media terintegrasi, dan skalabilitas vertikal maupun horizontal yang hemat biaya operasional.',
    },
    {
      icon: Users,
      title: 'Pertumbuhan Organik Berbasis SEO & Social Commerce',
      desc: 'Seluruh halaman konten publik, Video, dan katalog Shop terindeks penuh oleh mesin pencari melalui SSR OpenGraph dan Sitemap dinamis, menekan biaya akuisisi pengguna (CAC).',
    },
  ];
  return (
    <AppLayout currentTab="investor-relations" wide>
      <div className="postter-page-panel space-y-8">
        <PublicInfoNav current="investor-relations" />
        <header className="space-y-3 max-w-3xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <TrendingUp className="w-3.5 h-3.5" />
            {t('Investor Relations')}
          </span>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight">{t('Membangun Masa Depan Social Discovery & Komersial Komunitas')}</h1>
          <p className="text-sm text-text-secondary leading-relaxed">
            {t('Informasi tata kelola perusahaan, prospek pertumbuhan, model bisnis, dan kontak kemitraan strategis postter.us.')}
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {pillars.map(({ icon: Icon, title, desc }) => (
            <article key={title} className="rounded-2xl border border-border-subtle/50 bg-surface-container-low/50 p-5 space-y-2.5">
              <div className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                <Icon className="w-5 h-5" />
              </div>
              <h2 className="text-base font-bold">{t(title)}</h2>
              <p className="text-xs text-text-secondary leading-relaxed">{t(desc)}</p>
            </article>
          ))}
        </section>

        <section className="rounded-2xl border border-border-subtle/50 p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <h2 className="text-lg font-bold">{t('Ikhtisar Strategis & Tata Kelola')}</h2>
            <ul className="space-y-2 text-xs sm:text-sm text-text-secondary list-disc pl-5">
              <li>{t('Pendapatan Berulang (Recurring Revenue): 8 tingkatan paket langganan kreator dengan siklus 1, 3, 6, 9, dan 12 bulan.')}</li>
              <li>{t('Periklanan Terukur: 5 titik penempatan iklan (Top Banner, Feed, Sidebar, Profile, Explore) dengan metrik impresi dan CTR langsung.')}</li>
              <li>{t('Keamanan & Kepatuhan: Audit aktivitas administrator, perlindungan CSRF/JWT HttpOnly, serta moderasi laporan komunitas terpusat.')}</li>
            </ul>
          </div>
          <div className="rounded-2xl bg-surface-container-low p-5 border border-border-subtle/40 flex flex-col justify-between space-y-4">
            <div className="space-y-1.5">
              <h3 className="text-base font-bold flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" />
                <span>{t('Kontak Hubungan Investor & Kemitraan')}</span>
              </h3>
              <p className="text-xs text-text-secondary leading-relaxed">
                {t('Untuk permintaan dek presentasi investor (pitch deck), laporan kinerja kuartalan, atau diskusi kemitraan strategis, silakan hubungi tim manajemen kami.')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <a
                href="mailto:investors@postter.us?subject=Investor%20Relations%20Inquiry%20-%20postter.us"
                className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>investors@postter.us</span>
              </a>
              <Link
                to="/advertise"
                className="inline-flex items-center gap-2 rounded-full border border-border-subtle px-5 py-2.5 text-xs font-bold"
              >
                <span>{t('Kemitraan Komersial')}</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </AppLayout>
  );
}

export function SitemapDirectoryPage() {
  const { t } = useLanguage();
  const [directory, setDirectory] = useState({ users: [], posts: [], sitemap_xml: '/sitemap.xml' });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    api.get('/public/sitemap-directory')
      .then((res) => {
        if (active && res.data) setDirectory(res.data);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const corePages = [
    { path: '/', label: 'Home (Beranda Utama)' },
    { path: '/explore', label: 'Explore (Jelajah Visual & Topik)' },
    { path: '/videos', label: 'Videos & Shorts (Publik)' },
    { path: '/shop', label: 'Shop (Katalog Produk Komunitas)' },
    { path: '/about', label: 'About Us (Tentang Kami)' },
    { path: '/advertise', label: 'Advertise (Pasang Iklan)' },
    { path: '/investor-relations', label: 'Investor Relations (Hubungan Investor)' },
    { path: '/terms', label: 'Terms and Conditions (Syarat & Ketentuan)' },
    { path: '/privacy', label: 'Privacy Policy (Kebijakan Privasi)' },
    { path: '/sitemaps', label: 'Sitemaps.xml Directory (Direktori Peta Situs)' },
    { path: '/login', label: 'Masuk Akun (Login)' },
    { path: '/register', label: 'Daftar Akun Baru (Register)' },
  ];

  const exploreCategories = [
    'poster', 'design', 'art', 'photography', 'fashion', 'technology',
    'travel', 'lifestyle', 'business', 'food', 'music', 'sport', 'nature', 'education', 'automotive',
  ];

  return (
    <AppLayout currentTab="sitemaps" wide>
      <div className="postter-page-panel space-y-8">
        <PublicInfoNav current="sitemaps" />
        <header className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle/50 pb-5">
          <div className="space-y-2 max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Map className="w-3.5 h-3.5" />
              {t('Sitemaps.xml Directory')}
            </span>
            <h1 className="text-2xl sm:text-3xl font-black">{t('Direktori Peta Situs & Indeks Halaman Publik')}</h1>
            <p className="text-xs sm:text-sm text-text-secondary">
              {t('Daftar lengkap halaman publik, kategori topik, kreator aktif, dan postingan publik yang terindeks di dalam Sitemap XML postter.us.')}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <a
              href="/sitemap.xml"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-xs font-bold text-white"
            >
              <FileCode2 className="w-4 h-4" />
              <span>{t('Buka /sitemap.xml (XML Feed)')}</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
            <a
              href="/robots.txt"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-border-subtle px-4 py-2.5 text-xs font-bold"
            >
              <span>robots.txt</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="text-base font-bold">{t('Halaman Utama & Informasi Platform')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {corePages.map((p) => (
              <Link
                key={p.path}
                to={p.path}
                className="flex items-center justify-between rounded-xl border border-border-subtle/50 bg-surface-container-low/40 px-4 py-3 text-xs font-semibold hover:border-primary"
              >
                <span>{t(p.label)}</span>
                <code className="text-[11px] text-primary">{p.path}</code>
              </Link>
            ))}
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="text-base font-bold">{t('Direktori Topik & Kategori Explore')}</h2>
          <div className="flex flex-wrap gap-2">
            {exploreCategories.map((topic) => (
              <Link
                key={topic}
                to={`/explore?topic=${encodeURIComponent(topic)}`}
                className="rounded-full border border-border-subtle/60 bg-surface-container-low px-3.5 py-1.5 text-xs font-semibold hover:border-primary"
              >
                #{topic}
              </Link>
            ))}
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="rounded-2xl border border-border-subtle/50 p-5 space-y-3">
            <h2 className="text-base font-bold">{t('Profil Kreator Publik Terbaru')}</h2>
            {loading ? (
              <p className="text-xs text-text-secondary flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />{t('Memuat direktori…')}</p>
            ) : directory.users?.length ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
                {directory.users.map((u) => (
                  <Link
                    key={u.username}
                    to={`/${u.username}`}
                    className="rounded-xl bg-surface-container-low/60 px-3 py-2 text-xs hover:bg-surface-container flex items-center justify-between gap-2"
                  >
                    <strong className="truncate">{u.name}</strong>
                    <span className="text-text-secondary shrink-0">@{u.username}</span>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="text-xs text-text-secondary">{t('Belum ada profil publik yang terdaftar.')}</p>
            )}
          </section>

          <section className="rounded-2xl border border-border-subtle/50 p-5 space-y-3">
            <h2 className="text-base font-bold">{t('Postingan, Video & Produk Publik Terbaru')}</h2>
            {loading ? (
              <p className="text-xs text-text-secondary flex items-center gap-2"><Loader2 className="w-4 h-4 animate-spin" />{t('Memuat direktori…')}</p>
            ) : directory.posts?.length ? (
              <div className="flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
                {directory.posts.map((p) => {
                  const href = `${p.post_type === 'video' ? '/videos/' : '/post/'}${p.public_hash}`;
                  return (
                    <Link
                      key={p.public_hash}
                      to={href}
                      className="rounded-xl bg-surface-container-low/60 px-3 py-2 text-xs hover:bg-surface-container flex items-center justify-between gap-3"
                    >
                      <span className="font-semibold truncate">{p.title || t('Postingan Publik')}</span>
                      <span className="uppercase text-[10px] font-bold rounded-full bg-surface-container px-2 py-0.5 shrink-0">{p.post_type}</span>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <p className="text-xs text-text-secondary">{t('Belum ada postingan publik yang terindeks.')}</p>
            )}
          </section>
        </div>
      </div>
    </AppLayout>
  );
}
