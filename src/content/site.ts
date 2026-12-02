/**
 * ──────────────────────────────────────────────────────────────────────────────
 *  SINGLE SOURCE OF TRUTH FOR EVERY WORD AND LINK ON THE SITE
 * ──────────────────────────────────────────────────────────────────────────────
 *  • Edit copy here; components never hard-code text.
 *  • Every user-facing string is `Localized` = { id, en, ja } — TypeScript refuses to
 *    compile if a language is missing.
 */
import { toWhatsAppNumber, type FieldError } from "@/lib/contact";

export const LOCALES = ["id", "en", "ja"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "id";
export type Localized<T = string> = Record<Locale, T>;

export const LOCALE_META: Record<Locale, { label: string; short: string; path: string; htmlLang: string; ogLocale: string }> = {
  "id": {
    "label": "Bahasa Indonesia",
    "short": "ID",
    "path": "/",
    "htmlLang": "id",
    "ogLocale": "id_ID"
  },
  "en": {
    "label": "English",
    "short": "EN",
    "path": "/en/",
    "htmlLang": "en",
    "ogLocale": "en_US"
  },
  "ja": {
    "label": "日本語",
    "short": "JA",
    "path": "/ja/",
    "htmlLang": "ja",
    "ogLocale": "ja_JP"
  }
};

export const t = <T,>(value: Localized<T>, locale: Locale): T => value[locale];

/** DOM ids. Components render `id={SECTION_IDS.x}`; nav links are generated from NAV_SECTIONS. */
export const SECTION_IDS = {
  "hero": "top",
  "about": "about",
  "work": "work",
  "showcase": "showcase",
  "others": "others",
  "lab": "lab",
  "contact": "contact"
} as const;
/** Sections reachable from the nav (the hero is "top"; the footer has no anchor). */
export const NAV_SECTIONS = ["about", "work", "showcase", "others", "contact"] as const;

// ─────────────────────────────── profile (language-neutral) ───────────────────────────────

export const profile = {
  "name": "Irfan Adi Yuwono",
  "initials": "IAY",
  "email": "ipangyuwono70@gmail.com",
  "whatsapp": {
    "local": "085725251509",
    "display": "0857 2525 1509"
  },
  "socials": [
    {
      "id": "github",
      "label": "GitHub",
      "url": "https://github.com/ipangyuwono"
    },
    {
      "id": "linkedin",
      "label": "LinkedIn",
      "url": "https://www.linkedin.com/in/irfan-adi-yuwono/"
    }
  ]
} as const;

export function whatsappUrl(locale: Locale, withMessage = true): string {
  const base = `https://wa.me/${toWhatsAppNumber(profile.whatsapp.local)}`;
  return withMessage ? `${base}?text=${encodeURIComponent(contact.whatsappPrefill[locale])}` : base;
}

// ─────────────────────────────── metadata ───────────────────────────────

export const meta = {
  title: {
    id: "Irfan Adi Yuwono — Full Stack Developer",
    en: "Irfan Adi Yuwono — Full Stack Developer",
    ja: "Irfan Adi Yuwono — フルスタック開発者",
  },
  description: {
    id: "Portofolio Irfan Adi Yuwono: Full Stack Developer, penutur bahasa Jepang, dan proprietary trader. Rekayasa perangkat lunak enterprise, sistem logistik, dan web interaktif.",
    en: "Portfolio of Irfan Adi Yuwono: Full Stack Developer, Japanese speaker and proprietary trader. Enterprise software engineering, logistics systems and interactive web.",
    ja: "Irfan Adi Yuwono のポートフォリオ。フルスタック開発者・日本語話者・プロップトレーダー。エンタープライズ開発、物流システム、次世代Web。",
  },
} satisfies Record<string, Localized>;

// ─────────────────────────────── UI chrome ───────────────────────────────

export const ui = {
  "skip": {
    "id": "Lewati ke konten",
    "en": "Skip to content",
    "ja": "本文へスキップ"
  },
  "nav": {
    "about": {
      "id": "Tentang",
      "en": "About",
      "ja": "概要"
    },
    "work": {
      "id": "Karya",
      "en": "Work",
      "ja": "実績"
    },
    "showcase": {
      "id": "Showcase",
      "en": "Showcase",
      "ja": "ショーケース"
    },
    "others": {
      "id": "Lainnya",
      "en": "Others",
      "ja": "その他"
    },
    "lab": {
      "id": "Lab",
      "en": "Lab",
      "ja": "物理ラボ"
    },
    "contact": {
      "id": "Kontak",
      "en": "Contact",
      "ja": "連絡先"
    },
    "home": {
      "id": "Ke atas",
      "en": "Back to top",
      "ja": "トップへ"
    },
    "primary": {
      "id": "Navigasi utama",
      "en": "Primary",
      "ja": "メインナビゲーション"
    },
    "openMenu": {
      "id": "Buka menu",
      "en": "Open menu",
      "ja": "メニューを開く"
    },
    "closeMenu": {
      "id": "Tutup menu",
      "en": "Close menu",
      "ja": "メニューを閉じる"
    },
    "menuLabel": {
      "id": "MENU",
      "en": "MENU",
      "ja": "メニュー"
    },
    "closeLabel": {
      "id": "TUTUP",
      "en": "CLOSE",
      "ja": "閉じる"
    },
    "language": {
      "id": "Bahasa",
      "en": "Language",
      "ja": "言語"
    },
    "whatsapp": {
      "id": "WhatsApp",
      "en": "WhatsApp",
      "ja": "WhatsApp"
    }
  },
  "scroll": {
    "id": "Scroll",
    "en": "Scroll",
    "ja": "スクロール"
  },
  "placeholder": {
    "id": "Placeholder",
    "en": "Placeholder",
    "ja": "プレースホルダー"
  },
  "copyEmail": {
    "id": "Salin Email",
    "en": "Copy Email",
    "ja": "メールをコピー"
  },
  "copyWa": {
    "id": "Salin WA",
    "en": "Copy WhatsApp",
    "ja": "WhatsAppをコピー"
  },
  "copiedToast": {
    "id": "Tersalin ke Clipboard!",
    "en": "Copied to Clipboard!",
    "ja": "クリップボードにコピーしました！"
  },
  "skipIntro": {
    "id": "Tekan ESC untuk lewati",
    "en": "Press ESC to skip",
    "ja": "ESCでスキップ"
  },
  "horizontalGlide": {
    "badge": {
      "id": "LINTAS DIMENSI",
      "en": "CROSS-DIMENSION",
      "ja": "次元交差"
    },
    "prompt": {
      "id": "SCROLL KE BAWAH",
      "en": "SCROLL DOWN",
      "ja": "下へスクロール"
    },
    "work": {
      "id": "03 KARYA",
      "en": "03 WORK",
      "ja": "03 制作実績"
    },
    "showcase": {
      "id": "04 SHOWCASE",
      "en": "04 SHOWCASE",
      "ja": "04 ショーケース"
    },
    "others": {
      "id": "05 LAINNYA",
      "en": "05 OTHERS",
      "ja": "05 その他"
    }
  },
  "introTelemetry": {
    "t1": {
      "id": "Mengompilasi Shader Weave...",
      "en": "Compiling Weave Shaders...",
      "ja": "シェーダーをコンパイル中..."
    },
    "t2": {
      "id": "Sinkronisasi 2400 Node Kinematik...",
      "en": "Linking 2400 Kinematic Nodes...",
      "ja": "2400のノードを接続中..."
    },
    "t3": {
      "id": "Sinkronisasi Arsitektur Multi-DB & API...",
      "en": "Syncing Multi-DB & API Schemas...",
      "ja": "マルチDBとAPI構造を同期中..."
    },
    "t4": {
      "id": "Memvalidasi Protokol Keamanan...",
      "en": "Finalizing Security Protocols...",
      "ja": "セキュリティプロトコルを検証中..."
    },
    "t5": {
      "id": "Sistem Siap // Memasuki Base",
      "en": "System Online // Entering Base",
      "ja": "システム起動完了 // ベースへ侵入"
    }
  }
};

// ─────────────────────────────── hero ───────────────────────────────

export const hero = {
  "role": {
    "id": "Full Stack Developer",
    "en": "Full Stack Developer",
    "ja": "フルスタック開発者"
  },
  "proposition": {
    "id": "Saya membangun produk web end-to-end antarmuka, API, hingga basis data dengan fokus pada performa, keamanan, dan kode yang mudah dirawat.",
    "en": "I build web products end to end — interface, API and database — with a focus on performance, security and code that is easy to maintain.",
    "ja": "インターフェース、API、データベースまで一貫してWebプロダクトを開発します。パフォーマンス、セキュリティ、保守しやすいコードを大切にしています。"
  },
  "ctaWork": {
    "id": "Lihat karya",
    "en": "View work",
    "ja": "実績を見る"
  },
  "availability": {
    "id": "01 / 06 // Terbuka untuk proyek & peluang kerja",
    "en": "01 / 06 // Open to projects & job opportunities",
    "ja": "01 / 06 // プロジェクト・求人のご相談を受付中"
  }
} satisfies Record<string, Localized>;

// ─────────────────────────────── about & expertise ───────────────────────────────

export interface Expertise {
  id: string;
  title: Localized;
  description: Localized;
  chipsLabel?: Localized;
  chips?: readonly string[];
  placeholderNote?: Localized;
}

export interface TimelineItem {
  id: string;
  period: Localized;
  role: Localized;
  institution: Localized;
  description: Localized;
  badge: string;
}

export const about = {
  "heroNumber": "02 / 06",
  "heroKicker": {
    "id": "02 / 06 — Tentang",
    "en": "02 / 06 — About",
    "ja": "02 / 06 — 自己紹介"
  },
  "heroTitle": {
    "id": [
      "Arsitektur",
      "Sistem",
      "Digital"
    ],
    "en": [
      "Digital",
      "Systems",
      "Architecture"
    ],
    "ja": [
      "システム",
      "設計",
      "構造"
    ]
  },
  "heroLead": {
    "id": "Sistem yang rapi, berkeandalan tinggi, dan arsitektur yang tahan uji.",
    "en": "Tidy systems, high reliability, and architecture built to scale.",
    "ja": "スケーラビリティと堅牢性を両立する、整ったシステム設計。"
  },
  "kicker": {
    "id": "01 — Tentang",
    "en": "01 — About",
    "ja": "01 — 自己紹介"
  },
  "heading": {
    "id": "Sistem yang rapi di balik tampilan yang enak dipakai.",
    "en": "Tidy systems behind interfaces that feel good to use.",
    "ja": "使いやすい画面の裏側に、整ったシステムを。"
  },
  "paragraphs": {
    "id": [
      "Saya Irfan Adi Yuwono, Full Stack Developer. Saya suka memegang seluruh alur produk: antarmuka yang jelas, API yang konsisten, dan skema database yang bersih."
    ],
    "en": [
      "I'm Irfan Adi Yuwono, a Full Stack Developer. I like owning the whole product flow: clear interfaces, consistent APIs and clean database schemas."
    ],
    "ja": [
      "Full Stack Developer の Irfan Adi Yuwono です。分かりやすいUI、一貫したAPI、整理されたデータベース設計まで、プロダクトの全体を見ることが好きです。"
    ]
  },
  "expertise": [
    {
      "id": "fullstack",
      "title": {
        "id": "Full Stack Engineering",
        "en": "Full Stack Engineering",
        "ja": "フルスタック工学"
      },
      "description": {
        "id": "Antarmuka modern, API berlatensi rendah, dan skema database relasional dalam satu alur kerja terukur.",
        "en": "Modern interfaces, low-latency APIs and relational database schemas in one measurable workflow.",
        "ja": "最新UI、低レイテンシーAPI、リレーショナルDB設計を測定可能な単一のワークフローで構築。"
      },
      "chipsLabel": {
        "id": "Core Tech Stack",
        "en": "Core Tech Stack",
        "ja": "主要技術スタック"
      },
      "chips": [
        "Next.js",
        "TypeScript",
        "Laravel 12",
        "PHP 8.4",
        "Go",
        "Rust",
        "PostgreSQL",
        "MySQL"
      ]
    },
    {
      "id": "architecture",
      "title": {
        "id": "Systems & Architecture",
        "en": "Systems & Architecture",
        "ja": "システム設計・刷新"
      },
      "description": {
        "id": "Perancangan arsitektur enterprise, pemodelan BPMN, dekomposisi sistem warisan (legacy), dan API berkeandalan tinggi.",
        "en": "Enterprise architecture design, BPMN modeling, legacy system decomposition and high-reliability APIs.",
        "ja": "エンタープライズアーキテクチャ設計、BPMNモデリング、レガシー刷新、高信頼性API開発。"
      },
      "chipsLabel": {
        "id": "Methodologies & Architecture",
        "en": "Methodologies & Architecture",
        "ja": "設計手法・アーキテクチャ"
      },
      "chips": [
        "BPMN 2.0",
        "UML Modeling",
        "Legacy Refactoring",
        "Offline-First PWA",
        "REST API",
        "Docker"
      ]
    },
    {
      "id": "creative_perf",
      "title": {
        "id": "Creative Tech & Performance",
        "en": "Creative Tech & Performance",
        "ja": "クリエイティブ開発・性能"
      },
      "description": {
        "id": "Animasi kinetik 60-120 FPS, WebGL shader native, tipografi presisi, dan optimasi Core Web Vitals tanpa bloat.",
        "en": "Kinetic 60-120 FPS animations, native WebGL shaders, precision typography and zero-bloat Core Web Vitals.",
        "ja": "60-120 FPSキネティックアニメーション、ネイティブWebGLシェーダー、厳格なCore Web Vitals最適化。"
      },
      "chipsLabel": {
        "id": "Graphics & Interactive",
        "en": "Graphics & Interactive",
        "ja": "グラフィックス・インタラクティブ"
      },
      "chips": [
        "Three.js Native",
        "GLSL Shaders",
        "GSAP ScrollTrigger",
        "Web Audio API",
        "Tailwind CSS v4",
        "Core Web Vitals"
      ]
    }
  ] satisfies Expertise[],
  "timelineKicker": {
    "id": "Track Record",
    "en": "Track Record",
    "ja": "経歴"
  },
  "timelineTitle": {
    "id": "Rekam Jejak Profesional & Akademik",
    "en": "Professional & Academic Track Record",
    "ja": "実務経験・学歴タイムライン"
  },
  "timeline": [
    {
      "id": "kayaba",
      "period": {
        "id": "2025 — Sekarang",
        "en": "2025 — Present",
        "ja": "2025年 — 現在"
      },
      "role": {
        "id": "MIS Application Developer Intern",
        "en": "MIS Application Developer Intern",
        "ja": "MIS アプリケーション開発インターン"
      },
      "institution": {
        "id": "PT Kayaba Indonesia (Astra Otoparts Group)",
        "en": "PT Kayaba Indonesia (Astra Otoparts Group)",
        "ja": "PT Kayaba Indonesia（アストラ・オトパーツ・グループ）"
      },
      "description": {
        "id": "Section Application Non-BaaN. Memimpin refactoring enterprise web & mobile logistik (PHP Native ke Laravel 12 & PHP 8.4), integrasi barcode scanner gudang, dan optimasi arsitektur multi-database.",
        "en": "Section Application Non-BaaN. Led enterprise web & mobile warehouse refactoring (legacy PHP to Laravel 12 & PHP 8.4), barcode scanner integration and multi-DB optimization.",
        "ja": "Non-BaaN アプリケーション担当。倉庫管理エンタープライズWeb・モバイルの刷新（レガシーPHPからLaravel 12/PHP 8.4へ）、バーコードスキャナー連携、マルチDB最適化を主導。"
      },
      "badge": "ENTERPRISE"
    },
    {
      "id": "hyundai-lead",
      "period": {
        "id": "2025",
        "en": "2025",
        "ja": "2025年"
      },
      "role": {
        "id": "Ketua Pelaksana Kunjungan Industri",
        "en": "Project Lead — Industrial Visit",
        "ja": "産業視察 実行委員長"
      },
      "institution": {
        "id": "Politeknik STMI Jakarta ke PT Hyundai Motor Manufacturing Indonesia",
        "en": "Politeknik STMI Jakarta to PT Hyundai Motor Manufacturing Indonesia",
        "ja": "STMI工科大学 → 現代自動車インドネシア（HMMI）"
      },
      "description": {
        "id": "Memimpin perencanaan, negosiasi kemitraan, dan tata kelola operasional kunjungan industri teknologi manufaktur otomotif dan robotika perakitan berstandar internasional.",
        "en": "Led planning, partnership negotiations and operations for the industrial technology visit to Hyundai's advanced automotive manufacturing and robotics facility.",
        "ja": "現代自動車（HMMI）の最先端スマートファクトリーおよび自動車ロボット工学の産業視察を企画・統括。"
      },
      "badge": "LEADERSHIP"
    },
    {
      "id": "stmi",
      "period": {
        "id": "2021 — 2025",
        "en": "2021 — 2025",
        "ja": "2021年 — 2025年"
      },
      "role": {
        "id": "Sarjana Terapan (D4) Sistem Informasi Industri Otomotif",
        "en": "B.App.Sc. in Automotive Industrial Information Systems",
        "ja": "自動車産業情報システム 学士（応用）"
      },
      "institution": {
        "id": "Politeknik STMI Jakarta — Kementerian Perindustrian RI",
        "en": "Politeknik STMI Jakarta — Ministry of Industry of Republic of Indonesia",
        "ja": "STMI工科大学（インドネシア共和国工業省直属）"
      },
      "description": {
        "id": "Fokus kurikulum: Pemodelan Proses Bisnis (BPMN 2.0), Rekayasa Perangkat Lunak Industri, Supply Chain Integration, dan Arsitektur Database Enterprise.",
        "en": "Curriculum focus: Business Process Modeling (BPMN 2.0), Industrial Software Engineering, Supply Chain Integration and Enterprise Database Architecture.",
        "ja": "主要履修分野：ビジネスプロセスモデリング（BPMN 2.0）、産業向けソフトウェア工学、サプライチェーン統合、企業データベース設計。"
      },
      "badge": "DEGREE"
    }
  ] satisfies TimelineItem[],
};

// ─────────────────────────────── selected work ───────────────────────────────

export interface CaseStudySection {
  background: Localized;
  architecture: Localized;
  challenges: Localized;
  impact: Localized;
}

export type ProjectAccent = "crimson" | "volt" | "bone";

export interface ProjectMedia {
  id: string;
  src: string;
  width: number;
  height: number;
  placeholder: boolean;
  focal?: string;
  alt: Localized;
  caption?: Localized;
}

export interface Project {
  slug: string;
  code: string;
  accent: ProjectAccent;
  year: string;
  placeholder: boolean;
  category: "ENTERPRISE" | "FULL-STACK" | "3D / WEBGL";
  status: "PRODUCTION" | "ENTERPRISE" | "OPEN SOURCE";
  cover: ProjectMedia;
  screenshots: readonly ProjectMedia[];
  title: Localized;
  tagline: Localized;
  summary: Localized;
  role: Localized;
  problem?: Localized;
  approach?: Localized;
  outcome?: Localized;
  stack: readonly string[];
  links?: { live?: string; repo?: string };
}

export const work = {
  heroNumber: "03 / 06",
  careerStartYear: undefined as number | undefined,
  startDate: undefined as string | undefined,
  heroKicker: {"id":"03 / 06 — Karya","en":"03 / 06 — Work","ja":"03 / 06 — 制作実績"},
  heroTitle: {"id":["Katalog","Karya","Produksi"],"en":["Selected","Production","Works"],"ja":["制作","実績","一覧"]},
  heroLead: {"id":"Eksplorasi sistem berskala penuh dari barcode logistik hingga web 3D.","en":"Full-scale production systems from enterprise logistics to 3D spaces.","ja":"納品基幹システムから3D表現まで、本番稼働する開発実績。"},
  kicker: {"id":"02 — Karya","en":"02 — Work","ja":"02 — 実績"},
  heading: {"id":"Karya pilihan","en":"Selected work","ja":"主な実績"},
  intro: {"id":"Studi kasus rekayasa perangkat lunak nyata: arsitektur sistem, tantangan teknis, dan dampak terukur.","en":"Real-world software engineering case studies: system architecture, technical hurdles and measurable impact.","ja":"実務ソフトウェア工学の事例：システムアーキテクチャ、技術的課題、測定可能な成果。"},
  coverflowControls: {
  "carouselLabel": {
    "id": "Galeri 3D Universe Shard",
    "en": "3D Universe Shard Showcase",
    "ja": "3D Universe Shard 作品一覧"
  },
  "buildPrefix": {
    "id": "BUILD",
    "en": "BUILD",
    "ja": "BUILD"
  },
  "prev": {
    "id": "Project sebelumnya",
    "en": "Previous project",
    "ja": "前のプロジェクト"
  },
  "next": {
    "id": "Project berikutnya",
    "en": "Next project",
    "ja": "次のプロジェクト"
  },
  "openDetail": {
    "id": "Buka detail",
    "en": "Open detail",
    "ja": "詳細を見る"
  },
  "cardAria": {
    "id": "Pilih atau buka",
    "en": "Select or open",
    "ja": "選択・詳細を開く"
  },
  "posOf": {
    "id": "dari",
    "en": "of",
    "ja": "/"
  },
  "closeDialog": {
    "id": "Tutup detail project",
    "en": "Close project dialog",
    "ja": "プロジェクト詳細を閉じる"
  },
  "closeText": {
    "id": "Tutup",
    "en": "Close",
    "ja": "閉じる"
  },
  "galleryHeading": {
    "id": "Cuplikan Layar",
    "en": "Screenshots",
    "ja": "スクリーンショット"
  },
  "zoomHint": {
    "id": "Klik untuk perbesar",
    "en": "Click to enlarge",
    "ja": "クリックで拡大"
  },
  "closeLightbox": {
    "id": "Kembali ke detail",
    "en": "Back to detail",
    "ja": "詳細に戻る"
  }
},
  driftControls: {
  "stageAria": {
    "id": "Galeri Orbit Proyek IT",
    "en": "3D Orbit IT Project Gallery",
    "ja": "3D軌道 ITプロジェクトギャラリー"
  },
  "listAria": {
    "id": "Daftar proyek dalam orbit",
    "en": "Orbiting projects list",
    "ja": "軌道配置プロジェクト一覧"
  },
  "ctaOpenFirst": {
    "id": "Jelajahi Karya",
    "en": "Explore Works",
    "ja": "実績を開く"
  },
  "openCardSuffix": {
    "id": "buka detail",
    "en": "open detail",
    "ja": "詳細を開く"
  },
  "projectsCountUnit": {
    "id": "PROYEK",
    "en": "PROJECTS",
    "ja": "件の実績"
  },
  "sinceLabel": {
    "id": "SINCE",
    "en": "SINCE",
    "ja": "SINCE"
  },
  "daysLabel": {
    "id": "DAYS",
    "en": "DAYS",
    "ja": "DAYS"
  },
  "fallbackNote": {
    "id": "Tampilan daftar statis aktif saat JavaScript tidak tersedia.",
    "en": "Static list fallback active without JavaScript.",
    "ja": "JavaScript無効時の静的プロジェクト一覧です。"
  }
},
  labels: {
  "problem": {
    "id": "Masalah",
    "en": "Problem",
    "ja": "課題"
  },
  "approach": {
    "id": "Pendekatan",
    "en": "Approach",
    "ja": "アプローチ"
  },
  "role": {
    "id": "Peran",
    "en": "Role",
    "ja": "役割"
  },
  "outcome": {
    "id": "Hasil",
    "en": "Outcome",
    "ja": "成果"
  },
  "stack": {
    "id": "Teknologi",
    "en": "Stack",
    "ja": "技術"
  },
  "year": {
    "id": "Tahun",
    "en": "Year",
    "ja": "年"
  }
},
  links: {
  "repo": {
    "id": "Kode di GitHub",
    "en": "Code on GitHub",
    "ja": "GitHubでコードを見る"
  },
  "live": {
    "id": "Live demo",
    "en": "Live demo",
    "ja": "デモを見る"
  }
},
  projects: [
  {
    "slug": "delivery-note-kayaba",
    "code": "EARTH-01",
    "accent": "crimson",
    "year": "2025",
    "placeholder": false,
    "category": "ENTERPRISE",
    "status": "PRODUCTION",
    "cover": {
      "id": "delivery-note-cover",
      "src": "/projects/delivery-note-kayaba/cover.svg",
      "width": 600,
      "height": 800,
      "placeholder": true,
      "alt": {
        "id": "Sampul placeholder proyek Delivery Note Enterprise System dengan tema garis barcode merah crimson",
        "en": "Placeholder cover for Delivery Note Enterprise System featuring crimson barcode geometry",
        "ja": "納品書エンタープライズシステムの深紅バーコードデザイン・プレースホルダー表紙"
      }
    },
    "screenshots": [
      {
        "id": "dn-shot-1",
        "src": "/projects/delivery-note-kayaba/shot-01.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder alur pemindaian barcode distribusi gudang Delivery Note",
          "en": "Placeholder screen for warehouse barcode delivery dispatch flow",
          "ja": "倉庫バーコード納品フローのプレースホルダー画面"
        },
        "caption": {
          "id": "Pemindaian barcode hardware terhubung langsung ke validasi delivery note gudang.",
          "en": "Hardware barcode capture wired directly into warehouse delivery note validation.",
          "ja": "バーコードスキャナー入力を倉庫の納品書検証へ直接接続したフロー。"
        }
      },
      {
        "id": "dn-shot-2",
        "src": "/projects/delivery-note-kayaba/shot-02.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder log transaksi MySQL delivery note terpusat",
          "en": "Placeholder screen for centralized MySQL delivery transaction ledger",
          "ja": "一元管理MySQL納品トランザクションログのプレースホルダー画面"
        },
        "caption": {
          "id": "Pencatatan terpusat untuk verifikasi fisik barang dan rekapitulasi distribusi pabrik.",
          "en": "Centralized transactional recording for physical verification and factory dispatch summaries.",
          "ja": "実物照合と出荷集計を一元記録するトランザクション管理画面。"
        }
      },
      {
        "id": "dn-shot-3",
        "src": "/projects/delivery-note-kayaba/shot-03.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder arsitektur Laravel 12 dan PHP 8.4 hasil refactoring sistem warisan",
          "en": "Placeholder overview of refactored Laravel 12 and PHP 8.4 kernel module",
          "ja": "Laravel 12およびPHP 8.4へ刷新された構造のプレースホルダー画面"
        },
        "caption": {
          "id": "Migrasi bertahap dari PHP Native ke Laravel 12 dan Tabler UI secara terstruktur.",
          "en": "Structured incremental migration from legacy PHP Native to Laravel 12 and Tabler UI.",
          "ja": "レガシーPHPからLaravel 12およびTabler UIへの段階的な構造刷新。"
        }
      }
    ],
    "title": {
      "id": "Delivery Note Enterprise System — PT Kayaba Indonesia",
      "en": "Delivery Note Enterprise System — PT Kayaba Indonesia",
      "ja": "納品書エンタープライズシステム — PT Kayaba Indonesia"
    },
    "tagline": {
      "id": "Refactoring logistik gudang PHP Native ke Laravel 12 & barcode scanner real-time",
      "en": "Warehouse logistics refactoring from legacy PHP to Laravel 12 & barcode integration",
      "ja": "レガシーPHP倉庫物流のLaravel 12刷新＆リアルタイムバーコード連携"
    },
    "summary": {
      "id": "Refactoring sistem logistik gudang dari PHP Native warisan ke Laravel 12 dan PHP 8.4 dengan integrasi barcode scanner real-time.",
      "en": "Warehouse logistics refactoring from legacy PHP Native to Laravel 12 & PHP 8.4 with real-time barcode scanner integration.",
      "ja": "レガシーなPHP Native倉庫物流システムをLaravel 12およびPHP 8.4へと刷新し、リアルタイムバーコードスキャンを統合。"
    },
    "role": {
      "id": "Full Stack Application Developer",
      "en": "Full Stack Application Developer",
      "ja": "フルスタックアプリケーション開発者"
    },
    "problem": {
      "id": "Sistem lama berbasis PHP Native sulit dirawat, pencatatan manual rentan human error, dan proses rekapitulasi distribusi barang di gudang lambat.",
      "en": "Legacy PHP Native architecture was unmaintainable, manual data entry suffered human error, and warehouse goods reconciliation was slow.",
      "ja": "レガシーなPHP Native構成は保守が困難で、手入力によるミスや倉庫での物品照合作業の遅延が発生していました。"
    },
    "approach": {
      "id": "Arsitektur MVC Laravel 12 modern dengan Eloquent ORM, skema relasional MySQL transaksional, penangkap event barcode scanner, dan refactoring bertahap.",
      "en": "Modern Laravel 12 MVC with Eloquent ORM, transactional MySQL relational schema, hardware barcode capture, and incremental refactoring.",
      "ja": "Eloquent ORMを備えたLaravel 12 MVC構造、トランザクションMySQL設計、バーコードイベント処理、段階的コード刷新を採用。"
    },
    "outcome": {
      "id": "Memangkas langkah verifikasi manual di gudang, menjaga konsistensi data terpusat, dan memudahkan pemeliharaan modul logistik.",
      "en": "Cut manual warehouse verification steps, enforced centralized relational consistency, and simplified logistics module maintenance.",
      "ja": "倉庫での手動照合工程を簡略化し、一元的なデータ整合性と高い保守性を確立しました。"
    },
    "stack": [
      "Laravel 12",
      "PHP 8.4",
      "MySQL",
      "Tabler UI",
      "Tailwind CSS",
      "Barcode API"
    ],
    "links": {}
  },
  {
    "slug": "kayaba-training-center-lms",
    "code": "EARTH-02",
    "accent": "volt",
    "year": "2025",
    "placeholder": false,
    "category": "ENTERPRISE",
    "status": "PRODUCTION",
    "cover": {
      "id": "ktc-lms-cover",
      "src": "/projects/kayaba-training-center-lms/cover.svg",
      "width": 600,
      "height": 800,
      "placeholder": true,
      "alt": {
        "id": "Sampul placeholder Kayaba Training Center Integrated LMS dengan topologi multi-database biru volt",
        "en": "Placeholder cover for Kayaba Training Center Integrated LMS featuring electric blue multi-DB topology",
        "ja": "Kayaba Training Center統合型LMSのマルチDBトポロジー・プレースホルダー表紙"
      }
    },
    "screenshots": [
      {
        "id": "lms-shot-1",
        "src": "/projects/kayaba-training-center-lms/shot-01.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder perutean koneksi multi-database antar divisi pada LMS",
          "en": "Placeholder diagram for divisional multi-database connection resolver in the LMS",
          "ja": "LMS部門別マルチデータベース接続ルーターのプレースホルダー画面"
        },
        "caption": {
          "id": "Isolasi data peserta pelatihan lintas divisi melalui resolver koneksi multi-database.",
          "en": "Divisional employee record isolation routed through Laravel multi-database resolvers.",
          "ja": "部門別の研修データをマルチデータベース接続で安全に分離管理。"
        }
      },
      {
        "id": "lms-shot-2",
        "src": "/projects/kayaba-training-center-lms/shot-02.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder engine pembuat sertifikat digital PDF otomatis",
          "en": "Placeholder preview of automated vector certificate generation queue",
          "ja": "自動デジタル認定証生成エンジンのプレースホルダー画面"
        },
        "caption": {
          "id": "Penerbitan sertifikat digital otomatis berbekal verifikasi QR code untuk peserta lulus.",
          "en": "Automated digital credential generation with QR verification upon course completion.",
          "ja": "コース修了と同時にQRコード検証付きデジタル認定証を自動生成。"
        }
      },
      {
        "id": "lms-shot-3",
        "src": "/projects/kayaba-training-center-lms/shot-03.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder integrasi alur pembayaran Midtrans QRIS",
          "en": "Placeholder workflow for Midtrans QRIS payment webhook verification",
          "ja": "Midtrans QRIS決済Webhook連携フローのプレースホルダー画面"
        },
        "caption": {
          "id": "Integrasi verifikasi pembayaran Midtrans QRIS otomatis untuk pendaftaran pelatihan eksternal.",
          "en": "Automated Midtrans QRIS webhook confirmation powering external participant enrollment.",
          "ja": "外部受講者の登録決済を自動確認するMidtrans QRIS Webhook連携。"
        }
      }
    ],
    "title": {
      "id": "Kayaba Training Center Integrated LMS",
      "en": "Kayaba Training Center Integrated LMS",
      "ja": "Kayaba Training Center 統合型LMS"
    },
    "tagline": {
      "id": "LMS enterprise multi-database, sertifikat digital otomatis & Midtrans QRIS",
      "en": "Enterprise multi-DB LMS with automated certificate engine & Midtrans QRIS",
      "ja": "マルチDB構成・自動認定証生成＆Midtrans QRIS決済統合LMS"
    },
    "summary": {
      "id": "Learning Management System enterprise dengan arsitektur multi-database untuk pelatihan karyawan, automated certificate engine, dan pembayaran Midtrans QRIS.",
      "en": "Enterprise Learning Management System with multi-database architecture for employee training, automated certificate engine and Midtrans QRIS payments.",
      "ja": "従業員研修向けマルチDB構成、自動認定証生成エンジン、Midtrans QRIS決済を統合したLMSプラットフォーム。"
    },
    "role": {
      "id": "Lead Backend & System Architect",
      "en": "Lead Backend & System Architect",
      "ja": "リードバックエンド兼システムアーキテクト"
    },
    "problem": {
      "id": "Pelatihan karyawan dan pelacakan kompetensi terfragmentasi di berbagai divisi tanpa standarisasi sertifikasi dan alur evaluasi terpusat.",
      "en": "Employee training and competency records were fragmented across divisions, lacking standardized certification and centralized evaluation.",
      "ja": "社員研修や資格管理が部門ごとに分断され、標準化された修了認定や評価フローが存在していませんでした。"
    },
    "approach": {
      "id": "Arsitektur multi-database terisolasi per entitas, queue worker latar belakang untuk rendering sertifikat PDF, antarmuka Alpine.js ringan, dan verifikator webhook Midtrans QRIS.",
      "en": "Isolated multi-database schema resolution, background workers for PDF certificate rendering, Alpine.js UI, and Midtrans QRIS webhook handling.",
      "ja": "マルチDB設計によるデータ分離、証明書生成用の非同期キュー、軽量なAlpine.js UI、Midtrans QRIS Webhook検証を構築。"
    },
    "outcome": {
      "id": "Menyatukan distribusi materi, evaluasi kuis, dan penerbitan sertifikat digital terverifikasi QR dalam satu portal terpadu.",
      "en": "Unified training content delivery, quiz evaluation, and QR-verified digital credentials inside a single portal.",
      "ja": "教材配信、テスト評価、QRコード検証付き認定証発行を単一の社内ポータルへ統合しました。"
    },
    "stack": [
      "Laravel",
      "Multi-DB",
      "Midtrans QRIS",
      "REST API",
      "Alpine.js",
      "MySQL"
    ],
    "links": {}
  },
  {
    "slug": "kas-kunjungan-industri-smk",
    "code": "EARTH-03",
    "accent": "bone",
    "year": "2025",
    "placeholder": false,
    "category": "FULL-STACK",
    "status": "PRODUCTION",
    "cover": {
      "id": "smk-kas-cover",
      "src": "/projects/kas-kunjungan-industri-smk/cover.svg",
      "width": 600,
      "height": 800,
      "placeholder": true,
      "alt": {
        "id": "Sampul placeholder Kas Kunjungan Industri SMK Bisma Kersana bergaya duotone monokrom hangat",
        "en": "Placeholder cover for Industrial Visit Finance Platform styled in warm monochrome duotone",
        "ja": "産業視察会計プラットフォームのモノクロデュオトーン・プレースホルダー表紙"
      }
    },
    "screenshots": [
      {
        "id": "kas-shot-1",
        "src": "/projects/kas-kunjungan-industri-smk/shot-01.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder dashboard pembukuan angsuran Admin dan Bendahara",
          "en": "Placeholder dashboard showing real-time installment ledger reconciliation",
          "ja": "リアルタイム分割納入台帳ダッシュボードのプレースホルダー画面"
        },
        "caption": {
          "id": "Dashboard multi-role untuk pencatatan angsuran oleh Bendahara dan verifikasi Admin.",
          "en": "Multi-role ledger balancing Treasurer entries with Admin verification.",
          "ja": "会計担当による入金入力と管理者による承認を分担するマルチロール台帳。"
        }
      },
      {
        "id": "kas-shot-2",
        "src": "/projects/kas-kunjungan-industri-smk/shot-02.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder kebijakan keamanan Row Level Security Supabase PostgreSQL",
          "en": "Placeholder diagram of Supabase PostgreSQL Row Level Security RBAC matrix",
          "ja": "Supabase PostgreSQL RLS権限制御マップのプレースホルダー画面"
        },
        "caption": {
          "id": "Kebijakan Row Level Security (RLS) PostgreSQL memastikan kontrol akses per peran.",
          "en": "PostgreSQL Row Level Security policies enforcing per-role data boundaries.",
          "ja": "PostgreSQLの行レベルセキュリティ（RLS）によるロール別アクセス制御。"
        }
      },
      {
        "id": "kas-shot-3",
        "src": "/projects/kas-kunjungan-industri-smk/shot-03.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder pemicu email tanda terima otomatis via Brevo API",
          "en": "Placeholder schematic for automated digital receipt emails dispatched through Brevo",
          "ja": "Brevo API自動領収書メール配信パイプラインのプレースホルダー画面"
        },
        "caption": {
          "id": "Pengiriman tanda terima pembayaran digital ke email secara otomatis via Brevo API.",
          "en": "Automated digital receipt confirmation emails dispatched via Brevo API.",
          "ja": "入金確定と同時にBrevo API経由でデジタル領収書メールを自動送信。"
        }
      }
    ],
    "title": {
      "id": "Kas Kunjungan Industri — SMK Bisma Kersana",
      "en": "Industrial Visit Finance Platform — SMK Bisma Kersana",
      "ja": "産業視察会計プラットフォーム — SMK Bisma Kersana"
    },
    "tagline": {
      "id": "Manajemen kas & angsuran real-time multi-role · Next.js, Supabase & Brevo API",
      "en": "Multi-role real-time installment finance app with Next.js, Supabase & Brevo API",
      "ja": "Next.js × Supabase × Brevo APIによるリアルタイム分割納入会計管理"
    },
    "summary": {
      "id": "Aplikasi manajemen kas dan pembayaran kunjungan industri real-time dengan multi-role dashboard (Admin & Bendahara), database Supabase, dan notifikasi email via Brevo API.",
      "en": "Real-time industrial visit financial management app with multi-role dashboards (Admin & Treasurer), Supabase database and Brevo API email notifications.",
      "ja": "産業視察の学納金をリアルタイム管理する会計アプリ。管理者・会計担当のマルチロール、Supabase、Brevo API通知を統合。"
    },
    "role": {
      "id": "Full Stack Developer",
      "en": "Full Stack Developer",
      "ja": "フルスタック開発者"
    },
    "problem": {
      "id": "Pencatatan angsuran manual di buku kas rentan menimbulkan selisih data antar pencatat dan menyulitkan pelacakan sisa pembayaran.",
      "en": "Manual paper ledger tracking across installments led to reconciliation mismatches and delayed status checks.",
      "ja": "紙の台帳による分割納入管理では担当間の突合不一致や残高確認の遅れが発生しやすい課題がありました。"
    },
    "approach": {
      "id": "Next.js App Router dikombinasikan dengan PostgreSQL Supabase berproteksi RLS, pemisahan wewenang Admin & Bendahara, serta trigger email transaksional Brevo API.",
      "en": "Next.js App Router backed by RLS-protected Supabase PostgreSQL, separate Admin/Treasurer permissions, and Brevo transactional email hooks.",
      "ja": "RLS有効化Supabase PostgreSQLとNext.js App Router、管理者・会計ロール分離、Brevoメール通知フックを統合。"
    },
    "outcome": {
      "id": "Rekonsiliasi kas berjalan transparan dan real-time, dengan tanda terima terkirim otomatis setelah pencatatan.",
      "en": "Delivered transparent real-time cash reconciliation with automated email payment receipts upon verification.",
      "ja": "リアルタイムで透明性の高い会計突合と自動領収書メール配信体制を構築しました。"
    },
    "stack": [
      "Next.js",
      "TypeScript",
      "Supabase",
      "Tailwind CSS",
      "Brevo API",
      "PostgreSQL"
    ],
    "links": {
      "repo": "https://github.com/ipangyuwono",
        "live": process.env.NEXT_PUBLIC_SITE_URL || undefined
    }
  },
  {
    "slug": "multiverse-cyber-weave",
    "code": "EARTH-04",
    "accent": "crimson",
    "year": "2026",
    "placeholder": false,
    "category": "3D / WEBGL",
    "status": "OPEN SOURCE",
    "cover": {
      "id": "weave-cover",
      "src": "/projects/multiverse-cyber-weave/cover.svg",
      "width": 600,
      "height": 800,
      "placeholder": true,
      "alt": {
        "id": "Sampul placeholder Multiverse Cyber-Weave dengan lintasan kurva Three.js dan aksen merah crimson",
        "en": "Placeholder cover for Multiverse Cyber-Weave highlighting Three.js spline curves and crimson accent",
        "ja": "Multiverse Cyber-WeaveのThree.js軌道・プレースホルダー表紙"
      }
    },
    "screenshots": [
      {
        "id": "weave-shot-1",
        "src": "/projects/multiverse-cyber-weave/shot-01.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder jalur kamera 3D kurva CatmullRom yang digerakkan oleh scroll",
          "en": "Placeholder visualization of scroll-driven 3D CatmullRom spline camera trajectory",
          "ja": "スクロール連動3D CatmullRomカメラ軌道のプレースホルダー画面"
        },
        "caption": {
          "id": "Kamera WebGL mengikuti kurva CatmullRom 3D tersinkron dengan posisi [data-station] halaman.",
          "en": "WebGL camera travels along a 3D CatmullRom spline anchored to DOM [data-station] sections.",
          "ja": "DOMの[data-station]セクションと同期してCatmullRom 3D軌道上をカメラが移動。"
        }
      },
      {
        "id": "weave-shot-2",
        "src": "/projects/multiverse-cyber-weave/shot-02.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder geometri jaring gerbang Frenet frame dalam shader native",
          "en": "Placeholder projection of Frenet-Serret radial gate geometry in native WebGL shaders",
          "ja": "ネイティブWebGLシェーダーのFrenetフレーム空間ゲート投影図"
        },
        "caption": {
          "id": "Render loop Three.js imperatif murni tanpa wrapper React-Three-Fiber dengan gerbang prosedural.",
          "en": "Pure imperative Three.js loop without R3F overhead driving procedural radial gates.",
          "ja": "R3Fを使わない純粋なThree.js命令的ループとプロシージャル幾何ゲート描画。"
        }
      },
      {
        "id": "weave-shot-3",
        "src": "/projects/multiverse-cyber-weave/shot-03.svg",
        "width": 1280,
        "height": 800,
        "placeholder": true,
        "alt": {
          "id": "Placeholder QualityGovernor adaptif dan header CSP ketat pada static export",
          "en": "Placeholder diagram for adaptive QualityGovernor tiers and strict static export CSP",
          "ja": "適応型QualityGovernorおよび厳格な静的CSP構成のプレースホルダー画面"
        },
        "caption": {
          "id": "QualityGovernor menyesuaikan detail partikel dan menjeda render loop saat tab tersembunyi.",
          "en": "Adaptive QualityGovernor scales visual density smoothly and pauses rendering when the tab hides.",
          "ja": "端末性能に応じて品質を自動調整し、非表示タブでは描画ループを停止する設計。"
        }
      }
    ],
    "title": {
      "id": "Multiverse Cyber-Weave Portfolio",
      "en": "Multiverse Cyber-Weave Portfolio",
      "ja": "Multiverse Cyber-Weave ポートフォリオ"
    },
    "tagline": {
      "id": "Scene 3D Three.js digerakkan scroll, static export 3 bahasa & CSP ketat",
      "en": "Scroll-driven Three.js scene packaged as a strict-CSP 3-locale static export",
      "ja": "スクロール連動Three.jsと3言語対応・厳格CSPの静的ポートフォリオ"
    },
    "summary": {
      "id": "Portofolio interaktif dengan scene 3D yang bergerak mengikuti scroll, dibangun sebagai situs statis yang cepat dan aman.",
      "en": "An interactive portfolio whose 3D scene travels with the scroll, built as a fast, secure static site.",
      "ja": "スクロールに合わせて3Dシーンが動く、高速で安全な静的サイトとして作ったインタラクティブなポートフォリオ。"
    },
    "role": {
      "id": "Desain & Pengembangan End-to-End",
      "en": "End-to-End Design & Engineering",
      "ja": "設計・デザイン・開発一貫担当"
    },
    "problem": {
      "id": "Portofolio web 3D sering terasa berat di perangkat standar atau mengorbankan keterbacaan teks serta kebijakan keamanan.",
      "en": "3D web portfolios often bloat frame budgets on modest devices or sacrifice typography legibility and security policies.",
      "ja": "3D Webポートフォリオは描画負荷が高くなりやすく、文章の可読性やセキュリティ要件と両立しづらい課題があります。"
    },
    "approach": {
      "id": "Static export Next.js 16 dengan Three.js imperatif murni, GSAP ScrollTrigger sync, QualityGovernor adaptif, dukungan 3 bahasa, dan generator hash CSP per halaman.",
      "en": "Next.js 16 static export pairing pure imperative Three.js, GSAP ScrollTrigger alignment, adaptive QualityGovernor, and per-page CSP hashes.",
      "ja": "Next.js 16静的出力に純粋なThree.js、GSAP同期、適応型QualityGovernor、ページ別CSPハッシュ生成を統合。"
    },
    "outcome": {
      "id": "Halaman statis berkeamanan tinggi tanpa inline style, menjaga kelancaran interaksi sekaligus fallback penuh pada preferensi reduced-motion.",
      "en": "Delivers zero-inline-style static output with adaptive tier degradation and clean reduced-motion fallbacks.",
      "ja": "インラインスタイル不使用の安全な静的配信と、端末性能およびreduced-motion設定への柔軟な追従を実現。"
    },
    "stack": [
      "Next.js 16",
      "TypeScript",
      "Three.js",
      "GSAP",
      "Tailwind CSS v4",
      "Cloudflare Pages"
    ],
    "links": {
      "repo": "https://github.com/ipangyuwono"
    }
  }
] satisfies Project[],
};

