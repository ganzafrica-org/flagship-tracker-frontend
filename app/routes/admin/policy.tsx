import { useLocation } from "react-router";

import { PolicyModule } from "~/components/pages/policy/policy-module";

export function meta() {
  return [{ title: "Policy implementation | Admin" }];
}

export default function AdminPolicyPage() {
  const section = useLocation().pathname.replace(/^\/admin\/policy\/?/, "");
  return <PolicyModule base="/admin/policy" canEdit={false} section={section} />;
}
