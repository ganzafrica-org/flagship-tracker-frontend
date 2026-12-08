import { useSyncExternalStore } from "react";

export type ReadinessLevel = "legal" | "sops" | "capacity" | "finance" | "monitoring";
export type ReadinessRating = "not_assessed" | "not_started" | "in_progress" | "established" | "in_place";
export type Severity = "high" | "medium" | "low";
export type ReformStatus = "proposed" | "in_dialogue" | "adopted" | "stalled";

export interface Policy {
  id: string;
  name: string;
  type: string;
  period: string;
  leadInstitution: string;
  status: string;
  flagships: string;
  commitments: string;
  context: string;
}

export interface Assessment {
  id: string;
  policyId: string;
  date: string;
  ratings: Record<ReadinessLevel, ReadinessRating>;
  narrative: string;
  evidence: string;
}

export interface Bottleneck {
  id: string;
  policyId: string;
  issue: string;
  level: ReadinessLevel;
  severity: Severity;
  owner: string;
  reform: string;
  engagementPoint: string;
  status: ReformStatus;
  targetDate: string;
}

export interface ResultIndicator {
  id: string;
  framework: string;
  name: string;
  baseline: string;
  target: string;
  actual: string;
  year: number;
  verification: string;
}

export interface Initiative {
  id: string;
  name: string;
  priorityArea: string;
  agency: string;
  timeFrame: string;
  valueChain: string;
  district: string;
  youthTargeted: number;
  fundsRwf: number;
  contact: string;
}

export interface SupportEntry {
  id: string;
  policyId: string;
  when: string;
  what: string;
  by: string;
}

export interface PolicyState {
  policies: Policy[];
  assessments: Assessment[];
  bottlenecks: Bottleneck[];
  indicators: ResultIndicator[];
  initiatives: Initiative[];
  support: SupportEntry[];
}

export const READINESS_LEVELS: { id: ReadinessLevel; label: string }[] = [
  { id: "legal", label: "Legal anchoring" },
  { id: "sops", label: "SOPs and guidelines" },
  { id: "capacity", label: "Technical and human capacity" },
  { id: "finance", label: "Financial resources" },
  { id: "monitoring", label: "M&E" },
];

export function ratingLabel(rating: ReadinessRating) {
  if (rating === "not_assessed") return "Not assessed";
  if (rating === "not_started") return "Not started";
  if (rating === "in_progress") return "In progress";
  if (rating === "established") return "Established";
  return "Fully in place";
}

export function ratingColor(rating: ReadinessRating) {
  if (rating === "not_assessed") return "#E5E7EB";
  if (rating === "not_started") return "#FECACA";
  if (rating === "in_progress") return "#FDE68A";
  if (rating === "established") return "#BBF7D0";
  return "#1F8A4C";
}

function ratings(legal: ReadinessRating, sops: ReadinessRating, capacity: ReadinessRating, finance: ReadinessRating, monitoring: ReadinessRating): Record<ReadinessLevel, ReadinessRating> {
  return { legal, sops, capacity, finance, monitoring };
}

