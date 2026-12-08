import { useLocation } from "react-router";

import { CommitmentsModule } from "~/components/pages/commitments/commitments-module";

export function meta() {
  return [{ title: "Commitments | Senior Officials" }];
}

export default function SeniorCommitmentsPage() {
  const section = useLocation().pathname.replace(/^\/senior\/commitments\/?/, "");
  return <CommitmentsModule base="/senior/commitments" canEdit={false} section={section} />;
}
