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
  levels: Record<ReadinessLevel, string>;
  bottleneck: string;
  reform: string;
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

export type HeatSummary = "strong" | "partial" | "weak" | "no_info";

export const READINESS_LEVELS: { id: ReadinessLevel; label: string; shortLabel: string; question: string }[] = [
  { id: "legal", label: "Legal and regulatory anchoring", shortLabel: "Legal anchoring", question: "Has the policy been translated into laws, regulations, or ministerial directives?" },
  { id: "sops", label: "Operationalization (SOPs and guidelines)", shortLabel: "SOPs and guidelines", question: "Have standard operating procedures or technical manuals been developed?" },
  { id: "capacity", label: "Technical and human capacity", shortLabel: "Technical and human capacity", question: "Have technical teams been mobilized? Is there adequate expertise? Are there capacity building programs in place?" },
  { id: "finance", label: "Financial resources", shortLabel: "Financial resources", question: "Is there a budget framework and resource mobilization strategy? Has funding been mobilized and disbursed?" },
  { id: "monitoring", label: "Monitoring, tracking and evaluation", shortLabel: "M&E", question: "Is the M&E framework available and institutionalized to track indicators, outcomes, and impact?" },
];

const HEAT: Record<string, Record<ReadinessLevel, HeatSummary>> = {
  pol1: { legal: "partial", sops: "weak", capacity: "partial", finance: "partial", monitoring: "partial" },
  pol2: { legal: "partial", sops: "weak", capacity: "weak", finance: "weak", monitoring: "strong" },
  pol3: { legal: "partial", sops: "partial", capacity: "strong", finance: "partial", monitoring: "partial" },
  pol4: { legal: "no_info", sops: "no_info", capacity: "no_info", finance: "no_info", monitoring: "no_info" },
  pol5: { legal: "no_info", sops: "partial", capacity: "partial", finance: "partial", monitoring: "no_info" },
};

const HEAT_NAME: Record<string, string> = {
  pol1: "PSTA 5",
  pol2: "NS-YEAS",
  pol3: "Livestock strategy",
  pol4: "Land market rental policy",
  pol5: "Youth flagships",
};

export function levelHeat(policy: Policy, level: ReadinessLevel): HeatSummary {
  return HEAT[policy.id]?.[level] ?? "no_info";
}

export function heatName(policy: Policy) {
  return HEAT_NAME[policy.id] ?? policy.name;
}

export function heatLabel(summary: HeatSummary) {
  if (summary === "strong") return "Strong";
  if (summary === "partial") return "Partial";
  if (summary === "weak") return "Weak";
  return "No info";
}

export function heatColor(summary: HeatSummary) {
  if (summary === "strong") return "#86EFAC";
  if (summary === "partial") return "#FDE68A";
  if (summary === "weak") return "#FCA5A5";
  return "#E5E7EB";
}

export function heatText(_summary: HeatSummary) {
  return "#111827";
}

export function heatLegend(summary: HeatSummary) {
  if (summary === "strong") return "Strong: in place and working";
  if (summary === "partial") return "Partial: started or planned";
  if (summary === "weak") return "Weak: not yet in place";
  return "No information";
}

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