function seed(): PolicyState {
  const policies: Policy[] = [
    policy("pol1", "PSTA 5 (2024/25–2028/29)", "Strategy", "2024/25–2028/29", "MINAGRI", "Launched Dec 2024", "", "", "Launched Dec 2024. No dedicated law, no SOPs yet. Coordination units exist. Budget framework exists, mobilization ongoing. Results framework exists but M&E tools aren't institutionalized."),
    policy("pol2", "NS-YEAS (2025/26–2029/30)", "Strategy", "2025/26–2029/30", "MINAGRI", "Launched Nov 2025", "", "", "Launched Nov 2025. No law, SOPs not rolled out, technical teams not set, no budget allocated. Clear M&E framework. No bottlenecks recorded."),
    policy("pol3", "Livestock Development Strategy", "Strategy", "5-year plan", "MINAGRI, RAB", "Programmes running", "", "", "5-year plan, programmes running, funded from the national budget plus partners, high-level M&E. Risks: no annual action plans, limited funds, unclear roles."),
    policy("pol4", "Land Market Rental Policy", "Policy", "", "MINAGRI, AGRA", "No updates since late 2024", "", "", "Consultant recruitment was under way in late 2024 and there have been no updates since. Almost every level is no information."),
    policy("pol5", "Youth in Agribusiness Flagships", "Programme", "", "RAB", "Seven flagships underway", "Seven flagships, 6,000+ youth and women", "", "Seven flagships for 6,000+ youth and women. Some have operational plans, most don't. No M&E information."),
    policy("pol6", "Climate Smart Agriculture Investment Plan", "Investment plan", "", "MINAGRI, Rwanda Green Fund, IFC", "Launched June 2025", "", "", "Launched June 2025, USD 335.4M private investment. No law, SOPs, team or M&E known."),
    policy("pol7", "Climate Smart Public Works Manual and Guidelines", "Manual", "", "LODA, MINAGRI", "Manual under development", "", "", "Manual and SOPs under development. No law. Needs a joint team and clear selection criteria."),
    policy("pol8", "Highly Hazardous Pesticides Phase-Out Roadmap", "Roadmap", "", "MINAGRI, RICA, EU SAKA", "Not yet published", "", "", "Roadmap developed but not yet published. No law known, no action plans or M&E information."),
    policy("pol9", "E-SOKO Project", "Project", "", "MINAGRI, RYAF", "Government-funded", "", "", "Guidelines and the e-Soko Plus monitoring system exist, now government-funded. Risks: agents poorly trained and frequently replaced."),
    policy("pol10", "GESI Index and Simulation Tool", "Tool", "", "GGGI, REMA", "In development", "", "", "In development. Joint technical team exists, Canada-funded, user manuals being written. No M&E information."),
    policy("pol11", "Rwanda Gender Snapshot", "Snapshot", "", "UN Women, NISR", "Not yet institutionalized", "", "", "Methodology and protocols exist, and the snapshot is itself an M&E tool. Risk: not yet institutionalized in government."),
    policy("pol12", "Natural Capital Accounts", "Accounts", "", "NISR, EU", "SOPs being developed", "", "", "SOPs being developed, EU-funded. No M&E information. Risks: data gaps, weak coordination."),
    policy("pol13", "Food Innovation Hub", "Hub", "", "Wageningen University, Vanguard Economics", "Under development", "", "", "Under development. Funding unknown."),
    policy("pol14", "AgriConnect Compact", "Compact", "", "World Bank", "Compact being prepared", "", "", "First compact being prepared. Little information on law, SOPs or budget."),
  ];
  const assessments: Assessment[] = [
    { id: "a1", policyId: "pol1", date: "2024-12-01", ratings: ratings("not_started", "not_started", "established", "in_progress", "in_progress"), narrative: policies[0].context, evidence: "" },
    { id: "a2", policyId: "pol2", date: "2025-11-01", ratings: ratings("not_started", "in_progress", "not_started", "not_started", "established"), narrative: policies[1].context, evidence: "" },
    { id: "a3", policyId: "pol3", date: "", ratings: ratings("not_assessed", "not_started", "in_progress", "in_progress", "established"), narrative: policies[2].context, evidence: "" },
    { id: "a4", policyId: "pol4", date: "2024-11-01", ratings: ratings("not_assessed", "not_assessed", "not_assessed", "not_assessed", "not_assessed"), narrative: policies[3].context, evidence: "" },
    { id: "a5", policyId: "pol5", date: "", ratings: ratings("not_assessed", "in_progress", "not_assessed", "not_assessed", "not_assessed"), narrative: policies[4].context, evidence: "" },
    { id: "a6", policyId: "pol6", date: "2025-06-01", ratings: ratings("not_started", "not_assessed", "not_assessed", "established", "not_assessed"), narrative: policies[5].context, evidence: "" },
    { id: "a7", policyId: "pol7", date: "", ratings: ratings("not_started", "in_progress", "not_started", "not_assessed", "not_assessed"), narrative: policies[6].context, evidence: "" },
    { id: "a8", policyId: "pol8", date: "", ratings: ratings("not_assessed", "in_progress", "not_assessed", "not_assessed", "not_assessed"), narrative: policies[7].context, evidence: "" },
    { id: "a9", policyId: "pol9", date: "", ratings: ratings("not_assessed", "established", "in_progress", "in_place", "in_place"), narrative: policies[8].context, evidence: "" },
    { id: "a10", policyId: "pol10", date: "", ratings: ratings("not_assessed", "in_progress", "established", "established", "not_assessed"), narrative: policies[9].context, evidence: "" },
    { id: "a11", policyId: "pol11", date: "", ratings: ratings("not_assessed", "established", "in_progress", "not_assessed", "in_place"), narrative: policies[10].context, evidence: "" },
    { id: "a12", policyId: "pol12", date: "", ratings: ratings("not_assessed", "in_progress", "in_progress", "established", "not_assessed"), narrative: policies[11].context, evidence: "" },
    { id: "a13", policyId: "pol13", date: "", ratings: ratings("not_assessed", "not_assessed", "not_assessed", "not_assessed", "not_assessed"), narrative: policies[12].context, evidence: "" },
    { id: "a14", policyId: "pol14", date: "", ratings: ratings("not_assessed", "not_assessed", "not_assessed", "not_assessed", "not_assessed"), narrative: policies[13].context, evidence: "" },
  ];
  const support: SupportEntry[] = [
    { id: "g1", policyId: "pol1", when: "", what: "Flagship tracking tool; helping disseminate manuals to districts", by: "GanzAfrica" },
    { id: "g2", policyId: "pol2", when: "", what: "Helped draft and launch it; young analysts embedded in MINAGRI", by: "GanzAfrica" },
    { id: "g3", policyId: "pol3", when: "", what: "Embedded livestock specialist", by: "GanzAfrica" },
    { id: "g4", policyId: "pol4", when: "", what: "Evaluated consultant candidates", by: "GanzAfrica" },
    { id: "g5", policyId: "pol5", when: "", what: "Building the tracker", by: "GanzAfrica" },
    { id: "g7", policyId: "pol7", when: "", what: "Brainstorming session", by: "GanzAfrica" },
    { id: "g8", policyId: "pol8", when: "", what: "Stakeholder awareness activities", by: "GanzAfrica" },
    { id: "g9", policyId: "pol9", when: "", what: "Physical verification of implementation", by: "GanzAfrica" },
    { id: "g10", policyId: "pol10", when: "", what: "Technical validation and project pipeline", by: "GanzAfrica" },
    { id: "g11", policyId: "pol11", when: "", what: "Validated frameworks and gaps", by: "GanzAfrica" },
    { id: "g12", policyId: "pol12", when: "", what: "Technical validation", by: "GanzAfrica" },
    { id: "g13", policyId: "pol13", when: "", what: "Initial brainstorming workshop", by: "GanzAfrica" },
    { id: "g14", policyId: "pol14", when: "", what: "First brainstorming on value chain prioritization", by: "GanzAfrica" },
  ];
  return { policies, assessments, bottlenecks: [], indicators: [], initiatives: [], support };
}

