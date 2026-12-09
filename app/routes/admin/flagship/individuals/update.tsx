import AddIndividual from "~/components/pages/individuals/add-individual";

export function meta() {
  return [{ title: "Update Individual | Flagship" }];
}

export default function AdminFlagshipUpdateIndividualPage() {
  return <AddIndividual backPath="/admin/flagship/individuals" requireFlagship />;
}