function seed(): PolicyState {
  const policies: Policy[] = [
    policy(
      "pol1",
      "PSTA 5 (2024/25 - 2028/9)",
      "Strategy",
      "2024/25 - 2028/9",
      "",
      "",
      "",
      "",
      "Policy framework launched in December 2024, ushering a shift from a sectoral approach to a food systems approach on programmatic planning and implementation. It emphasizes resilient agri-food systems to increase productivity and competitiveness. Emphasis on inclusion and empowerment for youth and women in agri-food systems",
      {
        legal: "Early implementation phase, strategy being translated into programs for implementation and government agencies aligning programs to the strategy. No dedicated law and no new regulations yet, implementation being facilitated through existing regulations.",
        sops: "No standard operating procedures reported yet, and operational manuals are expected to guide implementation, however the strategy already has implementation guidelines as a strating point.",
        capacity: "Some technical teams including Food Systems Coordination Unit, the Flagships Implementation Committee were put in place to support PSTA5 implementation.",
        finance: "Budget framework exist, but mobilization is ongoing with development partners and investors.",
        monitoring: "PSTA5 has a results framework and indicators, however M&E systems and tools still need to be institutionalized.",
      },
      "Without PSTA5 translated into a law, enforcement remain subjective and may rely on Ministerial directives. Without clear standard operating procedures and implementation manuals, awareness and clarity on implementation among stakeholders and beneficiaries remain limited, especially the youth whose participation in agrifood systems is a major objective under PSTA5. Uncertainty on the funding portion expected from external donors may delay implementation. M & E systems and tools need to be institutionalized early to ensure accountability and learning early.",
      "Institutionalize monitoring framework and tools for accountability. Develop standard operating procedures and implementation manuals and disseminate to ensure awareness and clarity among stakeholders at all levels. Ensure alignment of laws with PSTA5 for clarity in enforcement.",
    ),
    policy(
      "pol2",
      "National Strategy for Youth Employment in Agri-food Systems (NS-YEAS 2025/26 - 2029/30)",
      "Strategy",
      "2025/26 - 2029/30",
      "MINAGRI",
      "",
      "",
      "",
      "Launched in November 2025, aimed to create 770,000 jobs for youth. Designed to mainstream job creation and youth inclusion priorities under PSTA5 in alignment with the National Employment and Skills Strategy (NESS 2024 - 2029).",
      {
        legal: "Inception and rollout phase. No dedicated law, but implementation will progress within the existing legal framework of employment and food systems policies.",
        sops: "SOPs specific to youth employment in agri-food systems are not yet fully rolled out",
        capacity: "Technical teams yet to be set up, but will mostly use existing teams. Its not clear yet which technical teams will lead the implementation",
        finance: "The strategy is expected to draw funding from NESS, but no budget allocation has been done yet. Comprehensive allocations are still in discussion with partners and donors",
        monitoring: "The strategy has a clear M&E framework with clear indicators and targets. Institutionalization of this framework in line with PSTA5 M&E framework will be critical",
      },
      "none yet",
      "none yet",
    ),
    policy(
      "pol3",
      "Livestock Development Strategy",
      "Strategy",
      "",
      "MINAGRI, RAB",
      "",
      "",
      "",
      "To meet PSTA 5 component one, sub-component 1.2, which focuses on modernized animal resources production and productivity, MINAGRI developed a five-year Livestock Development Strategy spanning the full duration of PSTA 5. The strategy aims to operationalize animal development interventions under PSTA 5.",
      {
        legal: "Several programs are being implemented to bring to life what's stipulated in the strategy, such as animal products pricing recalibration to reflect real costs of farmers, and customized livestock training to build farmers' capacity.",
        sops: "There is a 5 year implementation plan of the strategy.",
        capacity: "MINAGRI and RAB animal departments are in charge of implementing the strategy.",
        finance: "Resources come from the national budget for agriculture, while the other part is being mobilized from partners.",
        monitoring: "The strategy has a high-level M&E Framework, and detailed monitoring will use the comprehensive Food Systems M&E framework of the Food Systems Unit.",
      },
      "The strategy might not lead to success upon any of the following: No detailed annual action plans to drive implementation. Limited financial resources. No clear structure on who does what.",
      "For the strategy to work we propose: Developing annual action plans with quartely targets to drive implementation. Make clear task allocation so that everyone knows what are supposed to do. Have a clear strategy for resource mobilization.",
    ),
    policy(
      "pol4",
      "Land Market Rental Policy",
      "Policy",
      "",
      "MINAGRI, AGRA",
      "",
      "",
      "",
      "To support the modernized agriculture objective under component one of PSTA 5, MINAGRI is developing a Land Market Rental Policy that will enable investors and youth to access land for large-scale agricultural production. While the recruitment process for a consultant to formulate the policy was underway toward the end of 2024, there are currently no updates on the progress of this initiative.",
      {
        legal: "No information available on laws about the program",
        sops: "No information available on whethere there are clear guidelines for implementation.",
        capacity: "In late 2024 MINAGRI and AGRA were in a process to recruit a consultant to develop the program. Currently, there is no information available on the status of such efforts.",
        finance: "AGRA would fund the work to develop the program, but currently there is no information available on the status of such efforts.",
        monitoring: "No information available on whether there is an already established M&E for this initiative.",
      },
      "This initiative might fail if there is any ot the following: Lack of a consultant to develop the policy. Lack of funding to do the work.",
      "For this initiative to work we propose: Hiring a competitive consultant who understands the Rwanda's land dynamics and agriculture sector.",
    ),
    policy(
      "pol5",
      "Youth in Agribusiness Flagships",
      "Programme",
      "",
      "RAB",
      "",
      "Seven flagships, 6,000+ youth and women",
      "",
      "The Ministry developed seven flagships aimed at creating jobs and agribusiness opportunities for 6,000+ youth and women. Some flagships are already underway, including those in the forage value chain, while others are still under development",
      {
        legal: "No information on regulatory framework for the flagships. However, since they are implementation-led, they might fall under RAB's jurisdiction, with the over sight of MINAGRI Agriculture Modernization Department",
        sops: "Some flagships including forage-based flagships have operationalization plans, but most remain without any operationalization plans.",
        capacity: "RAB is leading implementation, and a flagship implementation committee was proposed to drive this.",
        finance: "Mobilization of resources is under way.",
        monitoring: "No information available on whether there is an M&E Framework for the flagships.",
      },
      "The flagships might not reach their fullest potential based on the following observations: Implementation in silos, without coordination of all involved teams. Lack of a joint team that oversees the implementaiton of all flagships. Lack of a strong M&E framework to drive implementation progress. Lack of required fiancial resources.",
      "For the flagships to reach their maximum impact, we suggest: Establishing a committee that is in charge of all teams that implement the flagships. This will ensure accountability, and collective action on main challenges. Develop a robust M&E to drive implementation progress. Establish teams that are dedicate to implement the flagships, one team per flagship. Engage multiple funders/donors to ensure availability of required resources.",
    ),
  ];
  const support: SupportEntry[] = [
    { id: "g1", policyId: "pol1", when: "", what: "GanzAfrica is working on supporting the development and operationalization of a flagship implementation tracking tool, which institutionalizes part of the M&E framework. Also provide support to the dissemination of implementation manuals once developed to local levels including district level, with a focus on raising awareness for youth and local leadership", by: "GanzAfrica" },
    { id: "g2", policyId: "pol2", when: "", what: "GanzAfrica was part of the technical teams in the drafting of the strategy and launch of the strategy. Teams of young analysts are already embedded in MINAGRI to advance the youth agenda in food systems and will directly support implementation of this strategy.", by: "GanzAfrica" },
    { id: "g3", policyId: "pol3", when: "", what: "GanzAfrica has an embedded livestock specialist supporting implementation through several projects that contributes to the strategy including, and animal products price calibration, livestock farmers capacity building among others.", by: "GanzAfrica" },
    { id: "g4", policyId: "pol4", when: "", what: "GanzAfrica supported evaluation of potential consultants.", by: "GanzAfrica" },
    { id: "g5", policyId: "pol5", when: "", what: "GanzAfrica is developing a tracker that will summarize progress made and give realtime updates to senior management. This will allow the management to easily see constraints as early as possible and address them on a timely manner.", by: "GanzAfrica" },
  ];
  return { policies, assessments: [], bottlenecks: [], indicators: [], initiatives: [], support };
}

function policy(
  id: string,
  name: string,
  type: string,
  period: string,
  leadInstitution: string,
  status: string,
  flagships: string,
  commitments: string,
  context: string,
  levels: Record<ReadinessLevel, string>,
  bottleneck: string,
  reform: string,
): Policy {
  return { id, name, type, period, leadInstitution, status, flagships, commitments, context, levels, bottleneck, reform };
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
  const id = `pol${state.policies.length + 1}`;
  setState({ ...state, policies: [...state.policies, { ...input, id }] });
  return id;
}

export function savePolicySupport(policyId: string, what: string) {
  const text = what.trim();
  const existing = state.support.find((row) => row.policyId === policyId);
  if (!text) {
    setState({ ...state, support: state.support.filter((row) => row.policyId !== policyId) });
    return;
  }
  if (existing) {
    setState({ ...state, support: state.support.map((row) => (row.policyId === policyId ? { ...row, what: text } : row)) });
    return;
  }
  setState({ ...state, support: [...state.support, { id: `g${state.support.length + 1}`, policyId, when: "", what: text, by: "GanzAfrica" }] });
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
