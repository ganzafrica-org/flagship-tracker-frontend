import { Button, Card } from "@heroui/react";
import { isValidElement, type ReactNode } from "react";

import AppModal from "~/components/app-modal";
import { PageTitleCard } from "~/components/page-title-card";
import TableComponent from "~/components/table-component";

export function ModuleFrame({
  title,
  subtitle,
  canEdit,
  addLabel,
  onAdd,
  children,
}: {
  title: string;
  subtitle?: string;
  canEdit?: boolean;
  addLabel?: string;
  adding?: boolean;
  onAdd?: () => void;
  children: ReactNode;
}) {
  return (
    <div className="space-y-5">
      <PageTitleCard
        title={title}
        subtitle={subtitle}
        actionSlot={
          canEdit && addLabel && onAdd ? (
            <Button variant="primary" className="!rounded-3xl font-medium" onPress={onAdd}>
              {addLabel}
            </Button>
          ) : undefined
        }
      />
      {children}
    </div>
  );
}

export function FormModal({
  isOpen,
  onClose,
  title,
  saveLabel,
  onSave,
  saveDisabled,
  wide,
  children,
}: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  saveLabel: string;
  onSave: () => void;
  saveDisabled?: boolean;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <AppModal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      dialogClassName={wide ? "sm:max-w-3xl w-full" : "sm:max-w-xl w-full"}
      footer={
        <>
          <Button variant="outline" className="!rounded-3xl" onPress={onClose}>Cancel</Button>
          <Button variant="primary" className="!rounded-3xl" isDisabled={saveDisabled} onPress={onSave}>{saveLabel}</Button>
        </>
      }
    >
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </AppModal>
  );
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 text-base font-semibold text-(--foreground)">{title}</h2>
      {children}
    </Card>
  );
}

function cellText(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(cellText).join(" ");
  if (isValidElement(node)) {
    const props = node.props as { children?: ReactNode; label?: string };
    if (typeof props.label === "string") return props.label;
    return cellText(props.children);
  }
  return "";
}

export type RowAction = { label: string; onClick: () => void; color?: "default" | "danger" };

export function rowMenu(canEdit: boolean, handlers: { onView: () => void; onUpdate: () => void; onDelete: () => void }): RowAction[] {
  const view = { label: "View details", onClick: handlers.onView };
  if (!canEdit) return [view];
  return [view, { label: "Update", onClick: handlers.onUpdate }, { label: "Delete", onClick: handlers.onDelete, color: "danger" }];
}

export function DataTable({
  title,
  headers,
  rows,
  rowIds,
  actions,
  searchPlaceholder,
}: {
  title: string;
  headers: string[];
  rows: ReactNode[][];
  rowIds?: string[];
  actions?: (rowId: string) => RowAction[];
  searchPlaceholder?: string;
}) {
  const columns = [
    { key: "id", label: "#", width: "52px" },
    ...headers.map((header, index) => ({ key: `c${index}`, label: header })),
    ...(actions ? [{ key: "action", label: "Action", width: "80px" }] : []),
  ];
  const tableRows = rows.map((row, index) => {
    const record: { id: number; recordId: string; [key: string]: string | number } = { id: index + 1, recordId: rowIds?.[index] ?? String(index + 1) };
    row.forEach((cell, cellIndex) => {
      record[`c${cellIndex}`] = cellText(cell);
    });
    return record;
  });
  const cellRenderers = Object.fromEntries(
    headers.map((_, index) => [
      `c${index}`,
      (row: { id: string | number }) => rows[Number(row.id) - 1]?.[index] ?? "",
    ]),
  );

  return (
    <TableComponent
      tableSectionTitle={title}
      tableAriaLabel={title}
      columns={columns}
      rows={tableRows}
      searchPlaceholder={searchPlaceholder ?? "Search"}
      searchKeys={headers.map((_, index) => `c${index}`)}
      filterByTab={() => true}
      cellRenderers={cellRenderers}
      actions={actions ? (row) => actions(String(row.recordId ?? "")) : undefined}
      emptyMessage="Nothing matches these filters."
      itemsPerPage={10}
      newestFirst={false}
      minTableWidthClassName="min-w-[720px]"
    />
  );
}

export function DetailsModal({
  title,
  isOpen,
  onClose,
  fields,
}: {
  title: string;
  isOpen: boolean;
  onClose: () => void;
  fields: { label: string; value: ReactNode }[];
}) {
  return (
    <AppModal
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={title}
      footer={<Button variant="primary" className="!rounded-3xl" onPress={onClose}>Close</Button>}
    >
      <dl className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => (
          <div key={field.label}>
            <dt className="text-xs text-(--muted)">{field.label}</dt>
            <dd className="text-sm text-(--foreground)">{field.value}</dd>
          </div>
        ))}
      </dl>
    </AppModal>
  );
}

export function Pill({ label, tone }: { label: string; tone: "good" | "warn" | "bad" | "muted" | "info" }) {
  const color = tone === "good" ? "#1F8A4C" : tone === "warn" ? "#E39B2B" : tone === "bad" ? "#DC2626" : tone === "info" ? "var(--accent)" : "#6B7280";
  return (
    <span className="inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium text-white" style={{ background: color }}>
      {label}
    </span>
  );
}

export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { value: string; label: string }[];
}) {
  return (
    <label className="flex min-w-[160px] flex-1 flex-col gap-1 text-sm">
      <span className="font-medium text-(--foreground)">{label}</span>
      <select
        className="h-9 rounded-lg border border-(--border) bg-white px-2 text-sm"
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>{option.label}</option>
        ))}
      </select>
    </label>
  );
}

export function downloadCsv(filename: string, headers: string[], rows: string[][]) {
  const lines = [headers, ...rows].map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","));
  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
