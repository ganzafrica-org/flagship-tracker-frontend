import { useSyncExternalStore } from "react";

export type PartnerGroup = "financial" | "development";
export type CommitmentStatus = "on_track" | "at_risk" | "off_track" | "no_data";
export type Frequency = "quarterly" | "semi-annual" | "annual";
export type SubmissionState = "submitted" | "late" | "silent" | "upcoming";

export interface Partner {
  id: string;
  name: string;
  group: PartnerGroup;
  focalPerson: string;
  email: string;
  mou: string;
  onboarded: boolean;
  committedRwf: number;
  disbursedRwf: number;
}

export interface Theme {
  id: string;
  group: PartnerGroup;
  name: string;
}

export interface Kpi {
  id: string;
  ref: string;
  themeId: string;
  name: string;
  unit: string;
  direction: "increase" | "decrease";
  frequency: Frequency;
  evidenceSource: string;
  baseline: number;
  targets: { year: number; value: number }[];
}

export interface Commitment {
  id: string;
  partnerId: string;
  kpiId: string;
  status: CommitmentStatus;
  actual: number | null;
  narrative: string;
}

export type ReviewDecision = "pending" | "approved" | "returned";

export interface Submission {
  id: string;
  commitmentId: string;
  period: string;
  due: string;
  state: SubmissionState;
  actual: number | null;
  narrative?: string;
  review?: ReviewDecision;
  reviewComment?: string;
}

export interface EvidenceItem {
  id: string;
  submissionId: string;
  name: string;
  source: string;
}

export interface ReviewItem {
  id: string;
  kind: "meeting" | "minutes" | "action" | "forum" | "report";
  title: string;
  date: string;
  status: string;
  notes: string;
}

export interface CommitmentsState {
  partners: Partner[];
  themes: Theme[];
  kpis: Kpi[];
  commitments: Commitment[];
  submissions: Submission[];
  evidence: EvidenceItem[];
  reviews: ReviewItem[];
}

const PERIODS = ["2025 Q4", "2026 Q1", "2026 Q2", "2026 Q3"];

function namedPartner(id: string, name: string, group: PartnerGroup): Partner {
  return {
    id,
    name,
    group,
    focalPerson: "—",
    email: "",
    mou: "—",
    onboarded: false,
    committedRwf: 0,
    disbursedRwf: 0,
  };
}

function libraryKpi(id: string, ref: string, themeId: string, name: string, frequency: Frequency, evidenceSource: string): Kpi {
  return { id, ref, themeId, name, unit: "", direction: "increase", frequency, evidenceSource, baseline: 0, targets: [] };
}