// ─────────────────────────────── video showcase ───────────────────────────────

export interface ReelCallout {
  /** Normalized horizontal coordinate inside the 16:9 monitor frame (0..100%). */
  x: number;
  /** Normalized vertical coordinate inside the 16:9 monitor frame (0..100%). */
  y: number;
  side: "left" | "right";
  label: Localized;
}

export interface ReelChapter {
  id: string;
  code: string;
  shortLabel: Localized;
  type: "video" | "image" | "live";
  title: Localized;
  summary: Localized;
  stack: readonly string[];
  role: Localized;
  media: {
    src: string;
    poster: string;
    placeholder: boolean;
  };
  callouts: readonly ReelCallout[];
}

const SHOWCASE_VIDEO_SOURCE = {
  "src": "/media/showcase.mp4",
  "poster": "/media/poster-barcode.svg",
  "placeholder": true
} as const;

export const showcase = {
  heroNumber: "04 / 06",
  heroKicker: {"id":"04 / 06 — Showcase","en":"04 / 06 — Showcase","ja":"04 / 06 — ショーケース"},
  heroTitle: {"id":["Komputasi","Visual","Gerak"],"en":["Visual","Motion","Computing"],"ja":["動的","演出","展示"]},
  heroLead: {"id":"Laboratorium grafis interaktif, simulasi partikel, dan akselerasi GPU.","en":"Interactive graphics laboratory, particle weave, and GPU acceleration.","ja":"GPUアクセラレーションによる、60FPSの動的インタラクション。"},
  chapters: [
  {
    "id": "barcode-workflow",
    "code": "01",
    "shortLabel": {
      "id": "01 BARCODE WORKFLOW",
      "en": "01 BARCODE WORKFLOW",
      "ja": "01 バーコード検証"
    },
    "type": "video",
    "title": {
      "id": "Alur Verifikasi Barcode Gudang Kayaba",
      "en": "Kayaba Warehouse Barcode Verification Flow",
      "ja": "Kayaba 倉庫バーコード検証フロー"
    },
    "summary": {
      "id": "Pemindaian kanban dan nomor komponen secara berurutan dengan umpan balik audit real-time di lini gudang.",
      "en": "Dual-stage kanban and part-number verification delivering real-time floor audit feedback.",
      "ja": "かんばん番号と部品コードを二段階で照合し、倉庫現場に即時監査フィードバックを返却。"
    },
    "stack": [
      "Laravel 12",
      "MySQL",
      "REST API",
      "Industrial PDA"
    ],
    "role": {
      "id": "MIS Application Developer Intern",
      "en": "MIS Application Developer Intern",
      "ja": "MIS アプリ開発インターン"
    },
    "media": {
      "src": "/media/showcase.mp4",
      "poster": "/media/poster-barcode.svg",
      "placeholder": true
    },
    "callouts": [
      {
        "x": 22,
        "y": 34,
        "side": "left",
        "label": {
          "id": "Input Scanner Optik",
          "en": "Optical Scan Input",
          "ja": "光学スキャン入力"
        }
      },
      {
        "x": 52,
        "y": 50,
        "side": "left",
        "label": {
          "id": "Validasi Kanban & Part",
          "en": "Kanban & Part Check",
          "ja": "かんばん・部品照合"
        }
      },
      {
        "x": 78,
        "y": 66,
        "side": "right",
        "label": {
          "id": "Audit Trail Real-Time",
          "en": "Real-Time Audit Log",
          "ja": "リアルタイム監査記録"
        }
      }
    ]
  },
  {
    "id": "lms-architecture",
    "code": "02",
    "shortLabel": {
      "id": "02 LMS ARCHITECTURE",
      "en": "02 LMS ARCHITECTURE",
      "ja": "02 LMS構造設計"
    },
    "type": "image",
    "title": {
      "id": "Arsitektur Multi-DB LMS & Engine Sertifikat",
      "en": "Multi-DB LMS & Automated Certificate Engine",
      "ja": "マルチDB統合LMS＆認定証発行エンジン"
    },
    "summary": {
      "id": "Isolasi skema multi-database, queue worker rendering sertifikat PDF, dan verifikasi webhook Midtrans QRIS.",
      "en": "Isolated multi-database schema routing paired with asynchronous PDF credentials and Midtrans QRIS webhooks.",
      "ja": "分離型マルチDBルーティング、非同期PDF認定証生成、Midtrans QRIS Webhook検証を統合。"
    },
    "stack": [
      "Laravel",
      "Multi-DB",
      "Midtrans QRIS",
      "Alpine.js"
    ],
    "role": {
      "id": "Lead Backend & System Architect",
      "en": "Lead Backend & System Architect",
      "ja": "リードバックエンド兼設計"
    },
    "media": {
      "src": "/media/poster-lms.svg",
      "poster": "/media/poster-lms.svg",
      "placeholder": true
    },
    "callouts": [
      {
        "x": 20,
        "y": 36,
        "side": "left",
        "label": {
          "id": "Isolasi Multi-Database",
          "en": "Isolated Multi-DB",
          "ja": "マルチDB分離構成"
        }
      },
      {
        "x": 54,
        "y": 50,
        "side": "right",
        "label": {
          "id": "Worker Sertifikat PDF",
          "en": "PDF Queue Worker",
          "ja": "PDF証明書キュー"
        }
      },
      {
        "x": 79,
        "y": 64,
        "side": "right",
        "label": {
          "id": "Webhook Midtrans QRIS",
          "en": "Midtrans QRIS Hook",
          "ja": "QRIS Webhook検証"
        }
      }
    ]
  },
  {
    "id": "weave-shader-lab",
    "code": "03",
    "shortLabel": {
      "id": "03 LIVE SHADER LAB",
      "en": "03 LIVE SHADER LAB",
      "ja": "03 シェーダー実験室"
    },
    "type": "live",
    "title": {
      "id": "WeaveWorld GPU Displacement Lab",
      "en": "WeaveWorld GPU Displacement Lab",
      "ja": "WeaveWorld GPU 変位実験室"
    },
    "summary": {
      "id": "Jendela langsung menuju scene WebGL di latar belakang—geser parameter uniform shader secara real-time tanpa draw call tambahan.",
      "en": "Direct viewport into the active background WebGL scene—tune shader uniforms live with zero extra draw calls.",
      "ja": "背景のWebGLシーンを直接観察し、ドローコールを増やさずシェーダーUniformをリアルタイム制御。"
    },
    "stack": [
      "Three.js",
      "GLSL Shaders",
      "Custom Uniforms",
      "Zero Extra Draws"
    ],
    "role": {
      "id": "Creative Technologist",
      "en": "Creative Technologist",
      "ja": "クリエイティブ開発者"
    },
    "media": {
      "src": "/media/poster-live-lab.svg",
      "poster": "/media/poster-live-lab.svg",
      "placeholder": false
    },
    "callouts": [
      {
        "x": 68,
        "y": 26,
        "side": "right",
        "label": {
          "id": "Spline CatmullRom 3D",
          "en": "3D CatmullRom Spline",
          "ja": "3D CatmullRom軌道"
        }
      },
      {
        "x": 74,
        "y": 54,
        "side": "right",
        "label": {
          "id": "Displasi Vertex GPU",
          "en": "GPU Vertex Displacement",
          "ja": "GPU頂点ディスプレイス"
        }
      }
    ]
  }
] satisfies ReelChapter[],
  controls: {
  "screenLabel": {
    "id": "Layar screening room interaktif",
    "en": "Interactive screening room monitor",
    "ja": "スクリーンルームモニター"
  },
  "play": {
    "id": "Putar pratinjau",
    "en": "Play preview",
    "ja": "プレビュー再生"
  },
  "pause": {
    "id": "Jeda pratinjau",
    "en": "Pause preview",
    "ja": "一時停止"
  },
  "timelineLabel": {
    "id": "Timeline chapter screening room",
    "en": "Screening room chapter timeline",
    "ja": "チャプタータイムライン"
  },
  "chapterPrefix": {
    "id": "CHAPTER",
    "en": "CHAPTER",
    "ja": "CHAPTER"
  },
  "theaterCta": {
    "id": "BUKA TEATER",
    "en": "THEATER",
    "ja": "シアター"
  },
  "closeTheater": {
    "id": "Tutup",
    "en": "Close",
    "ja": "閉じる"
  },
  "liveBadge": {
    "id": "LIVE",
    "en": "LIVE",
    "ja": "LIVE"
  },
  "placeholderStamp": {
    "id": "PLACEHOLDER FOOTAGE",
    "en": "PLACEHOLDER FOOTAGE",
    "ja": "プレースホルダー映像"
  },
  "videoFallback": {
    "id": "Pratinjau video tidak tersedia; menampilkan bingkai poster.",
    "en": "Video preview unavailable; displaying chapter poster.",
    "ja": "動画を読み込めないためポスターを表示しています。"
  },
  "liveLabHeading": {
    "id": "KONTROL SHADER",
    "en": "SHADER UNIFORMS",
    "ja": "シェーダー制御"
  },
  "liveLabReset": {
    "id": "RESET",
    "en": "RESET",
    "ja": "リセット"
  },
  "liveLabLowTier": {
    "id": "Governor mode hemat aktif: kontrol uniform dinonaktifkan demi stabilitas frame.",
    "en": "Low-tier governor active: uniform controls paused to preserve frame budget.",
    "ja": "省電力モードのためリアルタイム制御は無効化されています。"
  },
  "liveLabParams": {
    "timeScale": {
      "id": "KECEPATAN ALIRAN",
      "en": "TIME FLOW",
      "ja": "流体速度"
    },
    "pointerRadius": {
      "id": "RADIUS KURSOR",
      "en": "CURSOR RADIUS",
      "ja": "カーソル半径"
    },
    "colorMix": {
      "id": "CAMPURAN CRIMSON",
      "en": "CRIMSON MIX",
      "ja": "真紅ミックス"
    },
    "lineOpacity": {
      "id": "INTENSITAS JARING",
      "en": "LINE INTENSITY",
      "ja": "ライン輝度"
    }
  },
  "hudJpKicker": {
    "id": "展示",
    "en": "展示",
    "ja": "展示"
  },
  "hudChapterHint": {
    "id": "CHAPTER",
    "en": "CHAPTER",
    "ja": "章切替"
  },
  "hudPlayHint": {
    "id": "PUTAR",
    "en": "PLAY",
    "ja": "再生"
  },
  "hudTouchHint": {
    "id": "GESER · KETUK",
    "en": "SLIDE · TAP",
    "ja": "スワイプ · タップ"
  }
},
  video: SHOWCASE_VIDEO_SOURCE,
} satisfies Record<string, unknown>;

