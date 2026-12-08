import { Button } from "@heroui/react";
import { IconBuilding, IconClipboardList, IconListCheck, IconUsers } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";

import AppAlertDialog from "~/components/app-alert-dialog";
import AppSelect from "~/components/app-select";
import AppTextField from "~/components/app-text-field";
import AppTextarea from "~/components/app-textarea";
import { ContentTab } from "~/components/content-tab";
import { StatCard } from "~/components/stat-card";
import { DataTable, DetailsModal, FormModal, ModuleFrame, Panel, Pill, rowMenu } from "~/components/pages/modules/module-ui";
import {
  addKpi,
  addPartner,
  deleteCommitment,
  deleteEvidence,
  deleteKpi,
  deletePartner,
  deleteSubmission,
  groupLabel,
  recordKpiSubmission,
  reviewSubmission,
  updateCommitment,
  updateKpi,
  updatePartner,
  updateSubmission,
  REPORTING_PERIODS,
  rwf,
  statusLabel,
  useCommitments,
  type Frequency,
  type PartnerGroup,
} from "~/lib/modules/commitments-store";

const STATUS_TONE = {
  on_track: "good",
  at_risk: "warn",
  off_track: "bad",
  no_data: "muted",
} as const;

export function CommitmentsModule({ base, canEdit, section }: { base: string; canEdit: boolean; section: string }) {
  const [head] = section.split("/").filter(Boolean);
  if (head === "kpis") return <KpiLibrary canEdit={canEdit} />;
  if (head === "partners") return <Partners canEdit={canEdit} />;
  return <Dashboard />;
}

function kpisInGroup(data: ReturnType<typeof useCommitments>, group: PartnerGroup) {
  const themeIds = new Set(data.themes.filter((row) => row.group === group).map((row) => row.id));
  return data.kpis.filter((row) => themeIds.has(row.themeId));
}

function Dashboard() {
  const data = useCommitments();
  const financialKpis = kpisInGroup(data, "financial");
  const developmentKpis = kpisInGroup(data, "development");

  return (
    <ModuleFrame title="Dashboard" subtitle="What the YouthFAST commitment list contains. Results, money, youth and companies are not in that list yet.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard color="var(--warning)" iconBackground="var(--warning-icon-bg)" icon={<IconBuilding size={18} />} stat={data.partners.filter((row) => row.group === "financial").length} label="Financial institutions" />
        <StatCard color="var(--forest)" iconBackground="var(--forest-icon-bg)" icon={<IconUsers size={18} />} stat={data.partners.filter((row) => row.group === "development").length} label="Development partners" />
        <StatCard color="var(--accent)" iconBackground="var(--accent-icon-bg)" icon={<IconClipboardList size={18} />} stat={financialKpis.length} label="Financial institution KPIs" />
        <StatCard color="var(--accent)" iconBackground="var(--accent-icon-bg)" icon={<IconListCheck size={18} />} stat={developmentKpis.length} label="Development partner KPIs" />
      </div>
      <DataTable title="Commitments" headers={["Commitment", "Partner group", "KPIs"]} rows={data.themes.map((theme) => [
        theme.name,
        groupLabel(theme.group),
        data.kpis.filter((row) => row.themeId === theme.id).length,
      ])} />
    </ModuleFrame>
  );
}

