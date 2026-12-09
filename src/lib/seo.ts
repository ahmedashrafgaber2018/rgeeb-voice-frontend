import type { Metadata } from "next";
import { env } from "@/lib/env";

export interface RouteSeoEntry {
  titleEn: string;
  titleAr: string;
  descriptionEn: string;
  descriptionAr: string;
}

export const VOICE_SITE_CONFIG = {
  name: "Rgeeb Voice | رقيب فويس",
  siteUrl: env.appUrl || "https://voice.rgeeb.com",
  defaultTitle: "Rgeeb Voice — AI Voice Agents & Shop Advisor | رقيب فويس ومستشار المتجر",
  defaultDescription:
    "AI voice agents that answer calls, book appointments, and recommend products with Shop Advisor 24/7. | وكلاء صوتيون ذكيون للرد على المكالمات والحجوزات ومستشار التسوق على مدار الساعة.",
  ogImage: "/icons/icon-512x512.png",
  keywords: [
    "Rgeeb Voice",
    "AI Voice Agent",
    "Shop Advisor",
    "Arabic Voice AI",
    "LiveKit Voice",
    "Call Center AI",
    "رقيب فويس",
    "وكيل صوتي ذكي",
    "مستشار المتجر",
    "الذكاء الاصطناعي للمكالمات",
  ],
} as const;

export const VOICE_ROUTE_SEO: Record<string, RouteSeoEntry> = {
  "/login": {
    titleEn: "Sign In",
    titleAr: "تسجيل الدخول",
    descriptionEn: "Sign in to your Rgeeb Voice console or account manager portal.",
    descriptionAr: "سجّل الدخول إلى لوحة تحكم رقيب فويس أو بوابة مديري الحسابات.",
  },
  "/admin": {
    titleEn: "Admin — Customers",
    titleAr: "الإدارة — العملاء",
    descriptionEn: "Manage Rgeeb Voice customer tenants, plans, and credentials.",
    descriptionAr: "إدارة عملاء رقيب فويس والباقات وبيانات الدخول.",
  },
  "/admin/health": {
    titleEn: "Admin — System Health",
    titleAr: "الإدارة — حالة النظام",
    descriptionEn: "Monitor Voice delivery outbox, scheduler, and call runtime health.",
    descriptionAr: "مراقبة حالة الإرسال والمجدول وخادم المكالمات الصوتية.",
  },
  "/admin/zoho": {
    titleEn: "Admin — Zoho App",
    titleAr: "الإدارة — تطبيق Zoho",
    descriptionEn: "Configure the platform-wide Zoho OAuth application.",
    descriptionAr: "إعداد تطبيق Zoho OAuth الموحد لجميع العملاء.",
  },
  "/dashboard": {
    titleEn: "Voice Overview",
    titleAr: "نظرة عامة — رقيب فويس",
    descriptionEn: "Monitor call minutes, agent activity, and onboarding progress.",
    descriptionAr: "متابعة رصيد الدقائق ونشاط الوكلاء الصوتيين وخطوات الإعداد.",
  },
  "/dashboard/agents": {
    titleEn: "Voice Agents",
    titleAr: "الوكلاء الصوتيون",
    descriptionEn: "Create, configure, and test AI voice agents.",
    descriptionAr: "إنشاء وتخصيص واختبار الوكلاء الصوتيين الذكيين.",
  },
  "/dashboard/shop-advisor": {
    titleEn: "Shop Advisor",
    titleAr: "مستشار المتجر",
    descriptionEn: "Manage your AI shopping assistant, product catalog, Excel import, and analytics.",
    descriptionAr: "إدارة مستشار التسوق الصوتي وكتالوج المنتجات واستيراد إكسل والتحليلات.",
  },
  "/dashboard/calls": {
    titleEn: "Calls History",
    titleAr: "سجل المكالمات",
    descriptionEn: "Review call recordings, summaries, transcripts, and follow-ups.",
    descriptionAr: "استعراض تفاصيل المكالمات والملخصات والنصوص والمتابعات.",
  },
  "/dashboard/live": {
    titleEn: "Live Calls Monitor",
    titleAr: "مراقبة المكالمات الحية",
    descriptionEn: "Watch active voice calls in real time, listen in, or take over.",
    descriptionAr: "متابعة المكالمات الجارية لحظيًا مع إمكانية الاستماع أو تولّي المكالمة.",
  },
  "/dashboard/inbox": {
    titleEn: "Follow-up Inbox",
    titleAr: "صندوق المتابعات",
    descriptionEn: "Track and resolve calls that require human follow-up.",
    descriptionAr: "متابعة وحل المكالمات التي تتطلب تدخلًا بشريًا.",
  },
  "/dashboard/knowledge": {
    titleEn: "Knowledge Base",
    titleAr: "قاعدة المعرفة",
    descriptionEn: "Upload and search PDF, DOCX, and TXT documents for your voice agents.",
    descriptionAr: "رفع والبحث في مستندات PDF وDOCX وTXT لتدريب الوكلاء الصوتيين.",
  },
  "/dashboard/tools": {
    titleEn: "Agent Tools",
    titleAr: "أدوات الوكيل",
    descriptionEn: "Configure HTTPS API tools that voice agents can invoke during calls.",
    descriptionAr: "إعداد أدوات الـ API التي يستخدمها الوكيل الصوتي أثناء المكالمات.",
  },
  "/dashboard/voices": {
    titleEn: "Cloned Voices",
    titleAr: "الأصوات المستنسخة",
    descriptionEn: "Create and manage custom brand voices from audio samples.",
    descriptionAr: "إنشاء وإدارة الأصوات المخصصة لعلامتك التجارية من عينات صوتية.",
  },
  "/dashboard/numbers": {
    titleEn: "Phone Numbers",
    titleAr: "أرقام الهاتف",
    descriptionEn: "Manage assigned numbers and connect your own inbound SIP phone numbers.",
    descriptionAr: "إدارة أرقام الهاتف وربط أرقامك الخاصة عبر Inbound SIP.",
  },
  "/dashboard/connectors": {
    titleEn: "Integrations & Connectors",
    titleAr: "التكاملات والربط",
    descriptionEn: "Connect Zoho CRM/Desk, Google Calendar, and WhatsApp integrations.",
    descriptionAr: "ربط Zoho CRM وDesk وتقويم Google وواتساب.",
  },
  "/dashboard/install": {
    titleEn: "Website Widget & Keys",
    titleAr: "ودجت الموقع والمفاتيح",
    descriptionEn: "Generate publishable keys, preview the voice widget, and copy the embed snippet.",
    descriptionAr: "إنشاء مفاتيح النشر ومعاينة الودجت الصوتي ونسخ كود التضمين.",
  },
  "/dashboard/usage": {
    titleEn: "Usage & Settings",
    titleAr: "الاستخدام والإعدادات",
    descriptionEn: "Track monthly minutes usage and update workspace voice settings.",
    descriptionAr: "متابعة استهلاك الدقائق الشهرية وتعديل إعدادات مساحة العمل.",
  },
  "/dashboard/onboarding": {
    titleEn: "Quick Setup",
    titleAr: "الإعداد السريع",
    descriptionEn: "Set up your first AI voice agent, knowledge document, and website widget.",
    descriptionAr: "إعداد أول وكيل صوتي وقاعدة المعرفة وودجت الموقع في دقائق.",
  },
  "/voice": {
    titleEn: "Shop Advisor — Live Shopping Assistant",
    titleAr: "مستشار المتجر — مساعد التسوق الصوتي",
    descriptionEn: "Talk live with the AI shopping assistant to discover products and prices.",
    descriptionAr: "تحدث مباشرة مع مساعد التسوق الصوتي لاكتشاف المنتجات والأسعار.",
  },
};

