import { useLocation } from "react-router";

import { PolicyModule } from "~/components/pages/policy/policy-module";

export function meta() {
  return [{ title: "Policy implementation | M&E" }];
}

export default function MePolicyPage() {
  const section = useLocation().pathname.replace(/^\/me\/policy\/?/, "");
  return <PolicyModule base="/me/policy" canEdit section={section} />;
}