function seed(): CommitmentsState {
  const themes: Theme[] = [
    { id: "ft1", group: "financial", name: "Youth- and women-tailored agribusiness finance products" },
    { id: "ft2", group: "financial", name: "Affordable and accessible loan terms (interest, collateral, tenor, blended finance) / Financing a wider range of value chains" },
    { id: "ft3", group: "financial", name: "Timely, digital and fair lending process" },
    { id: "dt1", group: "development", name: "Multi-year funding and investment pools" },
    { id: "dt2", group: "development", name: "Investment grants for equipment" },
    { id: "dt3", group: "development", name: "Jobs created through supported investments" },
    { id: "dt4", group: "development", name: "Nutritious value chains and alignment with national initiatives" },
    { id: "dt5", group: "development", name: "Business development services and practical skills" },
    { id: "dt6", group: "development", name: "Cooperatives, market and export access" },
    { id: "dt7", group: "development", name: "Partnerships, policy and coordination" },
  ];
  const kpis: Kpi[] = [
    libraryKpi("f11", "C1.1", "ft1", "Value of agribusiness loan portfolio committed by participating financial institutions.", "annual", "Loan portfolio / institutional records"),
    libraryKpi("f12", "C1.2", "ft1", "Number of youth- and women-responsive agribusiness finance products launched and operational by participating financial institutions", "quarterly", "Product documents; launch notices; product records"),
    libraryKpi("f13", "C1.3", "ft1", "Number of unique youth- and women-led agribusiness enterprises that receive financing through participating institutions' tailored agribusiness finance products, disaggregated by sex, age, district, value chain and product. NB: This KPI counts a unique borrower across all agribusiness finance products.", "quarterly", "Loan portfolio / borrower records"),
    libraryKpi("f14", "C1.4", "ft1", "Total value of agribusiness financing disbursed to youth- and women-led enterprises through participating institutions, disaggregated by sex, age, district, value chain and product. NB: This KPI counts a unique borrower across all agribusiness finance products.", "quarterly", "Loan portfolio / disbursement records"),
    libraryKpi("f21", "C2.1", "ft2", "Average annual interest rate on agribusiness financing disbursed to youth- and women-led enterprises", "quarterly", "Loan agreements; portfolio data"),
    libraryKpi("f22", "C2.2", "ft2", "Percentage of the total value of agribusiness financing disbursed to youth- and women-led enterprises at an annual interest rate of 10% or below", "quarterly", "Loan agreements; portfolio data"),
    libraryKpi("f23", "C2.3", "ft2", "Percentage of the total value of agribusiness financing disbursed to youth- and women-led enterprises that is provided without collateral", "quarterly", "Loan agreements; portfolio data"),
    libraryKpi("f24", "C2.4", "ft2", "Percentage of the total value of agribusiness financing disbursed to youth- and women-led enterprises that is covered by a portfolio guarantee", "quarterly", "Guarantee agreements; portfolio data"),
    libraryKpi("f25", "C2.5", "ft2", "Number of youth- and women-responsive agribusiness finance products with repayment schedules explicitly aligned with borrowers' production and/or revenue cycles", "semi-annual", "Product terms; credit policy"),
    libraryKpi("f26", "C2.6", "ft2", "Total value of agribusiness financing disbursed to youth- and women-led enterprises through products with repayment schedules aligned to production nd/or revenue cycles", "semi-annual", "Product terms; loan portfolio"),
    libraryKpi("f27", "C2.7", "ft2", "Total value of blended finance provided to youth- and women-led agribusinesses, disaggregated by grant and loan components", "semi-annual", "Blended finance agreements; disbursement records"),
    libraryKpi("f28", "C2.8", "ft2", "Grant-to-loan ratio of blended finance provided to youth- and women-led agribusinesses", "semi-annual", "Blended finance agreements; disbursement records"),
    libraryKpi("f31", "C3.1", "ft3", "Number of youth- and women-responsive agribusiness finance products with an operational digital application channel", "semi-annual", "System records; product documentation"),
    libraryKpi("f32", "C3.2", "ft3", "Percentage of eligible youth and women agribusiness finance applications submitted through digital channels", "semi-annual", "System records; digital verification"),
    libraryKpi("f33", "C3.3", "ft3", "Average number of working days between receipt of a complete eligible loan application and disbursement of financing", "semi-annual", "Loan system time-stamps"),
    libraryKpi("d11", "C1.1", "dt1", "Total value of financial resources committed or mobilized by development partners to support youth- and women-led agribusiness initiatives", "semi-annual", "Grant agreements; approved budgets; disbursement records"),
    libraryKpi("d12", "C1.2", "dt1", "Percentage of the identified RWF 9 billion youth agribusiness financing gap covered by financing disbursed by participating partners", "annual", "Derived from commitment and disbursement records"),
    libraryKpi("d21", "C2.1", "dt2", "Number of youth-led agribusinesses receiving equipment grants, and average proportion of eligible equipment costs covered by the grant", "quarterly", "Grant agreements; beneficiary register; invoices; payment records"),
    libraryKpi("d31", "C3.1", "dt3", "Number of additional direct and indirect jobs sustained or created through Youth FAST-supported investments and programmes, disaggregated by sex, age, region and value chain", "semi-annual", "Enterprise reports; payroll records; beneficiary surveys; tracer studies"),
    libraryKpi("d41", "C4.1", "dt4", "Total value of investment committed or mobilized to support youth- and women-led agribusinesses in priority value chains", "semi-annual", "Value-chain assessments; investment plans; funding agreements"),
    libraryKpi("d51", "C5.1", "dt5", "Number of youth and women receiving agribusiness development support through Youth FAST-supported capacity-building and business development services", "quarterly", "BDS attendance; proposal review records; referral logs"),
    libraryKpi("d61", "C6.1", "dt6", "Number of agribusiness cooperatives receiving targeted organizational or operational support", "semi-annual", "Diagnostic reports; action plans; support records"),
    libraryKpi("d62", "C6.2", "dt6", "Percentage of supported agribusiness cooperatives that demonstrate improvement in at least one agreed priority structural or operational area following support", "semi-annual", "Diagnostic reports; action plans; follow-up assessments"),
    libraryKpi("d71", "C7.1", "dt7", "Number of formal Youth FAST partnerships established with relevant stakeholders, and percentage with an active jointly agreed workplan", "semi-annual", "Signed MoUs; joint workplans"),
    libraryKpi("d72", "C7.2", "dt7", "Number of youth-responsive agribusiness policies or programmes adopted or implemented with Youth FAST support", "semi-annual", "Approved policy documents; programme records"),
    libraryKpi("d73", "C7.3", "dt7", "Number of youth-led agribusiness SMEs receiving targeted support through Youth FAST-supported policies or programmes", "semi-annual", "SME beneficiary register"),
    libraryKpi("d74", "C7.4", "dt7", "Percentage of relevant Youth FAST programmes reviewed through the established coordination mechanism, and number of agreed joint actions completed", "quarterly", "Terms of reference; meeting minutes; joint action tracker"),
    libraryKpi("d75", "C7.5", "dt7", "Percentage of scheduled Youth FAST progress reviews conducted as planned, and percentage of partners submitting required progress information on time", "quarterly", "Meeting minutes; tracker submissions"),
    libraryKpi("d76", "C7.6", "dt7", "Annual Youth FAST Forum conducted and annual progress report published", "annual", "Forum records; published progress report"),
  ];
  const partners: Partner[] = [
    namedPartner("p1", "Access to Finance Rwanda", "financial"),
    namedPartner("p2", "Rwanda National Bank", "financial"),
    namedPartner("p3", "Rwanda Development Bank", "financial"),
    namedPartner("p4", "I&M Bank", "financial"),
    namedPartner("p5", "Equity Bank", "financial"),
    namedPartner("p6", "AGRA", "development"),
    namedPartner("p7", "FAO", "development"),
    namedPartner("p8", "GAIN", "development"),
    namedPartner("p9", "WFP", "development"),
    namedPartner("p10", "TBI", "development"),
    namedPartner("p11", "IFPRI", "development"),
    namedPartner("p12", "ILRI", "development"),
    namedPartner("p13", "SACA-EU", "development"),
    namedPartner("p14", "AGRIRESEARCH", "development"),
    namedPartner("p15", "Green Fund Rwanda", "development"),
    namedPartner("p16", "Youth4Nutrition", "development"),
    namedPartner("p17", "RYAF", "development"),
    namedPartner("p18", "GanzAfrica", "development"),
    namedPartner("p19", "HORECCO", "development"),
  ];
  return { partners, themes, kpis, commitments: [], submissions: [], evidence: [], reviews: [] };
}

