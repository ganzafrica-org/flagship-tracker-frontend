import { IconAlertTriangle, IconClipboardList, IconLifebuoy, IconScale } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";

import AppAlertDialog from "~/components/app-alert-dialog";
import AppSelect from "~/components/app-select";
import AppTextField from "~/components/app-text-field";
import { StatCard } from "~/components/stat-card";
import { DataTable, DetailsModal, FormModal, ModuleFrame, Panel, rowMenu } from "~/components/pages/modules/module-ui";
import {
  addPolicy,
  deletePolicy,
  updatePolicy,
  latestAssessment,
  ratingColor,
  ratingLabel,
  READINESS_LEVELS,
  usePolicies,
  type ReadinessRating,
} from "~/lib/modules/policy-store";

const RATINGS: ReadinessRating[] = ["not_assessed", "not_started", "in_progress", "established", "in_place"];

export function PolicyModule({ base, canEdit, section }: { base: string; canEdit: boolean; section: string }) {
  const [head, id] = section.split("/").filter(Boolean);
  if (!head || head === "dashboard") return <Dashboard />;
  if (head === "register" && !id) return <Register base={base} canEdit={canEdit} />;
  if (head === "register" && id) return <Profile base={base} id={id} />;
  return <Dashboard />;
}

function Dashboard() {
  const data = usePolicies();
  const open = data.bottlenecks.filter((row) => row.status !== "adopted");
  const proposed = data.bottlenecks.filter((row) => row.status === "proposed").length;
  const supported = new Set(data.support.map((row) => row.policyId)).size;

  return (
    <ModuleFrame title="Policy Implementation Tracker" subtitle="Readiness is shown separately from missing information. Not assessed is not the same as Not started.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard compact color="var(--accent)" icon={<IconScale size={20} />} stat={data.policies.length} label="Policies tracked" />
        <StatCard compact color="#DC2626" icon={<IconAlertTriangle size={20} />} stat={open.length} label="Open bottlenecks" />
        <StatCard compact color="var(--warning)" icon={<IconClipboardList size={20} />} stat={proposed} label="Reforms proposed" />
        <StatCard compact color="#1F8A4C" icon={<IconLifebuoy size={20} />} stat={supported} label="GanzAfrica-supported policies" />
      </div>
      <Panel title="Readiness heatmap">
        <Heatmap />
        <div className="mt-3 flex flex-wrap gap-2 text-xs">
          {RATINGS.map((rating) => (
            <span key={rating} className="inline-flex items-center gap-1">
              <span className="h-3 w-3 rounded" style={{ background: ratingColor(rating) }} />
              {ratingLabel(rating)}
            </span>
          ))}
        </div>
      </Panel>
    </ModuleFrame>
  );
}

