// External data integration framework (R4). A catalog of connectors that can
// enrich directory profiles once configured with credentials and data-residency
// sign-off. Area-owned dictionary.
export const integrationsDict = {
  en: {
    "nav.integrations": "Integrations",

    "integ.title": "External integrations",
    "integ.intro":
      "Connectors that enrich directory profiles from external sources. Each needs credentials and a data-residency sign-off before it can be switched on, so they ship configured-off.",
    "integ.frameworkNote":
      "This is the integration framework. Turning a connector on is an admin action pending API credentials and QF data-governance approval.",
    "integ.enriches": "Enriches",
    "integ.notConnected": "Not connected",
    "integ.configure": "Configure",
    "integ.status.available": "Available",
    "integ.status.planned": "Planned",

    "integ.linkedin.desc": "Professional roles, affiliations and headline.",
    "integ.orcid.desc": "Researcher identity and linked works.",
    "integ.crossref.desc": "Publications, DOIs and citation counts.",
    "integ.scopus.desc": "Research output and author metrics.",
    "integ.news.desc": "Public mentions and recent activity.",
  },
  ar: {
    "nav.integrations": "التكاملات",

    "integ.title": "التكاملات الخارجية",
    "integ.intro":
      "موصّلات تُثري ملفات الدليل من مصادر خارجية. يحتاج كل منها إلى بيانات اعتماد وموافقة على إقامة البيانات قبل تفعيله، لذا تُشحن معطّلة.",
    "integ.frameworkNote":
      "هذا إطار التكامل. تفعيل أي موصّل إجراء إداري بانتظار بيانات اعتماد واجهة البرمجة وموافقة حوكمة بيانات مؤسسة قطر.",
    "integ.enriches": "يُثري",
    "integ.notConnected": "غير متصل",
    "integ.configure": "تهيئة",
    "integ.status.available": "متاح",
    "integ.status.planned": "مخطط له",

    "integ.linkedin.desc": "الأدوار المهنية والانتماءات والعنوان.",
    "integ.orcid.desc": "هوية الباحث والأعمال المرتبطة.",
    "integ.crossref.desc": "المنشورات ومعرّفات DOI وأعداد الاستشهادات.",
    "integ.scopus.desc": "المخرجات البحثية ومقاييس المؤلفين.",
    "integ.news.desc": "الإشارات العامة والنشاط الأخير.",
  },
} as const;
