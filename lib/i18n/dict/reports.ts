// Reporting standards + exports and the multi-entity operating model (P3.6).
export const reportsDict = {
  en: {
    "nav.reports": "Reports",

    "rep.title": "Reports & operating model",
    "rep.intro":
      "Standard report templates over the shared directory, and the operating model that governs how entities work on one record set.",
    "rep.templatesTitle": "Standard reports",
    "rep.download": "Download CSV",

    "rep.report.people": "Directory",
    "rep.reportDesc.people": "Every active person with contact, validation, expertise and QF signals.",
    "rep.report.engagements": "QF engagements",
    "rep.reportDesc.engagements": "All interactions logged across entities, by type and date.",
    "rep.report.succession": "Succession pipeline",
    "rep.reportDesc.succession": "Positions, mapped candidates, stage and appointment status.",
    "rep.report.projects": "Projects",
    "rep.reportDesc.projects": "Projects with team size, linked interactions and dates.",

    "rep.standardsTitle": "Operating model & reporting standards",
    "rep.standardsIntro": "How the multi-entity model works over one shared record set.",
    "rep.standard1": "One directory. Data is shared across QF entities; access is segmented by role and grant.",
    "rep.standard2": "Each entity has an accountable focal person and a data-quality SLA, tracked in governance.",
    "rep.standard3": "Every mutation is audited. Profiles carry an entity validation state and a completeness score.",
    "rep.standard4": "Reports export as CSV against the same benchmarks the data-health view scores.",
  },
  ar: {
    "nav.reports": "التقارير",

    "rep.title": "التقارير ونموذج التشغيل",
    "rep.intro":
      "قوالب تقارير معيارية على الدليل المشترك، ونموذج التشغيل الذي يحكم كيفية عمل الكيانات على مجموعة سجلات واحدة.",
    "rep.templatesTitle": "التقارير المعيارية",
    "rep.download": "تنزيل CSV",

    "rep.report.people": "الدليل",
    "rep.reportDesc.people": "كل شخص نشط مع بيانات الاتصال والتحقق والخبرة وإشارات المؤسسة.",
    "rep.report.engagements": "تعاملات المؤسسة",
    "rep.reportDesc.engagements": "كل التعاملات المسجّلة عبر الكيانات، حسب النوع والتاريخ.",
    "rep.report.succession": "مسار التعاقب",
    "rep.reportDesc.succession": "المناصب والمرشحون المرتبطون والمرحلة وحالة التعيين.",
    "rep.report.projects": "المشاريع",
    "rep.reportDesc.projects": "المشاريع مع حجم الفريق والتعاملات المرتبطة والتواريخ.",

    "rep.standardsTitle": "نموذج التشغيل ومعايير التقارير",
    "rep.standardsIntro": "كيف يعمل النموذج متعدد الكيانات على مجموعة سجلات مشتركة واحدة.",
    "rep.standard1": "دليل واحد. البيانات مشتركة عبر كيانات مؤسسة قطر؛ والوصول مُجزّأ حسب الدور والصلاحية.",
    "rep.standard2": "لكل كيان مسؤول محوري واتفاقية مستوى خدمة لجودة البيانات، متتبَّعة في الحوكمة.",
    "rep.standard3": "كل تعديل مُدقّق. تحمل الملفات حالة تحقق الكيان ودرجة اكتمال.",
    "rep.standard4": "تُصدَّر التقارير بصيغة CSV وفق المعايير نفسها التي تقيّمها رؤية صحة البيانات.",
  },
} as const;
