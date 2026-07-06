// Skill inference. Turns a person's broad expertise areas and current role into
// a set of granular, scored skills. Deterministic: the same person always gets
// the same skills and confidences, so results are stable across runs. This is
// the offline stand-in for the R3 "skills inference" capability; it reads only
// non-protected signals (expertise and role), never demographic attributes.

export type InferredSkillLite = { name: string; confidence: number };

// Broad expertise area -> the granular skills it implies. Ordered rough-strong
// first. Keep names in sentence case so they read as skills, not category tags.
export const SKILL_MAP: Record<string, string[]> = {
  "AI & Data Science": ["Machine learning", "Data pipeline design", "Model evaluation", "Applied AI", "Feature engineering"],
  "Machine Learning": ["Supervised learning", "Model training", "Model evaluation", "Feature engineering", "Hyperparameter tuning"],
  "Large Language Models": ["LLM fine-tuning", "Prompt engineering", "Retrieval-augmented generation", "LLM evaluation", "Model deployment"],
  "LLM Red-Teaming": ["Adversarial prompting", "Safety evaluation", "Jailbreak analysis", "Red-team methodology"],
  "Responsible AI": ["AI risk assessment", "Bias auditing", "Model governance", "Fairness evaluation", "AI policy"],
  "Conversational AI": ["Dialogue design", "Intent modelling", "Chatbot architecture", "Response generation"],
  "Dialogue Systems": ["Dialogue state tracking", "Intent classification", "Response generation", "Conversation design"],
  "Speech Recognition": ["Acoustic modelling", "Speech-to-text pipelines", "Audio feature extraction", "ASR evaluation"],
  "Machine Translation": ["Neural machine translation", "Parallel corpus curation", "Translation evaluation", "Low-resource translation"],
  "Information Retrieval": ["Search ranking", "Semantic search", "Query understanding", "Vector retrieval"],
  "Knowledge Graphs": ["Knowledge graph construction", "Ontology design", "Entity linking", "Graph querying"],
  "Graph Machine Learning": ["Graph neural networks", "Node embedding", "Link prediction", "Graph representation learning"],
  "Semantic Web": ["Ontology engineering", "RDF modelling", "Linked data", "SPARQL querying"],
  "Entity Resolution": ["Cross-entity entity resolution", "Record linkage", "Deduplication", "Identity matching"],
  "Data Integration": ["ETL pipeline design", "Schema mapping", "Master data management", "Data quality management"],
  "Data Engineering": ["Data pipeline design", "Data warehousing", "Stream processing", "Data modelling"],
  MLOps: ["Model deployment", "CI/CD for machine learning", "Model monitoring", "Feature stores"],
  "Model Risk Assessment": ["Model validation", "Risk quantification", "Model documentation", "Stress testing"],
  "Predictive Modelling": ["Time-series forecasting", "Regression analysis", "Model calibration", "Statistical modelling"],
  "Cloud Platforms": ["Cloud architecture", "Container orchestration", "Infrastructure as code", "Cloud cost optimisation"],
  Cybersecurity: ["Threat modelling", "Security auditing", "Incident response", "Identity and access management"],
  Robotics: ["Robot control", "Motion planning", "Sensor fusion", "Autonomous systems"],
  "Materials Science": ["Materials characterisation", "Computational materials", "Nanomaterials", "Materials testing"],
  "Clinical Data Science": ["Predictive clinical modelling", "EHR analytics", "Biostatistics", "Clinical data modelling"],
  "Health Informatics": ["EHR analytics", "Clinical decision support", "Health data standards", "Health system interoperability"],
  "EHR Analytics": ["EHR data analysis", "Cohort building", "Clinical coding", "Health data governance"],
  Genomics: ["Genomic data analysis", "Bioinformatics pipelines", "Variant calling", "Precision medicine"],
  Oncology: ["Cancer research", "Clinical trial design", "Tumour biology", "Translational oncology"],
  Nursing: ["Patient care planning", "Clinical nursing practice", "Care coordination", "Nursing education"],
  "Mental Health": ["Clinical psychology", "Mental health policy", "Psychotherapy", "Community mental health"],
  "Public Health": ["Epidemiology", "Health policy", "Population health", "Disease surveillance"],
  "Climate Policy": ["Climate strategy", "Emissions modelling", "Climate adaptation", "Environmental policy"],
  "Renewable Energy": ["Solar energy systems", "Energy storage", "Grid integration", "Energy policy"],
  "Sustainable Development": ["Sustainability strategy", "ESG reporting", "SDG alignment", "Circular economy"],
  "Water Security": ["Water resource management", "Desalination technology", "Water policy", "Hydrology"],
  "Food Security": ["Agricultural policy", "Food systems analysis", "Supply chain resilience", "Nutrition policy"],
  "Marine Biology": ["Marine ecology", "Coral reef research", "Marine conservation", "Oceanography"],
  "Urban Planning": ["Urban design", "Land-use planning", "Transport planning", "Smart cities"],
  "Education Reform": ["Curriculum design", "Education policy", "Learning assessment", "Teacher development"],
  "Early Childhood Education": ["Early learning curriculum", "Child development", "Play-based learning", "Early literacy"],
  "STEM Education": ["STEM curriculum design", "Inquiry-based learning", "Educational technology", "Science outreach"],
  "Higher Education": ["Academic leadership", "Research supervision", "Higher-education policy", "Accreditation"],
  "Islamic Finance": ["Sharia-compliant finance", "Sukuk structuring", "Islamic banking", "Takaful"],
  Fintech: ["Digital payments", "Financial APIs", "Regulatory technology", "Blockchain finance"],
  Entrepreneurship: ["Venture building", "Business model design", "Fundraising", "Go-to-market strategy"],
  "Digital Transformation": ["Digital strategy", "Change management", "Process automation", "Enterprise architecture"],
  "Public Policy": ["Policy analysis", "Regulatory design", "Stakeholder engagement", "Policy evaluation"],
  "International Relations": ["Diplomacy", "Geopolitical analysis", "Multilateral negotiation", "Foreign policy"],
  "Human Rights": ["Human-rights law", "Advocacy", "Policy monitoring", "International humanitarian law"],
  "Gender & Development": ["Gender policy", "Inclusive development", "Women's empowerment programmes", "Social inclusion"],
  "Media & Journalism": ["Investigative journalism", "Editorial strategy", "Digital media", "Media policy"],
  "Cultural Heritage": ["Heritage conservation", "Museum curation", "Archaeology", "Cultural policy"],
  "Sports Science": ["Sports performance analysis", "Exercise physiology", "Athlete development", "Sports policy"],
  "Executive Communication": ["Executive briefings", "Stakeholder communication", "Strategic messaging", "Public speaking"],
};