function Partners({ canEdit }: { canEdit: boolean }) {
  const data = useCommitments();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [tab, setTab] = useState<PartnerGroup>("financial");
  const [name, setName] = useState("");
  const [group, setGroup] = useState<PartnerGroup>("financial");
  const viewing = data.partners.find((row) => row.id === viewId);
  const deleting = data.partners.find((row) => row.id === deleteId);
  function openNew() {
    setEditingId(null);
    setName("");
    setGroup(tab);
    setAdding(true);
  }
  const listed = data.partners.filter((row) => row.group === tab);
  function openEdit(id: string) {
    const partner = data.partners.find((row) => row.id === id);
    if (!partner) return;
    setEditingId(id);
    setName(partner.name);
    setGroup(partner.group);
    setAdding(true);
  }
  return (
    <ModuleFrame title="Partners" subtitle="The institutions and partners named in the YouthFAST commitment list." canEdit={canEdit} addLabel="Add partner" onAdd={openNew}>
      <FormModal isOpen={adding} onClose={() => setAdding(false)} title={editingId ? "Update partner" : "Add partner"} saveLabel={editingId ? "Save changes" : "Save partner"} saveDisabled={!name.trim()} onSave={() => { const current = data.partners.find((row) => row.id === editingId); const body = { name: name.trim(), group, focalPerson: current?.focalPerson ?? "", email: current?.email ?? "", mou: current?.mou ?? "", onboarded: current?.onboarded ?? false, committedRwf: current?.committedRwf ?? 0, disbursedRwf: current?.disbursedRwf ?? 0 }; if (editingId) updatePartner(editingId, body); else addPartner(body); setAdding(false); setName(""); }}>
        <AppTextField name="partnerName" label="Partner name" value={name} onChange={setName} isRequired className="w-full sm:col-span-2" />
      </FormModal>
      <DetailsModal isOpen={viewing != null} onClose={() => setViewId(null)} title={viewing?.name ?? "Partner"} fields={viewing ? [{ label: "Group", value: groupLabel(viewing.group) }] : []} />
      <AppAlertDialog isOpen={deleting != null} onOpenChange={(open) => !open && setDeleteId(null)} title="Delete partner?" description={deleting ? `Delete ${deleting.name}?` : ""} confirmLabel="Delete" onConfirm={() => { if (deleteId) deletePartner(deleteId); setDeleteId(null); }} />
      <ContentTab items={[{ id: "financial", label: "Financial institutions" }, { id: "development", label: "Development partners" }]} activeId={tab} onChange={(id) => setTab(id === "development" ? "development" : "financial")} />
      <DataTable title={tab === "financial" ? "Financial institutions" : "Development partners"} headers={["Partner"]} rowIds={listed.map((row) => row.id)} actions={(id) => rowMenu(canEdit, { onView: () => setViewId(id), onUpdate: () => openEdit(id), onDelete: () => setDeleteId(id) })} rows={listed.map((row) => [row.name])} />
    </ModuleFrame>
  );
}

function trendLabel(commitmentId: string, submissions: { commitmentId: string; period: string; actual: number | null }[]) {
  const points = submissions.filter((row) => row.commitmentId === commitmentId && row.actual != null);
  if (points.length < 2) return "—";
  const previous = points[points.length - 2].actual ?? 0;
  const latest = points[points.length - 1].actual ?? 0;
  if (latest > previous) return "Up";
  if (latest < previous) return "Down";
  return "Flat";
}

