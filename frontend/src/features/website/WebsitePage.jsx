import { useEffect, useState } from 'react'
import { websiteSample } from './websiteContent.js'
import './WebsitePage.css'

// Halaman utama website Salira (rute "/").
// Bahasa Indonesia (bawaan) dan Jepang, tombol ID/日本語 di kanan atas,
// pilihan bahasa disimpan di localStorage "salira:website:lang".
// Tombol "Pesan di Meja" menuju /order (halaman scan QR meja):
// pelanggan tidak memilih/mengubah nomor meja dari website, meja
// ditentukan QR di meja masing-masing. Rute staf tidak ditampilkan
// di navigasi utama; hanya tautan kecil "Login Staf" di footer.
//
// Semua data (menu, harga, jam, alamat, telepon) masih CONTOH dan
// tinggal di websiteContent.js supaya mudah diganti data asli.

const LANG_KEY = 'salira:website:lang'

const text = {
  id: {
    tagline: 'Restoran Indonesia di Jepang',
    navStory: 'Cerita Kami',
    navMenu: 'Menu Andalan',
    navOrder: 'Cara Pesan',
    navVisit: 'Kunjungi Kami',
    heroKicker: 'Selamat datang di Salira',
    heroTitle: 'Rasa Indonesia, disajikan dengan hangat di Jepang.',
    heroBody:
      'Masakan rumahan Indonesia dengan rempah pilihan: rendang yang dimasak perlahan, sate bakar, sambal segar, dan nasi hangat di setiap piring.',
    heroOrder: 'Pesan di Meja',
    heroMenu: 'Lihat Menu Andalan',
    sampleNote: 'Foto, menu, harga, jam buka, dan alamat di halaman ini masih contoh.',
    storyKicker: 'Cerita Kami',
    storyTitle: 'Dari dapur Indonesia, untuk meja Anda.',
    storyBody1:
      'Salira menghadirkan masakan Indonesia yang akrab dan mengenyangkan: bumbu yang dimasak sampai matang, sambal yang dibuat segar, dan porsi yang jujur.',
    storyBody2:
      'Duduk, pindai QR di meja Anda, dan pesan langsung dari ponsel. Pesanan diteruskan ke dapur dan kasir, Anda tinggal menikmati makanannya.',
    menuKicker: 'Menu Andalan',
    menuTitle: 'Yang paling dicari pelanggan.',
    menuNote: 'Menu dan harga contoh — daftar asli menyusul dari dapur Salira.',
    orderKicker: 'Cara Pesan',
    orderTitle: 'Pesan dari meja, tanpa antre.',
    steps: [
      {
        title: 'Pindai QR di meja',
        body: 'Setiap meja punya QR sendiri. Pindai dengan kamera ponsel, langsung masuk ke meja Anda.',
      },
      {
        title: 'Pilih dan pesan',
        body: 'Lihat menu, pilih hidangan dan catatan Anda, lalu kirim pesanan ke dapur.',
      },
      {
        title: 'Bayar di kasir',
        body: 'Setelah makan, bayar tunai di kasir. Tagihan Anda sudah tercatat rapi.',
      },
    ],
    orderCta: 'Pesan di Meja',
    visitKicker: 'Kunjungi Kami',
    visitTitle: 'Jam buka dan alamat.',
    hoursLabel: 'Jam Buka',
    addressLabel: 'Alamat',
    phoneLabel: 'Telepon',
    footerTagline: 'Restoran Indonesia di Jepang',
    staffLogin: 'Login Staf',
    rights: 'Salira. Seluruh hak cipta dilindungi.',
  },
  ja: {
    tagline: '日本にあるインドネシア料理店',
    navStory: '私たちについて',
    navMenu: 'おすすめメニュー',
    navOrder: 'ご注文方法',
    navVisit: 'アクセス',
    heroKicker: 'サリラへようこそ',
    heroTitle: 'インドネシアの味を、日本で温かく。',
    heroBody:
      'じっくり煮込んだレンダン、炭火焼きのサテ、作りたてのサンバル、温かいご飯。家庭的なインドネシア料理をお届けします。',
    heroOrder: 'テーブルで注文',
    heroMenu: 'おすすめを見る',
    sampleNote: 'このページの写真、メニュー、価格、営業時間、住所はサンプルです。',
    storyKicker: '私たちについて',
    storyTitle: 'インドネシアの台所から、あなたのテーブルへ。',
    storyBody1:
      'サリラは、しっかり炒めたスパイス、作りたてのサンバル、正直な量で、ほっとするインドネシア料理をお出しします。',
    storyBody2:
      '席に座ってテーブルのQRコードを読み取り、スマートフォンからそのままご注文いただけます。ご注文は厨房とレジに届きます。',
    menuKicker: 'おすすめメニュー',
    menuTitle: '人気の料理。',
    menuNote: 'メニューと価格はサンプルです。実際のメニューは追ってお知らせします。',
    orderKicker: 'ご注文方法',
    orderTitle: '並ばずに、テーブルから注文。',
    steps: [
      {
        title: 'テーブルのQRを読み取る',
        body: 'テーブルごとにQRコードがあります。カメラで読み取ると、そのテーブルの画面が開きます。',
      },
      {
        title: '選んで注文する',
        body: 'メニューを見て料理とご希望を選び、厨房へ注文を送ります。',
      },
      {
        title: 'レジでお支払い',
        body: 'お食事のあと、レジで現金でお支払いください。お会計は記録されています。',
      },
    ],
    orderCta: 'テーブルで注文',
    visitKicker: 'アクセス',
    visitTitle: '営業時間と住所。',
    hoursLabel: '営業時間',
    addressLabel: '住所',
    phoneLabel: '電話',
    footerTagline: '日本にあるインドネシア料理店',
    staffLogin: 'スタッフログイン',
    rights: 'Salira. All rights reserved.',
  },
}

