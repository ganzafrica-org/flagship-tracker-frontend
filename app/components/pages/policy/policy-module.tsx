import { IconAlertTriangle, IconClipboardList, IconLifebuoy, IconScale } from "@tabler/icons-react";
import { useState } from "react";
import { Link } from "react-router";

import AppAlertDialog from "~/components/app-alert-dialog";
import AppSelect from "~/components/app-select";
import AppTextField from "~/components/app-text-field";
import AppTextarea from "~/components/app-textarea";
import { StatCard } from "~/components/stat-card";
import { DataTable, DetailsModal, FormModal, ModuleFrame, Panel, rowMenu } from "~/components/pages/modules/module-ui";
import {
  addPolicy,
  deletePolicy,
  savePolicySupport,
  updatePolicy,
  heatColor,
  heatLabel,
  heatLegend,
  heatName,
  heatText,
  levelHeat,
  READINESS_LEVELS,
  usePolicies,
  type ReadinessLevel,
} from "~/lib/modules/policy-store";

export function PolicyModule({ base, canEdit, section }: { base: string; canEdit: boolean; section: string }) {
  const [head, id] = section.split("/").filter(Boolean);
  if (!head || head === "dashboard") return <Dashboard />;
  if (head === "register" && !id) return <Register base={base} canEdit={canEdit} />;
  if (head === "register" && id) return <Profile base={base} id={id} />;
  return <Dashboard />;
}

function recorded(value: string) {
  return value.trim().length > 0 && value.trim().toLowerCase() !== "none yet";
}

function Dashboard() {
  const data = usePolicies();
  const open = data.policies.filter((row) => recorded(row.bottleneck)).length;
  const proposed = data.policies.filter((row) => recorded(row.reform)).length;
  const supported = new Set(data.support.map((row) => row.policyId)).size;

  return (
    <ModuleFrame title="Policy Implementation Tracker" subtitle="Where each policy stands, from the landscape through implementation, bottlenecks, reforms, and GanzAfrica support.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard color="var(--accent)" icon={<IconScale size={18} />} stat={data.policies.length} label="Policies tracked" />
        <StatCard color="#DC2626" icon={<IconAlertTriangle size={18} />} stat={open} label="Open bottlenecks" />
        <StatCard color="var(--warning)" icon={<IconClipboardList size={18} />} stat={proposed} label="Reforms proposed" />
        <StatCard color="#1F8A4C" icon={<IconLifebuoy size={18} />} stat={supported} label="GanzAfrica-supported policies" />
      </div>
      <Panel title="Implementation heatmap">
        <Heatmap />
      </Panel>
    </ModuleFrame>
  );
}