function Heatmap() {
  const data = usePolicies();
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[760px] gap-1 text-xs" style={{ gridTemplateColumns: "minmax(180px, 1.4fr) repeat(5, 1fr)" }}>
        <span />
        {READINESS_LEVELS.map((level) => <span key={level.id} className="text-center text-(--muted)">{level.label}</span>)}
        {data.policies.map((policy) => {
          const assessment = latestAssessment(policy.id, data.assessments);
          return (
            <div key={policy.id} className="contents">
              <span className="truncate pr-2" title={policy.name}>{policy.name}</span>
              {READINESS_LEVELS.map((level) => {
                const rating = assessment?.ratings[level.id] ?? "not_assessed";
                return <span key={level.id} className="grid h-8 place-items-center rounded text-[10px]" style={{ background: ratingColor(rating), color: rating === "in_place" ? "#fff" : "#111827" }}>{ratingLabel(rating)}</span>;
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Register({ base, canEdit }: { base: string; canEdit: boolean }) {
  const data = usePolicies();
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewId, setViewId] = useState<string | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [type, setType] = useState("Policy");
  const [lead, setLead] = useState("");
  const [period, setPeriod] = useState("");
  const [status, setStatus] = useState("Draft");
  const viewing = data.policies.find((row) => row.id === viewId);
  function openNew() {
    setEditingId(null);
    setName("");
    setType("Policy");
    setLead("");
    setPeriod("");
    setStatus("Draft");
    setAdding(true);
  }
  function openEdit(id: string) {
    const policy = data.policies.find((row) => row.id === id);
    if (!policy) return;
    setEditingId(id);
    setName(policy.name);
    setType(policy.type);
    setLead(policy.leadInstitution);
    setPeriod(policy.period);
    setStatus(policy.status);
    setAdding(true);
  }
  return (
    <ModuleFrame title="Policy register and profile" subtitle="Open a policy for context, readiness, bottlenecks, reforms, GanzAfrica support, and linked flagships and commitments." canEdit={canEdit} addLabel="Add policy" onAdd={openNew}>
      <FormModal isOpen={adding} onClose={() => setAdding(false)} title={editingId ? "Update policy" : "Add policy"} saveLabel={editingId ? "Save changes" : "Save policy"} saveDisabled={!name.trim()} onSave={() => { const current = data.policies.find((row) => row.id === editingId); const body = { name, type, period, leadInstitution: lead, status, flagships: current?.flagships ?? "", commitments: current?.commitments ?? "", context: current?.context ?? "" }; if (editingId) updatePolicy(editingId, body); else addPolicy(body); setAdding(false); setName(""); }}>
        <AppTextField name="policyName" label="Policy name" value={name} onChange={setName} isRequired />
        <AppSelect name="policyType" label="Type" selectedKey={type} onSelectionChange={setType} options={["Policy", "Strategy", "Guideline", "Framework"].map((value) => ({ value, label: value }))} />
        <AppTextField name="policyLead" label="Lead institution" value={lead} onChange={setLead} />
        <AppTextField name="policyPeriod" label="Period" value={period} onChange={setPeriod} />
        <AppTextField name="policyStatus" label="Status" value={status} onChange={setStatus} />
      </FormModal>
      <DetailsModal isOpen={viewing != null} onClose={() => setViewId(null)} title={viewing?.name ?? "Policy"} fields={viewing ? [{ label: "Led by", value: viewing.leadInstitution }] : []} />
      <AppAlertDialog isOpen={deleteId != null} onOpenChange={(open) => !open && setDeleteId(null)} title="Delete policy?" description="Assessments and bottlenecks for this policy are removed too." confirmLabel="Delete" onConfirm={() => { if (deleteId) deletePolicy(deleteId); setDeleteId(null); }} />
      <DataTable title="Register" headers={["Policy", "Led by"]} rowIds={data.policies.map((row) => row.id)} actions={(id) => rowMenu(canEdit, { onView: () => setViewId(id), onUpdate: () => openEdit(id), onDelete: () => setDeleteId(id) })} rows={data.policies.map((row) => [
        <Link key={row.id} to={`${base}/register/${row.id}`} viewTransition className="font-medium text-(--accent)">{row.name}</Link>,
        row.leadInstitution,
      ])} />
    </ModuleFrame>
  );
}

function Profile({ base, id }: { base: string; id: string }) {
  const data = usePolicies();
  const policy = data.policies.find((row) => row.id === id);
  const [tab, setTab] = useState("context");
  if (!policy) return <ModuleFrame title="Policy"><p>This policy is not in the register.</p></ModuleFrame>;
  const assessments = data.assessments.filter((row) => row.policyId === id);
  const tabs = [
    { id: "context", label: "Context" },
    { id: "readiness", label: "Readiness" },
    { id: "bottlenecks", label: "Bottlenecks" },
    { id: "reforms", label: "Reforms" },
    { id: "support", label: "GanzAfrica support" },
    { id: "links", label: "Linked flagships and commitments" },
  ];
  const policyBottlenecks = data.bottlenecks.filter((row) => row.policyId === id);
  return (
    <ModuleFrame title={policy.name} subtitle={`${policy.type} · ${policy.leadInstitution} · ${policy.status}`}>
      <Link to={`${base}/register`} viewTransition className="text-sm font-medium text-(--accent)">Back to register</Link>
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button key={item.id} type="button" className={`rounded-full px-3 py-1 text-sm ${tab === item.id ? "bg-(--accent) text-(--accent-foreground)" : "bg-(--surface) text-(--foreground)"}`} onClick={() => setTab(item.id)}>{item.label}</button>
        ))}
      </div>
      {tab === "context" ? <Panel title="Where it stands"><p className="text-sm">{policy.context || "No status recorded."}</p></Panel> : null}
      {tab === "readiness" ? (
        <DataTable title="Latest readiness" headers={["Date", ...READINESS_LEVELS.map((level) => level.label), "Narrative", "Evidence"]} rows={assessments.slice(0, 1).map((row) => [row.date, ...READINESS_LEVELS.map((level) => ratingLabel(row.ratings[level.id])), row.narrative, row.evidence])} />
      ) : null}
      {tab === "bottlenecks" ? (
        <DataTable title="Bottlenecks" headers={["Issue", "Level", "Severity", "Owner", "Status"]} rows={policyBottlenecks.map((row) => [row.issue, row.level, row.severity, row.owner, row.status])} />
      ) : null}
      {tab === "reforms" ? (
        <DataTable title="Reforms" headers={["Proposed reform", "Engagement point", "Status", "Target date"]} rows={policyBottlenecks.map((row) => [row.reform, row.engagementPoint, row.status, row.targetDate])} />
      ) : null}
      {tab === "support" ? <DataTable title="GanzAfrica support" headers={["When", "What", "By"]} rows={data.support.filter((row) => row.policyId === id).map((row) => [row.when, row.what, row.by])} /> : null}
      {tab === "links" ? <Panel title="Linked flagships and commitments"><p className="text-sm">Flagships: {policy.flagships || "—"}</p><p className="mt-2 text-sm">Commitments: {policy.commitments || "—"}</p></Panel> : null}
    </ModuleFrame>
  );
}
