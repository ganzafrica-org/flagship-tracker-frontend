import type { Route } from "./+types/update";
import AddIndividual from "~/components/pages/individuals/add-individual";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Update Individual | Flagship" }];
}

export default function AdminFlagshipUpdateIndividualPage() {
  return <AddIndividual backPath="/admin/flagship/individuals" requireFlagship />;
}
