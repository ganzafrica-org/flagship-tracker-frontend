import { useLocation } from "react-router";

import { CommitmentsModule } from "~/components/pages/commitments/commitments-module";

export function meta() {
  return [{ title: "Commitments | Admin" }];
}

export default function AdminCommitmentsPage() {
  const section = useLocation().pathname.replace(/^\/admin\/commitments\/?/, "");
  return <CommitmentsModule base="/admin/commitments" canEdit={false} section={section} />;
}