function policy(id: string, name: string, type: string, period: string, leadInstitution: string, status: string, flagships: string, commitments: string, context: string): Policy {
  return { id, name, type, period, leadInstitution, status, flagships, commitments, context };
}

let state = seed();
const listeners = new Set<() => void>();

function setState(next: PolicyState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function usePolicies() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

export function latestAssessment(policyId: string, assessments: Assessment[]) {
  return assessments
    .filter((row) => row.policyId === policyId)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
}

export function addPolicy(input: Omit<Policy, "id">) {
  setState({ ...state, policies: [...state.policies, { ...input, id: `pol${state.policies.length + 1}` }] });
}

export function updatePolicy(id: string, patch: Partial<Omit<Policy, "id">>) {
  setState({ ...state, policies: state.policies.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deletePolicy(id: string) {
  setState({
    ...state,
    policies: state.policies.filter((row) => row.id !== id),
    assessments: state.assessments.filter((row) => row.policyId !== id),
    bottlenecks: state.bottlenecks.filter((row) => row.policyId !== id),
    support: state.support.filter((row) => row.policyId !== id),
  });
}

export function updateAssessment(id: string, patch: Partial<Omit<Assessment, "id">>) {
  setState({ ...state, assessments: state.assessments.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deleteAssessment(id: string) {
  setState({ ...state, assessments: state.assessments.filter((row) => row.id !== id) });
}

export function updateBottleneck(id: string, patch: Partial<Omit<Bottleneck, "id">>) {
  setState({ ...state, bottlenecks: state.bottlenecks.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deleteBottleneck(id: string) {
  setState({ ...state, bottlenecks: state.bottlenecks.filter((row) => row.id !== id) });
}

export function addAssessment(input: Omit<Assessment, "id">) {
  setState({ ...state, assessments: [...state.assessments, { ...input, id: `a${state.assessments.length + 1}` }] });
}

export function addBottleneck(input: Omit<Bottleneck, "id">) {
  setState({ ...state, bottlenecks: [...state.bottlenecks, { ...input, id: `b${state.bottlenecks.length + 1}` }] });
}

export function addIndicator(input: Omit<ResultIndicator, "id">) {
  setState({ ...state, indicators: [...state.indicators, { ...input, id: `i${state.indicators.length + 1}` }] });
}

export function addInitiative(input: Omit<Initiative, "id">) {
  setState({ ...state, initiatives: [...state.initiatives, { ...input, id: `m${state.initiatives.length + 1}` }] });
}

export function addSupport(input: Omit<SupportEntry, "id">) {
  setState({ ...state, support: [...state.support, { ...input, id: `g${state.support.length + 1}` }] });
}