function PartnerProfile({ base, canEdit, id }: { base: string; canEdit: boolean; id: string }) {
  const data = useCommitments();
  const partner = data.partners.find((row) => row.id === id);
  const [viewId, setViewId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [actual, setActual] = useState("");
  const [narrative, setNarrative] = useState("");
  const [status, setStatus] = useState("on_track");
  if (!partner) return <ModuleFrame title="Partner"><p>This partner is not in the list.</p></ModuleFrame>;
  const commitments = data.commitments.filter((row) => row.partnerId === partner.id);
  const viewing = commitments.find((row) => row.id === viewId);
  const viewingKpi = data.kpis.find((item) => item.id === viewing?.kpiId);
  const history = data.submissions.filter((row) => commitments.some((item) => item.id === row.commitmentId));
  function openEdit(commitmentId: string) {
    const row = commitments.find((item) => item.id === commitmentId);
    if (!row) return;
    setEditId(commitmentId);
    setActual(row.actual == null ? "" : String(row.actual));
    setNarrative(row.narrative);
    setStatus(row.status);
  }
  return (
    <ModuleFrame title={partner.name} subtitle={`${groupLabel(partner.group)} · Focal person ${partner.focalPerson} · MoU ${partner.mou}`}>
      <Link to={`${base}/partners`} viewTransition className="text-sm font-medium text-(--accent)">Back to partners</Link>
      <Panel title="Commitments adopted">
        <p>Committed {rwf(partner.committedRwf)} RWF · Disbursed {rwf(partner.disbursedRwf)} RWF</p>
      </Panel>
      <FormModal isOpen={editId != null} onClose={() => setEditId(null)} title="Update commitment" saveLabel="Save changes" onSave={() => { if (editId) updateCommitment(editId, { actual: actual ? Number(actual) : null, narrative, status: status === "at_risk" || status === "off_track" || status === "no_data" ? status : "on_track" }); setEditId(null); }}>
        <AppTextField name="editActual" label="Actual" type="number" value={actual} onChange={setActual} />
        <AppSelect name="editStatus" label="Status" selectedKey={status} onSelectionChange={setStatus} options={[{ value: "on_track", label: "On track" }, { value: "at_risk", label: "At risk" }, { value: "off_track", label: "Off track" }, { value: "no_data", label: "No data" }]} />
        <AppTextarea name="editNarrative" label="Narrative" value={narrative} onChange={setNarrative} className="w-full sm:col-span-2" />
      </FormModal>
      <DetailsModal isOpen={viewing != null} onClose={() => setViewId(null)} title={viewingKpi ? `${viewingKpi.ref} ${viewingKpi.name}` : "Commitment"} fields={viewing ? [{ label: "Baseline", value: viewingKpi?.baseline ?? "—" }, { label: "Target", value: viewingKpi?.targets[0]?.value ?? "—" }, { label: "Actual", value: viewing.actual ?? "—" }, { label: "Status", value: statusLabel(viewing.status) }, { label: "Narrative", value: viewing.narrative || "—" }, { label: "Trend", value: trendLabel(viewing.id, data.submissions) }] : []} />
      <AppAlertDialog isOpen={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)} title={deleteId?.startsWith("submission:") ? "Delete submission?" : "Delete commitment?"} description={deleteId?.startsWith("submission:") ? "This reporting row is removed." : "This removes the commitment and its reporting history."} confirmLabel="Delete" onConfirm={() => { if (!deleteId) return; if (deleteId.startsWith("submission:")) deleteSubmission(deleteId.slice("submission:".length)); else deleteCommitment(deleteId); setDeleteId(null); }} />
      <DataTable title="Scorecard" headers={["KPI", "Baseline", "Target", "Actual", "% achieved", "Trend", "Narrative", "Status"]} rowIds={commitments.map((row) => row.id)} actions={(rowId) => rowMenu(canEdit, { onView: () => setViewId(rowId), onUpdate: () => openEdit(rowId), onDelete: () => setDeleteId(rowId) })} rows={commitments.map((row) => {
        const kpi = data.kpis.find((item) => item.id === row.kpiId);
        const target = kpi?.targets[0]?.value ?? 0;
        const pct = row.actual == null || target <= 0 ? "—" : `${Math.round((row.actual / target) * 100)}%`;
        return [
          kpi ? `${kpi.ref} ${kpi.name}` : row.kpiId,
          kpi?.baseline ?? "",
          target,
          row.actual ?? "—",
          pct,
          trendLabel(row.id, data.submissions),
          row.narrative || "—",
          <Pill key={row.id} label={statusLabel(row.status)} tone={STATUS_TONE[row.status]} />,
        ];
      })} />
      <DataTable title="Reporting history" headers={["Period", "State", "Due", "Actual"]} rowIds={history.map((row) => row.id)} actions={(rowId) => rowMenu(canEdit, { onView: () => setViewId(data.submissions.find((row) => row.id === rowId)?.commitmentId ?? ""), onUpdate: () => openEdit(data.submissions.find((row) => row.id === rowId)?.commitmentId ?? ""), onDelete: () => setDeleteId(`submission:${rowId}`) })} rows={history.map((row) => [row.period, row.state, row.due, row.actual ?? "—"])} />
    </ModuleFrame>
  );
}

