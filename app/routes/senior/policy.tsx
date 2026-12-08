import { useLocation } from "react-router";

import { PolicyModule } from "~/components/pages/policy/policy-module";

export function meta() {
  return [{ title: "Policy implementation | Senior Officials" }];
}

export default function SeniorPolicyPage() {
  const section = useLocation().pathname.replace(/^\/senior\/policy\/?/, "");
  return <PolicyModule base="/senior/policy" canEdit={false} section={section} />;
}
