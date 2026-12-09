import { Button, Card, Chip, Pagination, SearchField, Table } from "@heroui/react";
import { IconCash, IconChevronDown, IconChevronsLeft, IconChevronsRight, IconPackage, IconPercentage } from "@tabler/icons-react";
import { useMemo, useState, type CSSProperties } from "react";
import { Link } from "react-router";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import ActionDropdown from "~/components/action-dropdown";
import AppAlertDialog from "~/components/app-alert-dialog";
import AppModal from "~/components/app-modal";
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
  type Kpi,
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

function bankTag(institution: string) {
  const tags: Record<string, string> = {
    "Access to Finance Rwanda (through partner banks and MFIs)": "AFR",
    "BRD, SACCOs, MFIs": "BRD, SACCOs, MFIs",
    "Urwego Finance, AMIR MFIs": "Urwego, AMIR",
    "Bank of Kigali (BK), Equity Bank, I&M Bank": "BK, Equity, I&M",
    BRD: "BRD",
    "Equity Bank, I&M Bank, BPR Bank": "Equity, I&M, BPR",
    "Bank of Kigali (BK)": "BK",
  };
  return tags[institution] ?? institution;
}

function RateTooltip({ active, payload }: { active?: boolean; payload?: { payload: { label: string; banks: string; value: number } }[] }) {
  if (!active || !payload?.length) return null;
  const row = payload[0].payload;
  return (
    <div className="rounded-lg border border-(--separator) bg-white px-3 py-2 text-xs shadow-sm">
      <p className="font-medium text-(--foreground)">{row.label}</p>
      <p className="mt-1 text-(--muted)">{row.banks}</p>
      <p className="mt-1 text-(--foreground)">{row.value}%</p>
    </div>
  );
}

function frequencyText(row: { frequency: Frequency; frequencyLabel: string }) {
  if (row.frequencyLabel) return row.frequencyLabel;
  if (row.frequency === "semi-annual") return "Semi-annual";
  if (row.frequency === "annual") return "Annual";
  return "Quarterly";
}