export function resolveVoiceRouteSeo(pathname: string): RouteSeoEntry {
  if (VOICE_ROUTE_SEO[pathname]) return VOICE_ROUTE_SEO[pathname];
  if (pathname.startsWith("/voice/")) return VOICE_ROUTE_SEO["/voice"];
  if (pathname.startsWith("/admin/tenants")) return VOICE_ROUTE_SEO["/admin"];
  if (pathname.startsWith("/dashboard/agents")) return VOICE_ROUTE_SEO["/dashboard/agents"];
  if (pathname.startsWith("/dashboard/calls")) return VOICE_ROUTE_SEO["/dashboard/calls"];
  if (pathname.startsWith("/dashboard/tools")) return VOICE_ROUTE_SEO["/dashboard/tools"];
  return VOICE_ROUTE_SEO["/dashboard"];
}

export function buildVoiceRootMetadata(): Metadata {
  const siteUrl = VOICE_SITE_CONFIG.siteUrl;
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: VOICE_SITE_CONFIG.defaultTitle,
      template: "%s | Rgeeb Voice",
    },
    description: VOICE_SITE_CONFIG.defaultDescription,
    keywords: [...VOICE_SITE_CONFIG.keywords],
    authors: [{ name: "Rgeeb", url: siteUrl }],
    creator: "Rgeeb",
    publisher: "Rgeeb",
    applicationName: "Rgeeb Voice",
    manifest: "/manifest.json",
    appleWebApp: {
      capable: true,
      statusBarStyle: "default",
      title: "Rgeeb Voice",
    },
    other: {
      google: "notranslate",
    },
    alternates: {
      canonical: siteUrl,
      languages: {
        "en-US": `${siteUrl}?lang=en`,
        "ar-SA": `${siteUrl}?lang=ar`,
        "x-default": siteUrl,
      },
    },
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml" },
        { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
        { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
      ],
      shortcut: "/favicon.svg",
      apple: "/icons/apple-touch-icon.png",
    },
    openGraph: {
      type: "website",
      siteName: VOICE_SITE_CONFIG.name,
      title: VOICE_SITE_CONFIG.defaultTitle,
      description: VOICE_SITE_CONFIG.defaultDescription,
      url: siteUrl,
      locale: "en_US",
      alternateLocale: ["ar_SA"],
      images: [
        {
          url: VOICE_SITE_CONFIG.ogImage,
          width: 512,
          height: 512,
          alt: "Rgeeb Voice — AI Voice Agents & Shop Advisor",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: VOICE_SITE_CONFIG.defaultTitle,
      description: VOICE_SITE_CONFIG.defaultDescription,
      images: [VOICE_SITE_CONFIG.ogImage],
    },
    robots: {
      index: true,
      follow: true,
    },
  };
}