function Heatmap() {
  const data = usePolicies();
  const summaries = ["strong", "partial", "weak", "no_info"] as const;
  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <div className="grid min-w-[760px] items-center gap-2" style={{ gridTemplateColumns: "minmax(140px, 0.8fr) repeat(5, minmax(110px, 1fr))" }}>
          <span />
          {READINESS_LEVELS.map((level) => (
            <span key={level.id} className="px-1 text-center text-xs text-(--muted)">{level.shortLabel}</span>
          ))}
          {data.policies.map((policy) => (
            <div key={policy.id} className="contents">
              <span className="pr-2 text-sm font-medium">{heatName(policy)}</span>
              {READINESS_LEVELS.map((level) => {
                const summary = levelHeat(policy, level.id);
                return (
                  <span key={level.id} title={policy.levels[level.id]} className="flex h-16 items-center justify-center rounded-xl text-sm font-medium" style={{ background: heatColor(summary), color: heatText(summary) }}>
                    {heatLabel(summary)}
                  </span>
                );
              })}
            </div>
          ))}
        </div>
      </div>
      <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs text-(--muted)">
        {summaries.map((summary) => (
          <span key={summary} className="inline-flex items-center gap-2">
            <span className="size-3 rounded-sm border border-[#E5E7EB]" style={{ background: heatColor(summary) }} />
            {heatLegend(summary)}
          </span>
        ))}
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
  const [context, setContext] = useState("");
  const [levels, setLevels] = useState<Record<ReadinessLevel, string>>({ legal: "", sops: "", capacity: "", finance: "", monitoring: "" });
  const [bottleneck, setBottleneck] = useState("");
  const [reform, setReform] = useState("");
  const [supportText, setSupportText] = useState("");
  const viewing = data.policies.find((row) => row.id === viewId);
  function clearForm() {
    setName("");
    setType("Policy");
    setLead("");
    setPeriod("");
    setStatus("Draft");
    setContext("");
    setLevels({ legal: "", sops: "", capacity: "", finance: "", monitoring: "" });
    setBottleneck("");
    setReform("");
    setSupportText("");
  }
  function openNew() {
    setEditingId(null);
    clearForm();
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
    setContext(policy.context);
    setLevels(policy.levels);
    setBottleneck(policy.bottleneck);
    setReform(policy.reform);
    setSupportText(data.support.find((row) => row.policyId === id)?.what ?? "");
    setAdding(true);
  }
  function savePolicy() {
    const current = data.policies.find((row) => row.id === editingId);
    const body = { name, type, period, leadInstitution: lead, status, flagships: current?.flagships ?? "", commitments: current?.commitments ?? "", context, levels, bottleneck, reform };
    const id = editingId ?? addPolicy(body);
    if (editingId) updatePolicy(editingId, body);
    savePolicySupport(id, supportText);
    setAdding(false);
    clearForm();
  }
  return (
    <ModuleFrame title="Policy register and profile" subtitle="Open a policy for context, readiness, bottlenecks, reforms, GanzAfrica support, and linked flagships and commitments." canEdit={canEdit} addLabel="Add policy" onAdd={openNew}>
      <FormModal wide isOpen={adding} onClose={() => setAdding(false)} title={editingId ? "Update policy" : "Add policy"} saveLabel={editingId ? "Save changes" : "Save policy"} saveDisabled={!name.trim()} onSave={savePolicy}>
        <AppTextField name="policyName" label="Policy / strategy" value={name} onChange={setName} isRequired className="w-full sm:col-span-2" />
        <AppSelect name="policyType" label="Type" selectedKey={type} onSelectionChange={setType} options={["Policy", "Strategy", "Guideline", "Framework", "Programme"].map((value) => ({ value, label: value }))} />
        <AppTextField name="policyLead" label="Led by" value={lead} onChange={setLead} />
        <AppTextField name="policyPeriod" label="Period" value={period} onChange={setPeriod} />
        <AppTextarea name="policyContext" label="Policy landscape" value={context} onChange={setContext} className="w-full sm:col-span-2" />
        {READINESS_LEVELS.map((level) => (
          <AppTextarea key={level.id} name={level.id} label={level.label} value={levels[level.id]} onChange={(value) => setLevels((current) => ({ ...current, [level.id]: value }))} className="w-full sm:col-span-2" />
        ))}
        <AppTextarea name="policyBottleneck" label="Observed bottlenecks" value={bottleneck} onChange={setBottleneck} className="w-full sm:col-span-2" />
        <AppTextarea name="policyReform" label="Reforms or engagement points" value={reform} onChange={setReform} className="w-full sm:col-span-2" />
        <AppTextarea name="policySupport" label="Strategic implementation support" value={supportText} onChange={setSupportText} className="w-full sm:col-span-2" />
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
  const tabs = [
    { id: "context", label: "Context" },
    { id: "readiness", label: "Implementation levels" },
    { id: "bottlenecks", label: "Bottlenecks" },
    { id: "reforms", label: "Reforms" },
    { id: "support", label: "GanzAfrica support" },
  ];
  const support = data.support.filter((row) => row.policyId === id);
  return (
    <ModuleFrame title={policy.name} subtitle={[policy.type, policy.leadInstitution].filter(Boolean).join(" · ")}>
      <Link to={`${base}/register`} viewTransition className="text-sm font-medium text-(--accent)">Back to register</Link>
      <div className="flex flex-wrap gap-2">
        {tabs.map((item) => (
          <button key={item.id} type="button" className={`rounded-full px-3 py-1 text-sm ${tab === item.id ? "bg-(--accent) text-(--accent-foreground)" : "bg-(--surface) text-(--foreground)"}`} onClick={() => setTab(item.id)}>{item.label}</button>
        ))}
      </div>
      {tab === "context" ? <Panel title="Policy landscape"><p className="text-sm leading-relaxed">{policy.context || "No landscape recorded."}</p></Panel> : null}
      {tab === "readiness" ? (
        <div className="space-y-3">
          {READINESS_LEVELS.map((level) => (
            <Panel key={level.id} title={level.label}><p className="text-sm leading-relaxed">{policy.levels[level.id]}</p></Panel>
          ))}
        </div>
      ) : null}
      {tab === "bottlenecks" ? <Panel title="Observed bottlenecks"><p className="text-sm leading-relaxed">{policy.bottleneck || "None yet"}</p></Panel> : null}
      {tab === "reforms" ? <Panel title="Reforms or engagement points"><p className="text-sm leading-relaxed">{policy.reform || "None yet"}</p></Panel> : null}
      {tab === "support" ? <Panel title="Strategic implementation support"><p className="text-sm leading-relaxed">{support.map((row) => row.what).join(" ") || "None recorded."}</p></Panel> : null}
    </ModuleFrame>
  );
}