function formatYen(amount) {
  return `¥${amount.toLocaleString('ja-JP')}`
}

// Ilustrasi piring nasi campur (SVG lokal, bukan foto asli).
// Diganti foto asli Salira nanti; lihat websiteContent.js.
function PlateIllustration() {
  return (
    <svg className="website-plate" viewBox="0 0 320 320" role="img" aria-label="Nasi campur">
      <circle cx="160" cy="160" r="150" fill="#fff8f1" />
      <circle cx="160" cy="160" r="150" fill="none" stroke="#c9a24b" strokeWidth="3" />
      <circle cx="160" cy="160" r="122" fill="none" stroke="#f0ddcb" strokeWidth="2" />
      {/* daun pisang */}
      <ellipse cx="160" cy="168" rx="104" ry="92" fill="#2e6b34" />
      <ellipse cx="160" cy="168" rx="104" ry="92" fill="none" stroke="#24552a" strokeWidth="2" />
      {/* nasi */}
      <path d="M118 196 Q160 108 202 196 Q160 214 118 196 Z" fill="#fffdf7" />
      <path d="M138 170 Q160 128 182 170" fill="none" stroke="#ead9c2" strokeWidth="3" strokeLinecap="round" />
      {/* rendang */}
      <g fill="#6b3410">
        <rect x="78" y="196" width="46" height="30" rx="10" transform="rotate(-14 101 211)" />
        <rect x="92" y="220" width="42" height="27" rx="10" transform="rotate(8 113 233)" fill="#7c3f16" />
      </g>
      {/* ayam */}
      <g>
        <ellipse cx="226" cy="206" rx="34" ry="24" fill="#b45a1b" transform="rotate(18 226 206)" />
        <ellipse cx="218" cy="198" rx="18" ry="10" fill="#cd752f" transform="rotate(18 218 198)" />
      </g>
      {/* telur */}
      <g>
        <ellipse cx="104" cy="128" rx="27" ry="20" fill="#fff6e8" transform="rotate(-24 104 128)" />
        <circle cx="104" cy="128" r="10" fill="#f59e0b" />
      </g>
      {/* sambal */}
      <g>
        <circle cx="228" cy="128" r="22" fill="#c2410c" />
        <circle cx="220" cy="120" r="7" fill="#e85a17" />
        <circle cx="238" cy="136" r="6" fill="#9a3412" />
      </g>
      {/* lalapan */}
      <g fill="#3f9142">
        <ellipse cx="160" cy="244" rx="30" ry="11" />
        <ellipse cx="196" cy="238" rx="22" ry="9" fill="#57a85c" />
        <ellipse cx="126" cy="240" rx="20" ry="9" fill="#57a85c" />
      </g>
      {/* kerupuk */}
      <g fill="#f6d9a8" stroke="#e3b96e" strokeWidth="2">
        <circle cx="84" cy="164" r="17" />
        <circle cx="240" cy="168" r="15" />
      </g>
    </svg>
  )
}