function KpiLibrary({ canEdit }: { canEdit: boolean }) {
  const data = useCommitments();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [ref, setRef] = useState("");
  const [name, setName] = useState("");
  const [tab, setTab] = useState<PartnerGroup>("financial");
  const [themeId, setThemeId] = useState(data.themes.find((row) => row.group === "financial")?.id ?? "");
  const [frequency, setFrequency] = useState<Frequency>("quarterly");
  const [evidence, setEvidence] = useState("");
  const themes = data.themes.filter((row) => row.group === tab);
  const listed = data.kpis.filter((row) => themes.some((theme) => theme.id === row.themeId));
  const viewing = data.kpis.find((row) => row.id === viewId);
  function openNew() {
    setEditingId(null);
    setRef("");
    setName("");
    setThemeId(themes[0]?.id ?? "");
    setFrequency("quarterly");
    setEvidence("");
    setAdding(true);
  }
  function openEdit(id: string) {
    const kpi = data.kpis.find((row) => row.id === id);
    if (!kpi) return;
    setEditingId(id);
    setRef(kpi.ref);
    setName(kpi.name);
    setThemeId(kpi.themeId);
    setFrequency(kpi.frequency);
    setEvidence(kpi.evidenceSource);
    setAdding(true);
  }
  return (
    <ModuleFrame title="KPI library" subtitle="KPI reference, commitment, frequency and evidence source, as written in the YouthFAST list." canEdit={canEdit} addLabel="Add KPI" onAdd={openNew}>
      <FormModal isOpen={adding} onClose={() => setAdding(false)} title={editingId ? "Update KPI" : "Add KPI"} saveLabel={editingId ? "Save changes" : "Save KPI"} saveDisabled={!name.trim() || !ref.trim()} onSave={() => { const current = data.kpis.find((row) => row.id === editingId); const body = { ref: ref.trim(), themeId, name: name.trim(), unit: current?.unit ?? "", direction: current?.direction ?? "increase" as const, frequency, evidenceSource: evidence.trim(), baseline: current?.baseline ?? 0, targets: current?.targets ?? [] }; if (editingId) updateKpi(editingId, body); else addKpi(body); setAdding(false); setName(""); setRef(""); }}>
        <AppTextField name="kpiRef" label="Reference" value={ref} onChange={setRef} />
        <AppSelect name="kpiTheme" label="Commitment" selectedKey={themeId} onSelectionChange={setThemeId} options={themes.map((row) => ({ value: row.id, label: row.name }))} />
        <AppTextField name="kpiName" label="KPI" value={name} onChange={setName} className="w-full sm:col-span-2" />
        <AppSelect name="kpiFrequency" label="Frequency" selectedKey={frequency} onSelectionChange={(value) => setFrequency(value as Frequency)} options={[{ value: "quarterly", label: "Quarterly" }, { value: "semi-annual", label: "Semi-annual" }, { value: "annual", label: "Annual" }]} />
        <AppTextField name="kpiEvidence" label="Evidence required" value={evidence} onChange={setEvidence} className="w-full sm:col-span-2" />
      </FormModal>
      <DetailsModal isOpen={viewing != null} onClose={() => setViewId(null)} title={viewing ? `${viewing.ref} ${viewing.name}` : "KPI"} fields={viewing ? [{ label: "Commitment", value: data.themes.find((theme) => theme.id === viewing.themeId)?.name }, { label: "Frequency", value: viewing.frequency === "semi-annual" ? "Semi-annual" : viewing.frequency === "annual" ? "Annual" : "Quarterly" }, { label: "Evidence required", value: viewing.evidenceSource }] : []} />
      <AppAlertDialog isOpen={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)} title="Delete KPI?" description="This removes the KPI from the library." confirmLabel="Delete" onConfirm={() => { if (deleteId) deleteKpi(deleteId); setDeleteId(null); }} />
      <ContentTab items={[{ id: "financial", label: "Financial institutions" }, { id: "development", label: "Development partners" }]} activeId={tab} onChange={(id) => setTab(id === "development" ? "development" : "financial")} />
      <DataTable title="Library" headers={["Ref", "Commitment", "KPI", "Frequency", "Evidence required"]} rowIds={listed.map((row) => row.id)} actions={(id) => rowMenu(canEdit, { onView: () => setViewId(id), onUpdate: () => openEdit(id), onDelete: () => setDeleteId(id) })} rows={listed.map((row) => [
          row.ref,
          data.themes.find((theme) => theme.id === row.themeId)?.name,
          row.name,
          row.frequency === "semi-annual" ? "Semi-annual" : row.frequency === "annual" ? "Annual" : "Quarterly",
          row.evidenceSource,
        ])} />
    </ModuleFrame>
  );
}

