import type { Route } from "./+types/add";
import AddIndividual from "~/components/pages/individuals/add-individual";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Add Individual | Flagship" }];
}

export default function AdminFlagshipAddIndividualPage() {
  return <AddIndividual backPath="/admin/flagship/individuals" requireFlagship />;
}
