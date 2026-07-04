// Data-quality benchmarks / data-health view (P2.5). Area-owned dictionary.
export const qualityDict = {
  en: {
    "nav.dataHealth": "Data health",

    "dq.title": "Data health",
    "dq.intro":
      "The shared directory scored against institutional data-quality benchmarks. A stewardship view of where the record set stands.",
    "dq.benchmarksTitle": "Benchmarks",
    "dq.benchmark": "Benchmark",
    "dq.target": "Target",
    "dq.actual": "Actual",
    "dq.meets": "Meets",
    "dq.below": "Below",
    "dq.metric.completeness": "Average profile completeness",
    "dq.metric.validation": "Profiles verified",
    "dq.metric.email": "Profiles with email",
    "dq.metric.freshness": "Updated in last 180 days",
    "dq.distributionTitle": "Completeness distribution",
    "dq.distributionIntro": "How complete profiles are, banded.",
    "dq.dimensionTitle": "Field coverage",
    "dq.dimensionIntro": "Share of profiles carrying each field.",
    "dq.people": "profiles",
  },
  ar: {
    "nav.dataHealth": "صحة البيانات",

    "dq.title": "صحة البيانات",
    "dq.intro":
      "الدليل المشترك مقيَّمًا وفق معايير جودة البيانات المؤسسية. رؤية إشرافية لمكان سجلات البيانات.",
    "dq.benchmarksTitle": "المعايير",
    "dq.benchmark": "المعيار",
    "dq.target": "الهدف",
    "dq.actual": "الفعلي",
    "dq.meets": "مستوفٍ",
    "dq.below": "دون الهدف",
    "dq.metric.completeness": "متوسط اكتمال الملف",
    "dq.metric.validation": "الملفات الموثّقة",
    "dq.metric.email": "الملفات ذات البريد",
    "dq.metric.freshness": "محدّثة خلال ١٨٠ يومًا",
    "dq.distributionTitle": "توزيع الاكتمال",
    "dq.distributionIntro": "مدى اكتمال الملفات، مقسّمًا إلى شرائح.",
    "dq.dimensionTitle": "تغطية الحقول",
    "dq.dimensionIntro": "نسبة الملفات التي تحمل كل حقل.",
    "dq.people": "ملفات",
  },
} as const;