// Role keyword -> a couple of leadership or craft skills. Enriches people whose
// expertise list is short, and reflects seniority.
const ROLE_SKILLS: { match: RegExp; skills: string[] }[] = [
  { match: /chief|director|head|dean|chair|president|undersecretary|secretary-general|ceo|managing/i, skills: ["Strategic leadership", "Programme governance", "Stakeholder management"] },
  { match: /research|scientist|professor|fellow|investigator|scholar|principal/i, skills: ["Research design", "Academic publishing", "Grant writing"] },
  { match: /policy|advisor|adviser|diplomat|counsel/i, skills: ["Policy advisory", "Government relations"] },
  { match: /economist|economic/i, skills: ["Economic analysis", "Econometrics"] },
  { match: /engineer/i, skills: ["Systems engineering", "Technical delivery"] },
  { match: /partnership|business|commercial/i, skills: ["Partnership development", "Negotiation"] },
];

// Small stable hash of a string to a float in [0, 1). Deterministic jitter.
function hash01(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, n));
}

/**
 * Infer granular, scored skills for a person from their expertise and role.
 * Deterministic on the person id, so re-running is stable. Returns skills
 * sorted by confidence, highest first, capped at `max`.
 */
export function inferSkills(
  opts: { id: string; expertise: string[]; roles?: string[]; max?: number },
): InferredSkillLite[] {
  const { id, expertise, roles = [], max = 8 } = opts;
  const out = new Map<string, number>(); // lower(name) -> confidence
  const display = new Map<string, string>(); // lower(name) -> original casing

  const add = (name: string, base: number) => {
    const key = name.toLowerCase();
    const conf = clamp(Math.round(base + (hash01(id + "|" + key) * 18 - 9)), 55, 96);
    const prev = out.get(key);
    if (prev == null || conf > prev) {
      out.set(key, conf);
      display.set(key, name);
    }
  };

  // Skills from each expertise area. The first (primary) area scores highest.
  expertise.forEach((area, i) => {
    const skills = SKILL_MAP[area];
    if (!skills) return;
    const areaBase = i === 0 ? 89 : i === 1 ? 82 : 76;
    skills.forEach((sk, j) => {
      // deeper skills in a list score a touch lower
      add(sk, areaBase - j * 3);
    });
  });

  // A couple of role-derived skills, lower confidence.
  const roleText = roles.join(" ");
  for (const r of ROLE_SKILLS) {
    if (r.match.test(roleText)) {
      r.skills.slice(0, 2).forEach((sk) => add(sk, 70));
    }
  }

  return [...out.entries()]
    .map(([key, confidence]) => ({ name: display.get(key)!, confidence }))
    .sort((a, b) => b.confidence - a.confidence || a.name.localeCompare(b.name))
    .slice(0, max);
}