// ─────────────────────────────── others / archive ───────────────────────────────

export type ArchiveFocal = "center" | "top" | "bottom" | "left" | "right";

export interface ArchiveMedia {
  id: string;
  src: string;
  thumb: string;
  placeholder: boolean;
  width: number;
  height: number;
  thumbWidth: number;
  thumbHeight: number;
  focal: ArchiveFocal;
  year: string;
  place: Localized;
  alt: Localized;
  caption: Localized;
}

export interface OtherSlide {
  id: string;
  code: string;
  shortLabel: Localized;
  accent: ProjectAccent;
  category: string;
  linkedItemId?: string;
  metric: string;
  year?: string;
  cover?: ArchiveMedia;
  title: Localized;
  caption: Localized;
  media: readonly ArchiveMedia[];
}

export const others = {
  heroNumber: "05 / 06",
  heroKicker: {"id":"05 / 06 — Lainnya","en":"05 / 06 — Other","ja":"05 / 06 — その他"},
  heroTitle: {"id":["Di Luar","Baris","Kode"],"en":["Beyond","The","Code"],"ja":["多領域","市場","探求"]},
  kicker: {"id":"04 // LAINNYA","en":"04 // OTHERS","ja":"04 // その他"},
  heading: {"id":"Disiplin di luar rekayasa kode.","en":"Disciplines beyond software engineering.","ja":"コードの枠を超えた探求と規律。"},
  subheading: {"id":"Proprietary trading, bahasa Jepang, dan eksperimen fisika interaktif.","en":"Proprietary trading, Japanese language and interactive physics simulations.","ja":"プロップトレード、実務日本語、インタラクティブ物理シミュレーション。"},
  slideControls: {
  "prev": {
    "id": "Frame sebelumnya",
    "en": "Previous frame",
    "ja": "前のフレーム"
  },
  "next": {
    "id": "Frame berikutnya",
    "en": "Next frame",
    "ja": "次のフレーム"
  },
  "pause": {
    "id": "Jeda otomatis",
    "en": "Pause autoplay",
    "ja": "自動再生を一時停止"
  },
  "play": {
    "id": "Putar otomatis",
    "en": "Resume autoplay",
    "ja": "自動再生を再開"
  },
  "sampleBadge": {
    "id": "ARSIP GENERATIF",
    "en": "GENERATIVE ARCHIVE",
    "ja": "生成アーカイブ"
  },
  "exploreCta": {
    "id": "Arsip Lengkap",
    "en": "Full Archive",
    "ja": "全アーカイブ"
  },
  "inspectCta": {
    "id": "Jalankan Simulator Lab",
    "en": "Launch Kinematics Lab",
    "ja": "物理シミュレータ起動"
  },
  "dismissDialog": {
    "id": "Keluar",
    "en": "Dismiss",
    "ja": "閉じる"
  },
  "framesUnit": {
    "id": "REKAMAN",
    "en": "RECORDS",
    "ja": "記録"
  },
  "dossierBriefLabel": {
    "id": "RINGKASAN EKSEKUTIF",
    "en": "EXECUTIVE BRIEF",
    "ja": "概要ブリーフ"
  },
  "dossierSpecsLabel": {
    "id": "KOMPETENSI",
    "en": "COMPETENCIES",
    "ja": "専門領域"
  },
  "dossierProtocolLabel": {
    "id": "MODUL DISIPLIN",
    "en": "DISCIPLINE MODULE",
    "ja": "専門モジュール"
  },
  "recLabel": {
    "id": "REC",
    "en": "REC",
    "ja": "REC"
  },
  "frameLabel": {
    "id": "FRAME",
    "en": "FRAME",
    "ja": "FRAME"
  },
  "viewerLabel": {
    "id": "Penampil arsip dokumentasi lapangan",
    "en": "Field documentation archive viewer",
    "ja": "現地記録アーカイブビューア"
  },
  "selectSegment": {
    "id": "Pilih frame",
    "en": "Select frame",
    "ja": "フレームを選択"
  },
  "filmstripLabel": {
    "id": "Strip thumbnail arsip",
    "en": "Archive thumbnail filmstrip",
    "ja": "アーカイブサムネイル一覧"
  },
  "fallbackTitle": {
    "id": "Pratinjau Generatif Disiplin",
    "en": "Discipline Generative Preview",
    "ja": "生成プレビュー"
  },
  "fallbackCaption": {
    "id": "Dokumentasi foto lapangan belum tersedia untuk disiplin ini — menampilkan matriks generatif.",
    "en": "Field photography is not yet attached for this discipline — displaying generative matrix.",
    "ja": "この分野の現地写真はまだ登録されていません。生成マトリクスを表示しています。"
  },
  "carouselLabel": {
    "id": "Galeri 3D Disiplin Lainnya",
    "en": "3D Disciplines Showcase",
    "ja": "3D 他分野アーカイブ"
  },
  "closeDialog": {
    "id": "Tutup detail disiplin",
    "en": "Close discipline detail",
    "ja": "詳細ダイアログを閉じる"
  },
  "disciplinePrev": {
    "id": "Disiplin sebelumnya",
    "en": "Previous discipline",
    "ja": "前の分野"
  },
  "disciplineNext": {
    "id": "Disiplin berikutnya",
    "en": "Next discipline",
    "ja": "次の分野"
  },
  "collapseInspect": {
    "id": "Tutup Simulator",
    "en": "Minimize Lab",
    "ja": "ラボを閉じる"
  },
  "indexScrubberLabel": {
    "id": "Indeks disiplin lainnya",
    "en": "Disciplines index",
    "ja": "他分野インデックス"
  },
  "hudJpKicker": {
    "id": "その他",
    "en": "その他",
    "ja": "その他"
  },
  "hudBrowseHint": {
    "id": "GESER",
    "en": "SLIDE",
    "ja": "スワイプ"
  },
  "hudOpenHint": {
    "id": "TINJAU",
    "en": "INSPECT",
    "ja": "解析"
  },
  "hudTouchHint": {
    "id": "PILIH · KETUK",
    "en": "CYCLE · TAP",
    "ja": "切替 · タップ"
  }
},
  slides: [
  {
    "id": "trading",
    "code": "01",
    "shortLabel": {
      "id": "TRADING",
      "en": "TRADING",
      "ja": "トレード"
    },
    "accent": "crimson",
    "category": "FUNDED TRADING",
    "linkedItemId": "trading",
    "metric": "ICT METHOD",
    "title": {
      "id": "Proprietary Trading",
      "en": "Proprietary Trading",
      "ja": "プロップトレード"
    },
    "caption": {
      "id": "Peta likuiditas. Tandai zona tersebut. Laksanakan rencana",
      "en": "Map the liquidity. Mark the zone. Execute the plan",
      "ja": "流動性を把握する。ゾーンを特定する。計画を実行する"
    },
    "media": [
      {
        "id": "trading-01",
        "src": "/archive/trading/certificate.png",
        "thumb": "/archive/trading/certificate.png",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2026",
        "place": {
          "id": "Mei",
          "en": "May",
          "ja": "5月"
        },
        "alt": {
          "id": "Placeholder duotone diagram pemetaan likuiditas dan struktur candlestick",
          "en": "Duotone placeholder schematic of liquidity sweep mapping and market structure",
          "ja": "市場流動性マッピングのデュオトーン・プレースホルダー図解"
        },
        "caption": {
          "id": "Mengobservasi jendela volatilitas transisi sesi Asia menuju pembukaan sesi London dan New York.",
          "en": "Observing volatility windows across the Asia range transition into London and New York opens.",
          "ja": "アジア時間帯のレンジからロンドン・NY開場時へのボラティリティ移行を観察する。"
        }
      },
      {
        "id": "trading-02",
        "src": "/archive/trading/02.svg",
        "thumb": "/archive/trading/02-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Jurnal Eksekusi",
          "en": "Execution Journal",
          "ja": "執行記録プロトコル"
        },
        "alt": {
          "id": "Placeholder duotone matriks daftar periksa risiko sebelum eksekusi pasar",
          "en": "Duotone placeholder matrix illustrating pre-session risk verification checklist",
          "ja": "事前リスク検証チェックリストを示すデュオトーン図版"
        },
        "caption": {
          "id": "Memvalidasi batas invalidasi struktural dan aturan ukuran posisi sebelum membuka entri baru.",
          "en": "Validating structural invalidation boundaries and position sizing rules prior to market entry.",
          "ja": "エントリー前に構造的無効ラインとポジションサイズ規律を順番に検証する。"
        }
      },
      {
        "id": "trading-03",
        "src": "/archive/trading/03.svg",
        "thumb": "/archive/trading/03-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2026",
        "place": {
          "id": "Sesi London & NY",
          "en": "London & NY Sessions",
          "ja": "ロンドン・NY市場時間"
        },
        "alt": {
          "id": "Placeholder duotone lini masa transisi sesi pasar Asia ke London dan New York",
          "en": "Duotone placeholder timeline mapping Asia-to-London-to-New-York session overlap",
          "ja": "アジア・ロンドン・NYセッション移行タイムラインのプレースホルダー画像"
        },
        "caption": {
          "id": "Menandai area sapuan likuiditas sesi sebelumnya sebelum menunggu konfirmasi perubahan struktur pasar.",
          "en": "Marking prior session liquidity sweeps while waiting for confirmed structural market shift.",
          "ja": "前セッションの流動性スイープ領域を記録し、構造変化の確認プロセスを整理する。"
        }
      }
    ]
  },
  {
    "id": "japanese",
    "code": "02",
    "shortLabel": {
      "id": "JEPANG",
      "en": "JAPANESE",
      "ja": "日本語"
    },
    "accent": "volt",
    "category": "INTERNATIONAL BRIDGE",
    "linkedItemId": "japanese",
    "metric": "JLPT N2",
    "title": {
      "id": "Komunikasi & Budaya Kerja Jepang",
      "en": "Japanese Business & Culture Bridge",
      "ja": "実務日本語・日本企業協働"
    },
    "caption": {
      "id": "Komunikasi keigo profesional dan sinkronisasi teknis lintas negara bersama ekosistem enterprise Jepang.",
      "en": "Business keigo fluency for cross-border discussions and Japanese enterprise cultural alignment.",
      "ja": "ビジネス敬語と日本の商習慣への深い理解を活かした国境を越える協働。"
    },
    "media": [
      {
        "id": "japanese-01",
        "src": "/archive/japanese/01.svg",
        "thumb": "/archive/japanese/01-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Arsip Studi Bahasa",
          "en": "Language Study Archive",
          "ja": "日本語学習記録"
        },
        "alt": {
          "id": "Placeholder duotone kisi aksara kanji dan komposisi tata bahasa profesional Jepang",
          "en": "Duotone placeholder composition highlighting Japanese kanji grid and technical study layout",
          "ja": "日本語漢字グリッドと専門学習記録を示すプレースホルダー画像"
        },
        "caption": {
          "id": "Latihan membaca dokumen spesifikasi teknis dan penyusunan korespondensi bisnis formal Jepang.",
          "en": "Reading technical specification sheets and drafting structured Japanese business correspondence.",
          "ja": "技術仕様書の読解とビジネス敬語を用いた公式文書の作成演習。"
        }
      },
      {
        "id": "japanese-02",
        "src": "/archive/japanese/02.svg",
        "thumb": "/archive/japanese/02-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Kolaborasi Lintas Tim",
          "en": "Cross-Team Alignment",
          "ja": "国際チーム連携"
        },
        "alt": {
          "id": "Placeholder duotone kerangka sinkronisasi etika bisnis Jepang dan tim teknik",
          "en": "Duotone placeholder diagram showing Japanese enterprise business etiquette alignment",
          "ja": "日本企業の商習慣と技術チームの連携構造を示す図版"
        },
        "caption": {
          "id": "Menjembatani ekspektasi tata krama rapat (*ho-ren-so*) antara pemangku kepentingan Jepang dan tim rekayasa.",
          "en": "Bridging ho-ren-so reporting norms between Japanese stakeholders and local engineering teams.",
          "ja": "日本側関係者と開発チーム間の報告・連絡・相談（報連相）の円滑な橋渡し。"
        }
      },
      {
        "id": "japanese-03",
        "src": "/archive/japanese/03.svg",
        "thumb": "/archive/japanese/03-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2026",
        "place": {
          "id": "Dokumentasi Dwi-Bahasa",
          "en": "Bilingual Documentation",
          "ja": "二言語ドキュメント"
        },
        "alt": {
          "id": "Placeholder duotone alur penerjemahan istilah arsitektur perangkat lunak ke bahasa Jepang",
          "en": "Duotone placeholder flow representing bilingual software architecture documentation",
          "ja": "システム設計資料の日本語・インドネシア語翻訳フローを示す画像"
        },
        "caption": {
          "id": "Menyelaraskan istilah arsitektur perangkat lunak dan diagram alur kerja ke dalam dokumentasi dwibahasa.",
          "en": "Translating system architecture terminology and operational SOPs into clear bilingual documentation.",
          "ja": "ソフトウェア設計用語と業務手順書を二言語間で整合性を持って文書化する。"
        }
      }
    ]
  },
  {
    "id": "industrial-lead",
    "code": "03",
    "shortLabel": {
      "id": "LAPANGAN",
      "en": "FIELDWORK",
      "ja": "現場統括"
    },
    "accent": "bone",
    "category": "LEADERSHIP & FIELDWORK",
    "linkedItemId": "industrial-lead",
    "metric": "HMMI · 86 PAX",
    "title": {
      "id": "Ketua Pelaksana Kunjungan Industri",
      "en": "Industrial Visit Execution Lead",
      "ja": "産業視察プロジェクト統括リード"
    },
    "caption": {
      "id": "Ketua pelaksana kunjungan industri Angkatan 2023 ke HMMI",
      "en": "Organizing committee lead for Class of 2023 visit to HMMI",
      "ja": "2023年度 HMMI産業視察の運営委員会統括リード"
    },
    "media": [
      {
        "id": "industrial-01",
        "src": "/archive/industrial-lead/luar.jpg",
        "thumb": "/archive/industrial-lead/luar.jpg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Cikarang, Jawa Barat",
          "en": "Cikarang, West Java",
          "ja": "西ジャワ州チカラン"
        },
        "alt": {
          "id": "Placeholder duotone skema lini perakitan robotika manufaktur otomotif",
          "en": "Duotone placeholder schematic of automotive robotics assembly line layout",
          "ja": "自動車ロボット組立工場のレイアウト概念図"
        },
        "caption": {
          "id": "Foto bersama rombongan delegasi di pintu masuk Hyundai Motor Manufacturing Indonesia",
          "en": "Delegation group photo at the entrance of Hyundai Motor Manufacturing Indonesia",
          "ja": "ヒュンダイ・モーター・マニュファクチャリング・インドネシアの入り口での代表団の集合写真"
        }
      },
      {
        "id": "industrial-02",
        "src": "/archive/industrial-lead/lobby.jpg",
        "thumb": "/archive/industrial-lead/lobby.jpg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Politeknik STMI → HMMI",
          "en": "Politeknik STMI → HMMI",
          "ja": "STMI工科大学 → 現代自動車"
        },
        "alt": {
          "id": "Placeholder duotone diagram pengarahan keselamatan dan koordinasi panitia",
          "en": "Duotone placeholder diagram showing safety briefing and delegation coordination checkpoints",
          "ja": "安全説明と運営チェックポイントを示す図版"
        },
        "caption": {
          "id": "Disambut oleh HMMI: delegasi Politeknik STMI Jakarta.",
          "en": "Welcomed by HMMI: the Politeknik STMI Jakarta delegation.  ",
          "ja": "HMMIによる歓迎：ジャカルタSTMIポリテクニックの代表団。"
        }
      },
      {
        "id": "industrial-03",
        "src": "/archive/industrial-lead/dalam.jpg",
        "thumb": "/archive/industrial-lead/dalam.jpg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Aturan dan area yang diperbolehkan",
          "en": "rules and permitted areas",
          "ja": "規則および利用可能なエリア"
        },
        "alt": {
          "id": "Placeholder duotone catatan teknis integrasi kontrol otomasi dan kualitas pabrik",
          "en": "Duotone placeholder technical notes mapping industrial automation control points",
          "ja": "産業自動化ラインの制御ポイント記録図"
        },
        "caption": {
          "id": "Peserta mendengarkan briefing aturan kunjungan dan area yang diizinkan",
          "en": "Delegation members listening to a briefing on visitor rules and permitted areas",
          "ja": "参加者は、見学に関する規則や立ち入り可能なエリアについての説明に耳を傾けた"
        }
      }
    ]
  },
  {
    "id": "physics_lab",
    "code": "04",
    "shortLabel": {
      "id": "FISIKA",
      "en": "PHYSICS",
      "ja": "物理実験"
    },
    "accent": "crimson",
    "category": "EXPERIMENTAL PHYSICS",
    "linkedItemId": "physics_lab",
    "metric": "KINEMATICS 2D",
    "title": {
      "id": "Laboratorium Kinematika & Beban Tensile",
      "en": "Kinematics & Tensile Load Experiments",
      "ja": "運動力学・張力物理実験ラボ"
    },
    "caption": {
      "id": "Simulasi matematis tegangan statik vs. gaya henti mendadak pada sistem jaring elastis 2D.",
      "en": "Dynamic modeling of static load vs. sudden-stop inertia across elastic filament systems.",
      "ja": "弾性フィラメントにおける静止張力と急停止慣性衝撃の数理シミュレーション。"
    },
    "media": [
      {
        "id": "physics-01",
        "src": "/archive/physics-lab/01.svg",
        "thumb": "/archive/physics-lab/01-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Simulasi Kanvas 2D",
          "en": "2D Canvas Lab",
          "ja": "2D物理実験室"
        },
        "alt": {
          "id": "Placeholder duotone kurva deselerasi jatuh bebas dan tegangan elastis",
          "en": "Duotone placeholder plotting free-fall catch deceleration and filament tension wave",
          "ja": "自由落下減速曲線とフィラメント張力波形を示すプレースホルダー図"
        },
        "caption": {
          "id": "Mengukur puncak gaya inersia saat beban jatuh ditangkap mendadak dibanding kondisi statik.",
          "en": "Comparing peak inertial deceleration forces during sudden catch versus equilibrium tension.",
          "ja": "急停止捕捉時のピーク慣性減速負荷と静止平衡状態の張力を比較計測する。"
        }
      },
      {
        "id": "physics-02",
        "src": "/archive/physics-lab/02.svg",
        "thumb": "/archive/physics-lab/02-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2025",
        "place": {
          "id": "Model Kinematika",
          "en": "Kinematics Model",
          "ja": "力学モデル検証"
        },
        "alt": {
          "id": "Placeholder duotone dekomposisi vektor gaya tegangan jangkar T1 dan beban T2",
          "en": "Duotone placeholder showing vector decomposition across anchor tension and payload load",
          "ja": "アンカー張力と荷重のベクトル分解を示す図版"
        },
        "caption": {
          "id": "Memetakan distribusi vektor gaya antara titik jangkar atas dan massa beban sepanjang lintasan jatuh.",
          "en": "Mapping tensile vector distribution between upper anchor point and falling mass trajectory.",
          "ja": "上部アンカー点と落下質量間の張力ベクトル分布を数値化して確認する。"
        }
      },
      {
        "id": "physics-03",
        "src": "/archive/physics-lab/03.svg",
        "thumb": "/archive/physics-lab/03-thumb.svg",
        "placeholder": true,
        "width": 1280,
        "height": 800,
        "thumbWidth": 320,
        "thumbHeight": 200,
        "focal": "center",
        "year": "2026",
        "place": {
          "id": "Uji Osilasi Harmonik",
          "en": "Harmonic Oscillation",
          "ja": "調和振動テスト"
        },
        "alt": {
          "id": "Placeholder duotone lintasan osilasi gelombang pendulum ganda warna merah dan biru",
          "en": "Duotone placeholder displaying crimson and volt harmonic pendulum phase trajectories",
          "ja": "深紅と電青の調和振り子位相軌道を示すプレースホルダー画像"
        },
        "caption": {
          "id": "Menyelaraskan jarak deselerasi minimum agar beban G tetap berada pada zona aman struktural.",
          "en": "Calibrating minimum elastic braking distance so peak inertial load stays within structural limits.",
          "ja": "G負荷が構造的許容範囲内に収まる最小減速距離をキャリブレーションする。"
        }
      }
    ]
  }
] satisfies OtherSlide[],
  items: [
  {
    "id": "trading",
    "category": "MARKET DYNAMICS",
    "title": {
      "id": "Proprietary Trading & Market Analytics",
      "en": "Proprietary Trading & Market Analytics",
      "ja": "プロップトレード・市場流動性分析"
    },
    "metric": "LIQUIDITY TO LIQUIDITY",
    "summary": {
      "id": "Berhasil lolos evaluasi senilai $5.000 di Sure Leverage Funding dengan menggunakan Teori Rentang Candle (CRT) dan konsep likuiditas ICT, sesuai dengan aturan drawdown perusahaan.",
      "en": "Passed a $5,000 evaluation at Sure Leverage Funding using Candle Range Theory (CRT) and ICT liquidity concepts, within the firm's drawdown rules.",
      "ja": "Sure Leverage Fundingにおいて、キャンドルレンジ理論（CRT）およびICTの流動性概念を活用し、同社のドローダウン規則の範囲内で、5,000ドルの評価試験に合格しました。"
    },
    "chips": [
      "Daily Bias",
      "Narative",
      "Mark the POI",
      "Risk/Reward 1:3 "
    ]
  },
  {
    "id": "japanese",
    "category": "INTERNATIONAL BRIDGE",
    "title": {
      "id": "Japanese Language & Professional Communication",
      "en": "Japanese Language & Professional Communication",
      "ja": "実務日本語・国際協働"
    },
    "metric": "PROFESSIONAL FLUENCY (JLPT N2)",
    "summary": {
      "id": "Kefasihan bahasa Jepang untuk komunikasi bisnis, pemahaman budaya kerja, dan kolaborasi teknis dengan ekosistem Jepang.",
      "en": "Japanese language proficiency for business communication, enterprise cultural alignment and cross-border engineering.",
      "ja": "ビジネス日本語による円滑な意思疎通、日本の商習慣への適応、国境を越えたエンジニアリング協働。"
    },
    "chips": [
      "JLPT N2 Certified",
      "Business Keigo",
      "Technical Translation",
      "Cultural Nuance"
    ]
  },
  {
    "id": "industrial-lead",
    "category": "LEADERSHIP & FIELDWORK",
    "title": {
      "id": "Ketua Pelaksana Kunjungan Industri",
      "en": "Industrial Visit Execution Lead",
      "ja": "産業視察プロジェクト統括リード"
    },
    "metric": "HMMI · 86 PAX",
    "summary": {
      "id": "Memimpin kepanitiaan kunjungan industri Angkatan 2023 ke Hyundai Motor Manufacturing Indonesia (2025): mengoordinasikan tim panitia, mengelola anggaran berbasis iuran ±Rp2,6 juta",
      "en": "Led the organizing committee of the Class of 2023 industrial visit to Hyundai Motor Manufacturing Indonesia (2025): coordinating the team, managing a budget built on ±IDR 2.6 million",
      "ja": "2023年度生のヒュンダイ・モーター・マニュファクチャリング・インドネシア（2025）への企業見学の運営委員会を率いた：運営チームを統括し、参加費を財源とする予算（約260万ルピア）を管理した"
    },
    "chips": [
      "86 Participants",
      "April 2025",
      "Committee Lead",
      "Himasis Work Plan"
    ]
  },
  {
    "id": "physics_lab",
    "category": "EXPERIMENTAL PHYSICS",
    "title": {
      "id": "Web-Line Kinematics Load Lab",
      "en": "Web-Line Kinematics Load Lab",
      "ja": "ウェブテンション物理力学ラボ"
    },
    "metric": "2D KINEMATICS ENGINE",
    "summary": {
      "id": "Kalkulator beban dan simulasi fisika dinamis ketegangan tali elastis (sudden-stop vs static load) dengan visualisasi 2D canvas.",
      "en": "Physics load calculator and dynamic tension simulator (sudden-stop vs static load) with live 2D canvas telemetry.",
      "ja": "急停止衝撃荷重と静荷重の比較計算、2Dキャンバスによる張力・Gフォース動的物理シミュレーション。"
    },
    "chips": [
      "Newtonian Physics",
      "Tension Vectors",
      "G-Force Telemetry",
      "2D Dynamic Canvas"
    ]
  }
],
};

