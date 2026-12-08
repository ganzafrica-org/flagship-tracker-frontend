import type { Route } from "./+types/add";
import AddIndividual from "~/components/pages/individuals/add-individual";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Add Individual | Flagship" }];
}

export default function MeFlagshipAddIndividualPage() {
  return <AddIndividual backPath="/me/flagship/individuals" requireFlagship />;
}