function Reporting({ canEdit }: { canEdit: boolean }) {
  const data = useCommitments();
  const [tab, setTab] = useState("calendar");
  const [entering, setEntering] = useState(false);
  const [reviewing, setReviewing] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [commitmentId, setCommitmentId] = useState(data.commitments[0]?.id ?? "");
  const [period, setPeriod] = useState(REPORTING_PERIODS[0]);
  const [actual, setActual] = useState("");
  const [narrative, setNarrative] = useState("");
  const [evidenceName, setEvidenceName] = useState("");
  const [due, setDue] = useState("");
  const queue = data.submissions.filter((row) => row.state === "submitted" && row.review !== "approved");
  const [submissionId, setSubmissionId] = useState(queue[0]?.id ?? "");
  const [decision, setDecision] = useState("approved");
  const [comment, setComment] = useState("");
  const viewing = data.submissions.find((row) => row.id === viewId);
  const commitmentLabel = (id: string) => {
    const commitment = data.commitments.find((item) => item.id === id);
    const partner = data.partners.find((item) => item.id === commitment?.partnerId);
    const kpi = data.kpis.find((item) => item.id === commitment?.kpiId);
    return `${partner?.name ?? ""} · ${kpi?.ref ?? id}`;
  };
  function line(row: { commitmentId: string; period: string; due: string; state: string; actual: number | null; narrative?: string; review?: string }) {
    const commitment = data.commitments.find((item) => item.id === row.commitmentId);
    const kpi = data.kpis.find((item) => item.id === commitment?.kpiId);
    return [
      data.partners.find((item) => item.id === commitment?.partnerId)?.name,
      kpi?.ref,
      kpi?.frequency,
      row.period,
      row.due,
      row.state,
      row.actual ?? "—",
      row.narrative || commitment?.narrative || "—",
      row.review === "approved" ? "Approved" : row.review === "returned" ? "Returned" : row.state === "submitted" ? "Pending" : "—",
    ];
  }
  function openEdit(id: string) {
    const row = data.submissions.find((item) => item.id === id);
    if (!row) return;
    setEditId(id);
    setCommitmentId(row.commitmentId);
    setPeriod(row.period);
    setActual(row.actual == null ? "" : String(row.actual));
    setNarrative(row.narrative ?? "");
    setDue(row.due);
  }
  const menu = (id: string) => rowMenu(canEdit, { onView: () => setViewId(id), onUpdate: () => openEdit(id), onDelete: () => setDeleteId(id) });
  return (
    <ModuleFrame title="Reporting and review" subtitle="Calendar, KPI data entry, evidence, narrative, and the queue to approve or return." canEdit={canEdit} addLabel="Enter KPI data" onAdd={() => setEntering(true)}>
      <ContentTab items={[{ id: "calendar", label: "Calendar" }, { id: "queue", label: "Review queue" }, { id: "evidence", label: "Evidence" }]} activeId={tab} onChange={setTab} />
      <FormModal isOpen={entering} onClose={() => setEntering(false)} title="Enter KPI data" saveLabel="Submit" saveDisabled={!commitmentId} onSave={() => { recordKpiSubmission({ commitmentId, period, due: due || "2026-10-15", actual: actual ? Number(actual) : null, narrative, evidenceName }); setEntering(false); setActual(""); setNarrative(""); setEvidenceName(""); }}>
        <AppSelect name="entryCommitment" label="Partner and KPI" selectedKey={commitmentId} onSelectionChange={setCommitmentId} options={data.commitments.map((row) => ({ value: row.id, label: commitmentLabel(row.id) }))} className="w-full min-w-0 sm:col-span-2" />
        <AppSelect name="entryPeriod" label="Period" selectedKey={period} onSelectionChange={setPeriod} options={REPORTING_PERIODS.map((row) => ({ value: row, label: row }))} />
        <AppTextField name="entryActual" label="Actual" type="number" value={actual} onChange={setActual} />
        <AppTextarea name="entryNarrative" label="Narrative" value={narrative} onChange={setNarrative} className="w-full sm:col-span-2" />
        <AppTextField name="entryEvidence" label="Evidence file" value={evidenceName} onChange={setEvidenceName} className="w-full sm:col-span-2" />
      </FormModal>
      <FormModal isOpen={editId != null} onClose={() => setEditId(null)} title="Update submission" saveLabel="Save changes" onSave={() => { if (editId) updateSubmission(editId, { period, due, actual: actual ? Number(actual) : null, narrative }); setEditId(null); }}>
        <AppSelect name="editPeriod" label="Period" selectedKey={period} onSelectionChange={setPeriod} options={REPORTING_PERIODS.map((row) => ({ value: row, label: row }))} />
        <AppTextField name="editDue" label="Deadline" type="date" value={due} onChange={setDue} />
        <AppTextField name="editActual" label="Actual" type="number" value={actual} onChange={setActual} />
        <AppTextarea name="editNarrative" label="Narrative" value={narrative} onChange={setNarrative} className="w-full sm:col-span-2" />
      </FormModal>
      <DetailsModal isOpen={viewing != null} onClose={() => setViewId(null)} title="Submission" fields={viewing ? [{ label: "Partner and KPI", value: commitmentLabel(viewing.commitmentId) }, { label: "Period", value: viewing.period }, { label: "Deadline", value: viewing.due }, { label: "State", value: viewing.state }, { label: "Actual", value: viewing.actual ?? "—" }, { label: "Narrative", value: viewing.narrative || "—" }, { label: "Review", value: viewing.review ?? "—" }, { label: "Comment", value: viewing.reviewComment || "—" }] : []} />
      <AppAlertDialog isOpen={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)} title={deleteId?.startsWith("evidence:") ? "Delete evidence?" : "Delete submission?"} description={deleteId?.startsWith("evidence:") ? "The file record is removed. The submission stays." : "The linked evidence is removed with it."} confirmLabel="Delete" onConfirm={() => { if (!deleteId) return; if (deleteId.startsWith("evidence:")) deleteEvidence(deleteId.slice("evidence:".length)); else deleteSubmission(deleteId); setDeleteId(null); }} />
      {tab === "calendar" ? (
        <DataTable title="Reporting calendar" headers={["Partner", "KPI", "Frequency", "Period", "Deadline", "State", "Actual", "Narrative", "Review"]} rowIds={data.submissions.map((row) => row.id)} actions={menu} rows={data.submissions.map(line)} />
      ) : null}
      {tab === "queue" ? (
        <>
          <DataTable title="Review queue" headers={["Partner", "KPI", "Frequency", "Period", "Deadline", "State", "Actual", "Narrative", "Review"]} rowIds={queue.map((row) => row.id)} actions={menu} rows={queue.map(line)} />
          {canEdit ? <Button variant="outline" className="!rounded-3xl" onPress={() => setReviewing(true)}>Approve or return</Button> : null}
          <FormModal isOpen={reviewing} onClose={() => setReviewing(false)} title="Approve or return" saveLabel={decision === "returned" ? "Return" : "Approve"} saveDisabled={!submissionId || (decision === "returned" && !comment.trim())} onSave={() => { reviewSubmission(submissionId, decision === "returned" ? "returned" : "approved", comment); setReviewing(false); setComment(""); }}>
            <AppSelect name="reviewSubmission" label="Submission" selectedKey={submissionId} onSelectionChange={setSubmissionId} options={queue.map((row) => ({ value: row.id, label: `${commitmentLabel(row.commitmentId)} · ${row.period}` }))} className="w-full min-w-0 sm:col-span-2" />
            <AppSelect name="reviewDecision" label="Decision" selectedKey={decision} onSelectionChange={setDecision} options={[{ value: "approved", label: "Approve" }, { value: "returned", label: "Return with a comment" }]} />
            <AppTextarea name="reviewComment" label="Comment" value={comment} onChange={setComment} className="w-full sm:col-span-2" />
          </FormModal>
        </>
      ) : null}
      {tab === "evidence" ? (
        <DataTable title="Evidence" headers={["File", "Source", "Period", "Partner"]} rowIds={data.evidence.map((row) => row.id)} actions={(id) => rowMenu(canEdit, { onView: () => setViewId(data.evidence.find((row) => row.id === id)?.submissionId ?? ""), onUpdate: () => openEdit(data.evidence.find((row) => row.id === id)?.submissionId ?? ""), onDelete: () => setDeleteId(`evidence:${id}`) })} rows={data.evidence.map((row) => {
          const submission = data.submissions.find((item) => item.id === row.submissionId);
          const commitment = data.commitments.find((item) => item.id === submission?.commitmentId);
          return [row.name, row.source, submission?.period ?? "", data.partners.find((item) => item.id === commitment?.partnerId)?.name ?? ""];
        })} />
      ) : null}
    </ModuleFrame>
  );
}