function Dashboard() {
  const data = useCommitments();
  const portfolio = data.kpis.find((row) => row.id === "f11");
  const products = data.kpis.find((row) => row.id === "f12");
  const interest = data.kpis.find((row) => row.id === "f21");
  const portfolioBars = (portfolio?.lines ?? [])
    .filter((row) => row.disaggregate !== "Banks Total" && row.disaggregate !== "Portofolio Total")
    .map((row) => ({ name: row.disaggregate, value: Number(row.actual) }));
  const rateBars = (interest?.lines ?? [])
    .filter((row) => row.disaggregate !== "Average interest rate")
    .map((row) => {
      const bank = bankTag(row.disaggregate);
      return { label: bank ? `${row.unit} (${bank})` : row.unit, banks: row.disaggregate, value: Number(row.actual.replace("%", "")) };
    });

  return (
    <ModuleFrame title="Dashboard" subtitle="FY 2026 actuals reported for the financial-institution commitments.">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard color="var(--warning)" iconBackground="var(--warning-icon-bg)" icon={<IconCash size={18} />} stat={portfolio?.lines.find((row) => row.disaggregate === "Portofolio Total")?.actual ?? "—"} unit="Rwf billion" label="Loans committed" />
        <StatCard color="var(--forest)" iconBackground="var(--forest-icon-bg)" icon={<IconPackage size={18} />} stat={products?.actual || "—"} label="Total products" />
        <StatCard color="var(--accent)" iconBackground="var(--accent-icon-bg)" icon={<IconPercentage size={18} />} stat={interest?.actual || "—"} label="Average interest rate" />
      </div>
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <Card.Header>
            <Card.Title>Loans by institution</Card.Title>
            <p className="text-sm text-(--muted)">Rwf billion, FY 2026</p>
          </Card.Header>
          <Card.Content className="p-4 pt-0">
            <ResponsiveContainer width="100%" height={280} minWidth={0}>
              <BarChart data={portfolioBars} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={130} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(value) => `${Number(value ?? 0)} Rwf billion`} />
                <Bar dataKey="value" name="Portfolio" fill="var(--accent)" maxBarSize={18} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card.Content>
        </Card>
        <Card>
          <Card.Header>
            <Card.Title>Interest rate by facility</Card.Title>
            <p className="text-sm text-(--muted)">Annual rate, FY 2026</p>
          </Card.Header>
          <Card.Content className="p-4 pt-0">
            <ResponsiveContainer width="100%" height={320} minWidth={0}>
              <BarChart data={rateBars} layout="vertical" margin={{ top: 8, right: 16, left: 8, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--separator)" horizontal={false} />
                <XAxis type="number" unit="%" tick={{ fontSize: 11 }} domain={[0, 14]} />
                <YAxis type="category" dataKey="label" width={230} tick={{ fontSize: 11 }} />
                <Tooltip content={<RateTooltip />} />
                <Bar dataKey="value" name="Interest rate" fill="var(--warning)" maxBarSize={18} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card.Content>
        </Card>
      </div>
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
      <FormModal isOpen={adding} onClose={() => setAdding(false)} title={editingId ? "Update partner" : "Add partner"} saveLabel={editingId ? "Save changes" : "Save partner"} saveDisabled={!name.trim()} onSave={() => { const current = data.partners.find((row) => row.id === editingId); const body = { name: name.trim(), group, focalPerson: current?.focalPerson ?? "", email: current?.email ?? "", mou: current?.mou ?? "", onboarded: current?.onboarded ?? false, committedRwf: current?.committedRwf ?? 0, disbursedRwf: current?.disbursedRwf ?? 0, loansCommitted: current?.loansCommitted ?? "" }; if (editingId) updatePartner(editingId, body); else addPartner(body); setAdding(false); setName(""); }}>
        <AppTextField name="partnerName" label="Partner name" value={name} onChange={setName} isRequired className="w-full sm:col-span-2" />
      </FormModal>
      <DetailsModal isOpen={viewing != null} onClose={() => setViewId(null)} title={viewing?.name ?? "Partner"} fields={viewing ? [{ label: "Group", value: groupLabel(viewing.group) }, ...(viewing.loansCommitted ? [{ label: "Loans committed", value: `${viewing.loansCommitted} Rwf billion` }] : [])] : []} />
      <AppAlertDialog isOpen={deleting != null} onOpenChange={(open) => !open && setDeleteId(null)} title="Delete partner?" description={deleting ? `Delete ${deleting.name}?` : ""} confirmLabel="Delete" onConfirm={() => { if (deleteId) deletePartner(deleteId); setDeleteId(null); }} />
      <ContentTab items={[{ id: "financial", label: "Financial institutions" }, { id: "development", label: "Development partners" }]} activeId={tab} onChange={(id) => setTab(id === "development" ? "development" : "financial")} />
      <DataTable title={tab === "financial" ? "Financial institutions" : "Development partners"} headers={tab === "financial" ? ["Partner", "Loans committed (Rwf billion)"] : ["Partner"]} rowIds={listed.map((row) => row.id)} actions={(id) => rowMenu(canEdit, { onView: () => setViewId(id), onUpdate: () => openEdit(id), onDelete: () => setDeleteId(id) })} rows={listed.map((row) => tab === "financial" ? [row.name, row.loansCommitted || "—"] : [row.name])} />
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

function searchText(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "target" in value) {
    const target = (value as { target?: { value?: unknown } }).target;
    if (typeof target?.value === "string") return target.value;
  }
  return "";
}

function FinancialKpiTable({
  kpis,
  themes,
  canEdit,
  onView,
  onUpdate,
  onDelete,
}: {
  kpis: Kpi[];
  themes: { id: string; name: string }[];
  canEdit: boolean;
  onView: (id: string) => void;
  onUpdate: (id: string) => void;
  onDelete: (id: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [openTheme, setOpenTheme] = useState<string | null>(kpis[0]?.themeId ?? null);
  const pageSize = 10;
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return kpis;
    return kpis.filter((row) => {
      const theme = themes.find((item) => item.id === row.themeId)?.name ?? "";
      const lines = row.lines.map((line) => `${line.disaggregate} ${line.unit} ${line.actual} ${line.note}`).join(" ");
      return `${row.ref} ${row.name} ${theme} ${row.unit} ${row.actual} ${row.note} ${row.evidenceSource} ${lines}`.toLowerCase().includes(term);
    });
  }, [kpis, search, themes]);
  const groups = useMemo(() => {
    const ids: string[] = [];
    for (const row of filtered) {
      if (!ids.includes(row.themeId)) ids.push(row.themeId);
    }
    return ids.map((id) => ({
      id,
      name: themes.find((item) => item.id === id)?.name ?? "",
      code: filtered.find((row) => row.themeId === id)?.ref.split(".")[0] ?? "",
      kpis: filtered.filter((row) => row.themeId === id),
    }));
  }, [filtered, themes]);
  const openRows = openTheme ? filtered.filter((row) => row.themeId === openTheme) : [];
  const pageCount = Math.max(1, Math.ceil(openRows.length / pageSize) || 1);
  const current = Math.min(page, pageCount);
  const start = (current - 1) * pageSize;
  const visible = openRows.slice(start, start + pageSize);
  function toggleTheme(id: string) {
    setOpenTheme((currentId) => (currentId === id ? null : id));
    setPage(1);
  }
  const menu = (id: string) => rowMenu(canEdit, { onView: () => onView(id), onUpdate: () => onUpdate(id), onDelete: () => onDelete(id) });

  return (
    <Card className="p-4">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-(--foreground)">Library</h2>
        <SearchField
          aria-label="Search"
          className="w-full max-w-xs"
          value={search}
          onChange={(value) => {
            setSearch(searchText(value));
            setPage(1);
          }}
        >
          <SearchField.Group className="rounded-full border border-default-300" style={{ "--field-background": "var(--default)" } as CSSProperties}>
            <SearchField.SearchIcon />
            <SearchField.Input placeholder="Search" className="py-2 text-sm outline-none" />
            <SearchField.ClearButton onPress={() => { setSearch(""); setPage(1); }} />
          </SearchField.Group>
        </SearchField>
      </div>
      <Table>
        <Table.ScrollContainer>
          <Table.Content aria-label="KPI library" className="min-w-[1180px]">
            <Table.Header>
              {["Ref", "KPIs", "Unit", "FY 2026 Actual", "Evidence / Data Source", "Frequency", "Notes", "Action"].map((label) => (
                <Table.Column key={label} isRowHeader={label === "KPIs"} style={label === "FY 2026 Actual" ? { minWidth: 160 } : undefined}>
                  <span className={`text-sm font-semibold text-black ${label === "FY 2026 Actual" || label === "Unit" ? "whitespace-nowrap" : ""}`}>{label}</span>
                </Table.Column>
              ))}
            </Table.Header>
            <Table.Body>
              {groups.length === 0 ? (
                <Table.Row>
                  <Table.Cell colSpan={8}>
                    <p className="py-8 text-center text-sm text-(--muted)">Nothing matches these filters.</p>
                  </Table.Cell>
                </Table.Row>
              ) : groups.flatMap((group) => {
                const open = group.id === openTheme;
                const rows = open ? visible.filter((row) => row.themeId === group.id) : [];
                const nodes = [
                  <Table.Row key={`${group.id}-heading`} className="bg-[#F3F4F6]">
                    <Table.Cell colSpan={8} className="bg-[#F3F4F6]">
                      <button type="button" className="flex w-full items-center gap-2 text-left" onClick={() => toggleTheme(group.id)}>
                        <IconChevronDown size={16} className={`shrink-0 text-(--accent) transition-transform ${open ? "" : "-rotate-90"}`} />
                        <span className="text-sm font-semibold text-(--accent)">{group.code}</span>
                        <span className="text-sm font-semibold text-(--foreground)">{group.name}</span>
                      </button>
                    </Table.Cell>
                  </Table.Row>,
                ];
                rows.forEach((row) => {
                const lines = row.lines;
                const parentActual = lines.length > 0 ? "" : row.actual;
                const parentUnit = lines.length > 0 ? "" : row.unit;
                const parentNote = lines.length > 0 ? "" : row.note;
                nodes.push(
                  <Table.Row key={row.id}>
                    <Table.Cell className="py-3 align-top">
                      <Chip size="sm" variant="soft" color="accent"><Chip.Label>{row.ref}</Chip.Label></Chip>
                    </Table.Cell>
                    <Table.Cell className="min-w-[280px] py-3 align-top"><span className="text-sm leading-relaxed text-(--foreground)">{row.name}</span></Table.Cell>
                    <Table.Cell className="min-w-[140px] whitespace-nowrap py-3 align-top">{parentUnit}</Table.Cell>
                    <Table.Cell className="min-w-[160px] whitespace-nowrap px-4 py-3 align-top">{parentActual}</Table.Cell>
                    <Table.Cell className="min-w-[180px] py-3 align-top"><span className="text-sm leading-relaxed text-(--muted)">{row.evidenceSource}</span></Table.Cell>
                    <Table.Cell className="whitespace-nowrap py-3 align-top">
                      <Chip size="sm" variant="soft" color="accent"><Chip.Label>{frequencyText(row)}</Chip.Label></Chip>
                    </Table.Cell>
                    <Table.Cell className="min-w-[220px] py-3 align-top"><span className="text-sm leading-relaxed text-(--muted)">{parentNote}</span></Table.Cell>
                    <Table.Cell><ActionDropdown actions={menu(row.id)} /></Table.Cell>
                  </Table.Row>,
                );
                lines.forEach((line, lineIndex) => {
                  nodes.push(
                    <Table.Row key={`${row.id}-${lineIndex}`}>
                      <Table.Cell className="py-3" />
                      <Table.Cell className="min-w-[280px] py-3"><span className="block pl-6 text-sm leading-relaxed text-(--foreground)">{line.disaggregate || "—"}</span></Table.Cell>
                      <Table.Cell className="min-w-[140px] whitespace-nowrap py-3">{line.unit}</Table.Cell>
                      <Table.Cell className="min-w-[160px] whitespace-nowrap px-4 py-3">{line.actual}</Table.Cell>
                      <Table.Cell className="py-3" />
                      <Table.Cell className="py-3" />
                      <Table.Cell className="min-w-[220px] py-3"><span className="text-sm leading-relaxed text-(--muted)">{line.note}</span></Table.Cell>
                      <Table.Cell className="py-3" />
                    </Table.Row>,
                  );
                });
                });
                return nodes;
              })}
            </Table.Body>
          </Table.Content>
        </Table.ScrollContainer>
      </Table>
      <div className="mt-4 flex items-center justify-between border-t border-default-200 pt-4 text-sm">
        <p className="text-default-500">Showing {visible.length} out of {openRows.length} KPIs</p>
        <Pagination>
          <Pagination.Content>
            <Pagination.Item>
              <Pagination.Previous isDisabled={current === 1} onPress={() => setPage(current - 1)}>
                <IconChevronsLeft stroke={2} onClick={() => setPage(1)} />
                <Pagination.PreviousIcon />
              </Pagination.Previous>
            </Pagination.Item>
            {Array.from({ length: pageCount }, (_, index) => index + 1).map((item) => (
              <Pagination.Item key={item}>
                <Pagination.Link isActive={current === item} onPress={() => setPage(item)} className={current === item ? "text-white" : "text-default-500"} style={current === item ? { backgroundColor: "var(--accent)" } : undefined}>
                  {item}
                </Pagination.Link>
              </Pagination.Item>
            ))}
            <Pagination.Item>
              <Pagination.Next isDisabled={current === pageCount} onPress={() => setPage(current + 1)}>
                <Pagination.NextIcon />
                <IconChevronsRight stroke={2} onClick={() => setPage(pageCount)} />
              </Pagination.Next>
            </Pagination.Item>
          </Pagination.Content>
        </Pagination>
      </div>
    </Card>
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
      <FormModal isOpen={adding} onClose={() => setAdding(false)} title={editingId ? "Update KPI" : "Add KPI"} saveLabel={editingId ? "Save changes" : "Save KPI"} saveDisabled={!name.trim() || !ref.trim()} onSave={() => { const current = data.kpis.find((row) => row.id === editingId); const body = { ref: ref.trim(), themeId, name: name.trim(), unit: current?.unit ?? "", actual: current?.actual ?? "", note: current?.note ?? "", lines: current?.lines ?? [], frequencyLabel: current?.frequencyLabel ?? "", direction: current?.direction ?? "increase" as const, frequency, evidenceSource: evidence.trim(), baseline: current?.baseline ?? 0, targets: current?.targets ?? [] }; if (editingId) updateKpi(editingId, body); else addKpi(body); setAdding(false); setName(""); setRef(""); }}>
        <AppTextField name="kpiRef" label="Reference" value={ref} onChange={setRef} />
        <AppSelect name="kpiTheme" label="Commitment" selectedKey={themeId} onSelectionChange={setThemeId} options={themes.map((row) => ({ value: row.id, label: row.name }))} />
        <AppTextField name="kpiName" label="KPI" value={name} onChange={setName} className="w-full sm:col-span-2" />
        <AppSelect name="kpiFrequency" label="Frequency" selectedKey={frequency} onSelectionChange={(value) => setFrequency(value as Frequency)} options={[{ value: "quarterly", label: "Quarterly" }, { value: "semi-annual", label: "Semi-annual" }, { value: "annual", label: "Annual" }]} />
        <AppTextField name="kpiEvidence" label="Evidence required" value={evidence} onChange={setEvidence} className="w-full sm:col-span-2" />
      </FormModal>
      <AppModal isOpen={viewing != null} onOpenChange={(open) => !open && setViewId(null)} title={viewing ? `${viewing.ref} ${viewing.name}` : "KPI"} dialogClassName="w-full sm:max-w-5xl" footer={<Button variant="primary" className="!rounded-3xl" onPress={() => setViewId(null)}>Close</Button>}>
        {viewing ? (
          <div className="space-y-6">
            <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <div>
                <p className="text-xs text-(--muted)">Commitment</p>
                <p className="mt-1 text-sm leading-relaxed text-(--foreground)">{data.themes.find((theme) => theme.id === viewing.themeId)?.name}</p>
              </div>
              <div>
                <p className="text-xs text-(--muted)">Frequency</p>
                <p className="mt-1 text-sm text-(--foreground)">{frequencyText(viewing)}</p>
              </div>
              <div>
                <p className="text-xs text-(--muted)">Evidence / Data Source</p>
                <p className="mt-1 text-sm leading-relaxed text-(--foreground)">{viewing.evidenceSource || "—"}</p>
              </div>
              {viewing.lines.length === 0 ? (
                <>
                  <div>
                    <p className="text-xs text-(--muted)">Unit</p>
                    <p className="mt-1 text-sm text-(--foreground)">{viewing.unit || "—"}</p>
                  </div>
                  <div>
                    <p className="text-xs text-(--muted)">FY 2026 actual</p>
                    <p className="mt-1 text-sm text-(--foreground)">{viewing.actual || "—"}</p>
                  </div>
                </>
              ) : null}
              <div className="sm:col-span-2">
                <p className="text-xs text-(--muted)">Notes</p>
                <p className="mt-1 text-sm leading-relaxed text-(--foreground)">{viewing.note || "—"}</p>
              </div>
            </div>
            {viewing.lines.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-(--separator) text-xs text-(--muted)">
                      <th className="px-3 py-2 font-semibold">Disaggregate</th>
                      <th className="px-3 py-2 font-semibold">Unit</th>
                      <th className="min-w-[160px] whitespace-nowrap px-4 py-2 font-semibold">FY 2026 actual</th>
                      <th className="px-3 py-2 font-semibold">Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {viewing.lines.map((line, index) => (
                      <tr key={`${viewing.id}-${index}`} className="border-b border-(--separator)">
                        <td className="px-3 py-3 align-top">{line.disaggregate || "—"}</td>
                        <td className="whitespace-nowrap px-3 py-3 align-top">{line.unit || "—"}</td>
                        <td className="min-w-[160px] whitespace-nowrap px-4 py-3 align-top">{line.actual || "—"}</td>
                        <td className="px-3 py-3 align-top leading-relaxed">{line.note || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : null}
          </div>
        ) : null}
      </AppModal>
      <ContentTab items={[{ id: "financial", label: "Financial institutions" }, { id: "development", label: "Development partners" }]} activeId={tab} onChange={(id) => { const next = id === "development" ? "development" : "financial"; setTab(next); setThemeId(data.themes.find((row) => row.group === next)?.id ?? ""); }} />
      {tab === "financial" ? (
        <FinancialKpiTable kpis={listed} themes={themes} canEdit={canEdit} onView={setViewId} onUpdate={openEdit} onDelete={setDeleteId} />
      ) : (
        <DataTable title="Library" headers={["Ref", "Commitment", "KPI", "Frequency", "Evidence required"]} rowIds={listed.map((row) => row.id)} actions={(id) => rowMenu(canEdit, { onView: () => setViewId(id), onUpdate: () => openEdit(id), onDelete: () => setDeleteId(id) })} rows={listed.map((row) => [
          row.ref,
          data.themes.find((theme) => theme.id === row.themeId)?.name,
          row.name,
          frequencyText(row),
          row.evidenceSource,
        ])} />
      )}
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
