import { useLocation } from "react-router";

import { CommitmentsModule } from "~/components/pages/commitments/commitments-module";

export function meta() {
  return [{ title: "Commitments | M&E" }];
}

export default function MeCommitmentsPage() {
  const section = useLocation().pathname.replace(/^\/me\/commitments\/?/, "");
  return <CommitmentsModule base="/me/commitments" canEdit section={section} />;
}