let state = seed();
const listeners = new Set<() => void>();

function setState(next: CommitmentsState) {
  state = next;
  listeners.forEach((listener) => listener());
}

export function useCommitments() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => state,
  );
}

export function addKpi(input: Omit<Kpi, "id">) {
  setState({ ...state, kpis: [...state.kpis, { ...input, id: `k${state.kpis.length + 1}` }] });
}

export function addPartner(input: Omit<Partner, "id">) {
  setState({ ...state, partners: [...state.partners, { ...input, id: `p${state.partners.length + 1}` }] });
}

export function updatePartner(id: string, patch: Partial<Omit<Partner, "id">>) {
  setState({ ...state, partners: state.partners.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deletePartner(id: string) {
  const commitmentIds = new Set(state.commitments.filter((row) => row.partnerId === id).map((row) => row.id));
  const submissionIds = new Set(state.submissions.filter((row) => commitmentIds.has(row.commitmentId)).map((row) => row.id));
  setState({
    ...state,
    partners: state.partners.filter((row) => row.id !== id),
    commitments: state.commitments.filter((row) => row.partnerId !== id),
    submissions: state.submissions.filter((row) => !commitmentIds.has(row.commitmentId)),
    evidence: state.evidence.filter((row) => !submissionIds.has(row.submissionId)),
  });
}

export function updateKpi(id: string, patch: Partial<Omit<Kpi, "id">>) {
  setState({ ...state, kpis: state.kpis.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deleteKpi(id: string) {
  const commitmentIds = new Set(state.commitments.filter((row) => row.kpiId === id).map((row) => row.id));
  const submissionIds = new Set(state.submissions.filter((row) => commitmentIds.has(row.commitmentId)).map((row) => row.id));
  setState({
    ...state,
    kpis: state.kpis.filter((row) => row.id !== id),
    commitments: state.commitments.filter((row) => row.kpiId !== id),
    submissions: state.submissions.filter((row) => !commitmentIds.has(row.commitmentId)),
    evidence: state.evidence.filter((row) => !submissionIds.has(row.submissionId)),
  });
}

export function updateCommitment(id: string, patch: Partial<Omit<Commitment, "id">>) {
  setState({ ...state, commitments: state.commitments.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deleteCommitment(id: string) {
  const submissionIds = new Set(state.submissions.filter((row) => row.commitmentId === id).map((row) => row.id));
  setState({
    ...state,
    commitments: state.commitments.filter((row) => row.id !== id),
    submissions: state.submissions.filter((row) => row.commitmentId !== id),
    evidence: state.evidence.filter((row) => !submissionIds.has(row.submissionId)),
  });
}

export function updateSubmission(id: string, patch: Partial<Omit<Submission, "id">>) {
  setState({ ...state, submissions: state.submissions.map((row) => (row.id === id ? { ...row, ...patch } : row)) });
}

export function deleteSubmission(id: string) {
  setState({
    ...state,
    submissions: state.submissions.filter((row) => row.id !== id),
    evidence: state.evidence.filter((row) => row.submissionId !== id),
  });
}

export function deleteEvidence(id: string) {
  setState({ ...state, evidence: state.evidence.filter((row) => row.id !== id) });
}

export function addCommitment(input: Omit<Commitment, "id">) {
  const id = `c${state.commitments.length + 1}`;
  const submission: Submission = {
    id: `s-new-${id}`,
    commitmentId: id,
    period: "2026 Q3",
    due: "2026-10-15",
    state: "upcoming",
    actual: input.actual,
  };
  setState({
    ...state,
    commitments: [...state.commitments, { ...input, id }],
    submissions: [...state.submissions, submission],
  });
}

export function addSubmission(input: Omit<Submission, "id">) {
  setState({ ...state, submissions: [...state.submissions, { ...input, id: `s${state.submissions.length + 1}` }] });
}

export function recordKpiSubmission(input: { commitmentId: string; period: string; due: string; actual: number | null; narrative: string; evidenceName: string }) {
  const id = `s${state.submissions.length + 1}`;
  const submission: Submission = {
    id,
    commitmentId: input.commitmentId,
    period: input.period,
    due: input.due,
    state: "submitted",
    actual: input.actual,
    narrative: input.narrative,
    review: "pending",
  };
  const evidence = input.evidenceName.trim()
    ? [...state.evidence, { id: `e${state.evidence.length + 1}`, submissionId: id, name: input.evidenceName.trim(), source: "Partner submission" }]
    : state.evidence;
  setState({ ...state, submissions: [...state.submissions, submission], evidence });
}

export function reviewSubmission(id: string, review: ReviewDecision, reviewComment: string) {
  setState({
    ...state,
    submissions: state.submissions.map((row) => (row.id === id ? { ...row, review, reviewComment } : row)),
  });
}

export function addEvidence(input: Omit<EvidenceItem, "id">) {
  setState({ ...state, evidence: [...state.evidence, { ...input, id: `e${state.evidence.length + 1}` }] });
}

export function addReview(input: Omit<ReviewItem, "id">) {
  setState({ ...state, reviews: [...state.reviews, { ...input, id: `r${state.reviews.length + 1}` }] });
}

export function groupLabel(group: PartnerGroup) {
  return group === "financial" ? "Financial institutions" : "Development partners";
}

export function statusLabel(status: CommitmentStatus) {
  if (status === "on_track") return "On track";
  if (status === "at_risk") return "At risk";
  if (status === "off_track") return "Off track";
  return "No data";
}

export function rwf(value: number) {
  if (value >= 1_000_000_000) return `${(value / 1_000_000_000).toFixed(1)}bn`;
  if (value >= 1_000_000) return `${Math.round(value / 1_000_000)}m`;
  return value.toLocaleString("en-US");
}

export const REPORTING_PERIODS = PERIODS;