// ─────────────────────────────── lab ───────────────────────────────

export const lab = {
  "kicker": {
    "id": "04 // LAB",
    "en": "04 // LAB",
    "ja": "04 // 物理実験室"
  },
  "heading": {
    "id": "Seberapa kuat benangnya?",
    "en": "How strong is the line?",
    "ja": "その糸は、どこまで耐えられる？"
  },
  "subheading": {
    "id": "Kalkulator fisika interaktif & visualisasi beban tensile: tegangan statis vs. gaya henti mendadak saat menangkap beban jatuh bebas.",
    "en": "Interactive physics calculator & tensile load visualization: static tension vs. sudden-stop deceleration when catching a free-falling payload.",
    "ja": "インタラクティブ物理演算・引張荷重ビジュアライザ：自由落下する物体を糸でキャッチした際の静止張力と急停止衝撃の比較。"
  },
  "disclaimer": {
    "id": "Batas risiko G-load bersifat ilustratif teknis, bukan panduan medis.",
    "en": "G-load thresholds are illustrative technical approximations, not medical advice.",
    "ja": "G負荷の危険度分類は工学的な概算であり、医学的基準ではありません。"
  },
  "presetsTitle": {
    "id": "SKENARIO PRESET",
    "en": "SCENARIO PRESETS",
    "ja": "プリセット設定"
  },
  "presets": {
    "static": {
      "id": "Statik (h=0)",
      "en": "Static (h=0)",
      "ja": "静止 (h=0)"
    },
    "sudden": {
      "id": "Henti Mendadak (d=0.5m)",
      "en": "Sudden Stop (d=0.5m)",
      "ja": "急停止 (d=0.5m)"
    },
    "elastic": {
      "id": "Jaring Elastis (d=5m)",
      "en": "Elastic Web (d=5m)",
      "ja": "弾性減速 (d=5m)"
    }
  },
  "inputs": {
    "heroMass": {
      "id": "Massa Node Jangkar (m_s)",
      "en": "Anchor Node Mass (m_s)",
      "ja": "アンカーノード質量 (m_s)"
    },
    "payloadMass": {
      "id": "Massa Beban Jatuh (m_g)",
      "en": "Payload Mass (m_g)",
      "ja": "落下体質量 (m_g)"
    },
    "dropHeight": {
      "id": "Tinggi Jatuh Bebas (h)",
      "en": "Free-Fall Height (h)",
      "ja": "自由落下高度 (h)"
    },
    "stopDistance": {
      "id": "Jarak Deselerasi (d)",
      "en": "Deceleration Distance (d)",
      "ja": "減速停止距離 (d)"
    }
  },
  "readouts": {
    "velocity": {
      "id": "Kecepatan Tangkap (v)",
      "en": "Catch Velocity (v)",
      "ja": "接触時速度 (v)"
    },
    "deceleration": {
      "id": "Deselerasi Henti (a)",
      "en": "Deceleration Rate (a)",
      "ja": "停止減速度 (a)"
    },
    "gLoad": {
      "id": "Beban Inersia (G-Force)",
      "en": "Inertial Load (G-Force)",
      "ja": "慣性G負荷 (G-Force)"
    },
    "dynT2": {
      "id": "Tegangan Beban (T₂)",
      "en": "Payload Tension (T₂)",
      "ja": "荷重動的張力 (T₂)"
    },
    "dynT1": {
      "id": "Tegangan Jangkar (T₁)",
      "en": "Anchor Tension (T₁)",
      "ja": "アンカー動的張力 (T₁)"
    },
    "staticT2": {
      "id": "Tegangan Statik (T₂)",
      "en": "Static Load (T₂)",
      "ja": "静止張力 (T₂)"
    },
    "staticT1": {
      "id": "Tegangan Statik (T₁)",
      "en": "Static Anchor (T₁)",
      "ja": "アンカー静止張力 (T₁)"
    },
    "statusPill": {
      "id": "STATUS IMPACT",
      "en": "IMPACT STATUS",
      "ja": "衝撃判定"
    },
    "hintSafeDistance": {
      "id": "Jarak henti minimum untuk batas aman (≤ 4g):",
      "en": "Min stop distance required for safe tolerance (≤ 4g):",
      "ja": "安全圏内（≤ 4g）に必要な最小減速距離："
    },
    "liveAlert": {
      "id": "Hasil perhitungan diperbarui.",
      "en": "Calculation results updated.",
      "ja": "計算結果を更新しました。"
    }
  },
  "status": {
    "safe": {
      "id": "AMAN (≤ 5g)",
      "en": "SAFE (≤ 5g)",
      "ja": "安全圏 (≤ 5g)"
    },
    "risk": {
      "id": "BERISIKO (5–15g)",
      "en": "RISK (5–15g)",
      "ja": "負傷リスク (5–15g)"
    },
    "critical": {
      "id": "KRITIS (> 15g)",
      "en": "CRITICAL (> 15g)",
      "ja": "致命的衝撃 (> 15g)"
    }
  },
  "sim": {
    "trigger": {
      "id": "LUNCURKAN JATUH (DROP)",
      "en": "TRIGGER DROP",
      "ja": "落下シミュレーション"
    },
    "running": {
      "id": "MENSIMULASIKAN...",
      "en": "SIMULATING...",
      "ja": "演算中..."
    },
    "reset": {
      "id": "RESET POSISI",
      "en": "RESET POSITION",
      "ja": "位置リセット"
    },
    "sparklineTitle": {
      "id": "TELEMETRI TEGANGAN LIVE // T₂ (N)",
      "en": "LIVE TENSION TELEMETRY // T₂ (N)",
      "ja": "リアルタイム張力波形 // T₂ (N)"
    },
    "dropIndicator": {
      "id": "FASE:",
      "en": "PHASE:",
      "ja": "フェーズ："
    },
    "phaseReady": {
      "id": "STANDBY",
      "en": "STANDBY",
      "ja": "待機中"
    },
    "phaseFall": {
      "id": "JATUH BEBAS",
      "en": "FREE FALL",
      "ja": "自由落下"
    },
    "phaseDecel": {
      "id": "DESELERASI TENSILE",
      "en": "TENSILE DECELERATION",
      "ja": "張力減速中"
    },
    "phaseRest": {
      "id": "TERGANTUNG SEIMBANG",
      "en": "EQUILIBRIUM REST",
      "ja": "静止平衡"
    }
  }
};