// Visual kecil per menu andalan (ilustrasi SVG lokal, masih contoh).
function DishVisual({ kind }) {
  if (kind === 'sate') {
    return (
      <svg viewBox="0 0 200 120" className="website-dish-svg" aria-hidden="true">
        <rect width="200" height="120" fill="#3a2113" />
        {[0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${52 + i * 44} 14) rotate(16)`}>
            <rect x="-2" y="0" width="4" height="104" fill="#d9b380" />
            {[0, 1, 2, 3].map((j) => (
              <rect key={j} x="-13" y={8 + j * 20} width="26" height="17" rx="7" fill={j % 2 ? '#a34d16' : '#bf641f'} />
            ))}
          </g>
        ))}
        <ellipse cx="100" cy="106" rx="72" ry="10" fill="#2c1a10" />
      </svg>
    )
  }
  if (kind === 'drink') {
    return (
      <svg viewBox="0 0 200 120" className="website-dish-svg" aria-hidden="true">
        <rect width="200" height="120" fill="#24402a" />
        <path d="M74 22 L126 22 L118 104 L82 104 Z" fill="#fdf6ec" opacity="0.92" />
        <path d="M78 44 L122 44 L118 104 L82 104 Z" fill="#8a5a2b" />
        <path d="M80 62 L120 62 L118 104 L82 104 Z" fill="#3f9142" />
        <rect x="104" y="6" width="6" height="52" rx="3" fill="#c9a24b" transform="rotate(14 107 32)" />
        <circle cx="92" cy="54" r="6" fill="#fff8f1" opacity="0.8" />
        <circle cx="108" cy="50" r="5" fill="#fff8f1" opacity="0.7" />
      </svg>
    )
  }
  if (kind === 'rendang') {
    return (
      <svg viewBox="0 0 200 120" className="website-dish-svg" aria-hidden="true">
        <rect width="200" height="120" fill="#4a2410" />
        <ellipse cx="100" cy="72" rx="70" ry="34" fill="#fff8f1" />
        <ellipse cx="100" cy="68" rx="58" ry="27" fill="#5d2d0e" />
        <g fill="#7c3f16">
          <rect x="58" y="50" width="38" height="24" rx="9" transform="rotate(-12 77 62)" />
          <rect x="102" y="46" width="40" height="25" rx="9" transform="rotate(10 122 58)" />
          <rect x="80" y="66" width="38" height="23" rx="9" fill="#6b3410" />
        </g>
        <g fill="#c2410c">
          <circle cx="70" cy="52" r="5" />
          <circle cx="132" cy="54" r="5" />
          <circle cx="100" cy="72" r="5" />
        </g>
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 200 120" className="website-dish-svg" aria-hidden="true">
      <rect width="200" height="120" fill="#2e1a0e" />
      <circle cx="100" cy="62" r="50" fill="#fff8f1" />
      <circle cx="100" cy="62" r="50" fill="none" stroke="#c9a24b" strokeWidth="2.5" />
      <ellipse cx="100" cy="66" rx="38" ry="32" fill="#2e6b34" />
      <path d="M84 78 Q100 40 116 78 Q100 86 84 78 Z" fill="#fffdf7" />
      <rect x="58" y="72" width="24" height="16" rx="6" fill="#6b3410" transform="rotate(-14 70 80)" />
      <ellipse cx="132" cy="74" rx="16" ry="11" fill="#b45a1b" />
      <circle cx="132" cy="46" r="10" fill="#c2410c" />
      <ellipse cx="68" cy="48" rx="13" ry="9" fill="#fff6e8" />
      <circle cx="68" cy="48" r="5" fill="#f59e0b" />
    </svg>
  )
}

export default function WebsitePage() {
  const [lang, setLang] = useState(() => {
    try {
      return window.localStorage.getItem(LANG_KEY) === 'ja' ? 'ja' : 'id'
    } catch {
      return 'id'
    }
  })
  const t = text[lang]

  useEffect(() => {
    try {
      window.localStorage.setItem(LANG_KEY, lang)
    } catch {
      // localStorage tidak tersedia: bahasa tetap berlaku di halaman ini.
    }
    document.documentElement.lang = lang
    document.title = lang === 'ja' ? 'Salira — インドネシア料理店' : 'Salira — Restoran Indonesia'
  }, [lang])

  return (
    <div className="website-page">
      <header className="website-header">
        <a className="website-wordmark" href="/" aria-label="Salira">
          <span className="website-wordmark-name">Salira</span>
          <span className="website-wordmark-tag">{t.tagline}</span>
        </a>
        <nav className="website-nav" aria-label="Salira">
          <a href="#cerita">{t.navStory}</a>
          <a href="#menu">{t.navMenu}</a>
          <a href="#cara-pesan">{t.navOrder}</a>
          <a href="#kunjungi">{t.navVisit}</a>
        </nav>
        <div className="website-lang" role="group" aria-label="Bahasa / 言語">
          <button
            type="button"
            className={lang === 'id' ? 'is-active' : ''}
            onClick={() => setLang('id')}
            aria-pressed={lang === 'id'}
          >
            ID
          </button>
          <button
            type="button"
            className={lang === 'ja' ? 'is-active' : ''}
            onClick={() => setLang('ja')}
            aria-pressed={lang === 'ja'}
          >
            日本語
          </button>
        </div>
      </header>

      <main>
        <section className="website-hero">
          <div className="website-hero-inner">
            <div className="website-hero-copy">
              <p className="website-kicker website-kicker--light">{t.heroKicker}</p>
              <h1>{t.heroTitle}</h1>
              <p className="website-hero-body">{t.heroBody}</p>
              <div className="website-hero-actions">
                <a className="website-btn website-btn--gold" href="/order">
                  {t.heroOrder}
                </a>
                <a className="website-btn website-btn--ghost" href="#menu">
                  {t.heroMenu}
                </a>
              </div>
              <p className="website-sample-note">{t.sampleNote}</p>
            </div>
            <div className="website-hero-visual">
              <PlateIllustration />
            </div>
          </div>
        </section>

        <section className="website-section" id="cerita">
          <div className="website-section-inner website-story">
            <div>
              <p className="website-kicker">{t.storyKicker}</p>
              <h2>{t.storyTitle}</h2>
            </div>
            <div className="website-story-body">
              <p>{t.storyBody1}</p>
              <p>{t.storyBody2}</p>
            </div>
          </div>
        </section>

        <section className="website-section website-section--tinted" id="menu">
          <div className="website-section-inner">
            <p className="website-kicker">{t.menuKicker}</p>
            <h2>{t.menuTitle}</h2>
            <div className="website-menu-grid">
              {websiteSample.signatureMenu.map((dish) => (
                <article className="website-dish" key={dish.id}>
                  <DishVisual kind={dish.visual} />
                  <div className="website-dish-body">
                    <div className="website-dish-head">
                      <h3>{dish.name[lang]}</h3>
                      <span className="website-dish-price">{formatYen(dish.priceYen)}</span>
                    </div>
                    <p>{dish.desc[lang]}</p>
                  </div>
                </article>
              ))}
            </div>
            <p className="website-menu-note">{t.menuNote}</p>
          </div>
        </section>

        <section className="website-section" id="cara-pesan">
          <div className="website-section-inner">
            <p className="website-kicker">{t.orderKicker}</p>
            <h2>{t.orderTitle}</h2>
            <ol className="website-steps">
              {t.steps.map((step, index) => (
                <li className="website-step" key={step.title}>
                  <span className="website-step-number">{index + 1}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </li>
              ))}
            </ol>
            <a className="website-btn website-btn--primary" href="/order">
              {t.orderCta}
            </a>
          </div>
        </section>

        <section className="website-section website-section--dark" id="kunjungi">
          <div className="website-section-inner">
            <p className="website-kicker website-kicker--light">{t.visitKicker}</p>
            <h2>{t.visitTitle}</h2>
            <div className="website-visit-grid">
              <div>
                <h3>{t.hoursLabel}</h3>
                {websiteSample.visit.hours.map((row) => (
                  <p className="website-visit-row" key={row.time}>
                    <span>{row.days[lang]}</span>
                    <strong>{row.time}</strong>
                  </p>
                ))}
              </div>
              <div>
                <h3>{t.addressLabel}</h3>
                <p>{websiteSample.visit.address[lang]}</p>
              </div>
              <div>
                <h3>{t.phoneLabel}</h3>
                <p>{websiteSample.visit.phone}</p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="website-footer">
        <div className="website-footer-inner">
          <div>
            <span className="website-footer-name">Salira</span>
            <span className="website-footer-tag">{t.footerTagline}</span>
          </div>
          <div className="website-footer-meta">
            <span>© {new Date().getFullYear()} {t.rights}</span>
            <a href="/cashier">{t.staffLogin}</a>
          </div>
        </div>
      </footer>
    </div>
  )
}