// ─────────────────────────────── contact ───────────────────────────────

export interface HeadlineSegments {
  before: string;
  hot: string;
  after: string;
}

export const contact = {
  "eyebrow": {
    "id": "Punya proyek atau ide?",
    "en": "Got a project or an idea?",
    "ja": "プロジェクトやアイデアはありますか？"
  },
  "headline": {
    "id": {
      "before": "Ceritakan",
      "hot": "idenya",
      "after": ""
    },
    "en": {
      "before": "Tell me your",
      "hot": "idea",
      "after": ""
    },
    "ja": {
      "before": "あなたの",
      "hot": "アイデア",
      "after": "を聞かせてください"
    }
  } satisfies Localized<HeadlineSegments>,
  "description": {
    "id": "Terbuka untuk proyek enterprise, kolaborasi teknis, maupun konsultasi arsitektur sistem.",
    "en": "Open for enterprise projects, engineering collaboration, and system architecture consulting.",
    "ja": "エンタープライズ開発、技術協働、システム設計のご相談を歓迎します。"
  },
  "rotatingPhrases": {
    "id": [
      "Terbuka untuk proyek enterprise",
      "Kolaborasi teknis",
      "Konsultasi arsitektur sistem"
    ],
    "en": [
      "Open for enterprise projects",
      "Technical collaboration",
      "System architecture consulting"
    ],
    "ja": [
      "エンタープライズ開発のご相談",
      "技術協働・エンジニアリング",
      "システムアーキテクチャ設計"
    ]
  },
  "emailPrompt": {
    "id": "Atau lewat email:",
    "en": "Or just email:",
    "ja": "メールでのご連絡はこちら："
  },
  "copyEmailAria": {
    "id": "Salin alamat email ke clipboard",
    "en": "Copy email address to clipboard",
    "ja": "メールアドレスをクリップボードにコピー"
  },
  "copied": {
    "id": "Tersalin!",
    "en": "Copied!",
    "ja": "コピーしました！"
  },
  "heroNumber": "06 / 06",
  "heroKicker": {
    "id": "06 / 06 — Kontak",
    "en": "06 / 06 — Contact",
    "ja": "06 / 06 — 連絡先"
  },
  "heroTitle": {
    "id": [
      "Mari",
      "Bangun",
      "Bersama"
    ],
    "en": [
      "Let's",
      "Build",
      "Together"
    ],
    "ja": [
      "共同",
      "開発",
      "相談"
    ]
  },
  "heroLead": {
    "id": "Kanal komunikasi langsung untuk diskusi proyek, arsitektur, dan kerja sama.",
    "en": "Direct communication channel for projects, architecture, and roles.",
    "ja": "プロジェクトのご相談、システム設計、協働の機会に向けて。"
  },
  "kicker": {
    "id": "05 — Kontak",
    "en": "05 — Contact",
    "ja": "05 — 連絡先"
  },
  "heading": {
    "id": "Mari bangun sesuatu bersama.",
    "en": "Let's build something together.",
    "ja": "一緒に何かをつくりましょう。"
  },
  "body": {
    "id": "Ceritakan kebutuhan Anda — proyek enterprise, kolaborasi engineering, atau peluang kerja. Hubungi via WhatsApp, salin kontak langsung, atau kirim pesan lewat form.",
    "en": "Tell me what you need — enterprise projects, engineering collaboration or job opportunities. Reach out via WhatsApp, copy contacts instantly, or submit through the form.",
    "ja": "エンタープライズ開発、エンジニアリング協働、求人など、ご相談内容をお知らせください。WhatsApp、連絡先の即時コピー、またはフォームからお気軽にどうぞ。"
  },
  "whatsappCta": {
    "id": "Mulai Diskusi",
    "en": "Start A Conversation",
    "ja": "お問い合わせ"
  },
  "whatsappPrefill": {
    "id": "Halo Irfan, saya melihat portfolio Anda dan ingin berdiskusi.",
    "en": "Hi Irfan, I saw your portfolio and would like to talk.",
    "ja": "こんにちは、Irfanさん。ポートフォリオを拝見し、お話ししたいと思いました。"
  },
  "copyEmail": {
    "id": "Salin Email",
    "en": "Copy Email",
    "ja": "メールをコピー"
  },
  "writeMessage": {
    "id": "Tulis pesan",
    "en": "Write message",
    "ja": "メッセージを書く"
  },
  "drawerTitle": {
    "id": "Kirim pesan langsung",
    "en": "Send direct message",
    "ja": "メッセージを送信"
  },
  "drawerClose": {
    "id": "Tutup formulir",
    "en": "Close form",
    "ja": "フォームを閉じる"
  },
  "form": {
    "name": {
      "id": "Nama",
      "en": "Name",
      "ja": "お名前"
    },
    "email": {
      "id": "Email",
      "en": "Email",
      "ja": "メールアドレス"
    },
    "message": {
      "id": "Pesan",
      "en": "Message",
      "ja": "メッセージ"
    },
    "submit": {
      "id": "Kirim pesan",
      "en": "Send message",
      "ja": "送信する"
    },
    "sending": {
      "id": "Mengirim sinyal…",
      "en": "Transmitting…",
      "ja": "送信中…"
    },
    "success": {
      "id": "Terima kasih — pesan Anda terkirim. Saya akan membalas ke email Anda.",
      "en": "Thank you — your message was sent. I'll reply to your email.",
      "ja": "ありがとうございます。送信しました。ご記入のメールアドレスに返信します。"
    },
    "error": {
      "id": "Pesan belum terkirim. Coba lagi sebentar lagi, atau hubungi lewat WhatsApp.",
      "en": "Your message wasn't sent. Please try again shortly, or reach out on WhatsApp.",
      "ja": "送信できませんでした。しばらくしてからもう一度お試しいただくか、WhatsAppでご連絡ください。"
    },
    "unavailable": {
      "id": "Form belum aktif di lingkungan ini. Silakan hubungi lewat WhatsApp.",
      "en": "The form isn't active in this environment yet. Please reach out on WhatsApp.",
      "ja": "この環境ではフォームはまだ利用できません。WhatsAppでご連絡ください。"
    },
    "captcha": {
      "id": "Verifikasi keamanan belum selesai. Coba lagi.",
      "en": "Security check not completed. Please try again.",
      "ja": "セキュリティ確認が完了していません。もう一度お試しください。"
    },
    "privacy": {
      "id": "Data hanya dipakai untuk membalas pesan Anda.",
      "en": "Your details are only used to reply to your message.",
      "ja": "ご入力の情報は、返信の目的のみに使用します。"
    },
    "fieldErrors": {
      "id": {
        "required": "Wajib diisi",
        "too_short": "Terlalu pendek",
        "too_long": "Terlalu panjang",
        "invalid_email": "Format email tidak valid"
      },
      "en": {
        "required": "Required",
        "too_short": "Too short",
        "too_long": "Too long",
        "invalid_email": "Enter a valid email address"
      },
      "ja": {
        "required": "必須項目です",
        "too_short": "短すぎます",
        "too_long": "長すぎます",
        "invalid_email": "メールアドレスの形式が正しくありません"
      }
    } satisfies Localized<Record<FieldError, string>>
  }
};

// ─────────────────────────────── footer ───────────────────────────────

export const footer = {
  "ctaHeading": {
    "id": "Ready to deploy your next big idea?",
    "en": "Ready to deploy your next big idea?",
    "ja": "Ready to deploy your next big idea?"
  },
  "built": {
    "id": "Dibangun dengan Next.js, Three.js, dan GSAP.",
    "en": "Built with Next.js, Three.js and GSAP.",
    "ja": "Next.js、Three.js、GSAP で制作。"
  },
  "copyEmail": {
    "id": "Salin Email",
    "en": "Copy Email",
    "ja": "メールアドレスをコピー"
  },
  "copied": {
    "id": "Tersalin!",
    "en": "Copied!",
    "ja": "コピーしました！"
  },
  "downloadCv": {
    "id": "Unduh CV",
    "en": "Download CV",
    "ja": "履歴書ダウンロード"
  },
  "backToTop": {
    "id": "Kembali ke atas",
    "en": "Back to top",
    "ja": "ページの先頭へ"
  },
  "rights": {
    "id": "Hak cipta dilindungi.",
    "en": "All rights reserved.",
    "ja": "All rights reserved."
  }
};
