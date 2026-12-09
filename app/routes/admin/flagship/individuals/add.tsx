import AddIndividual from "~/components/pages/individuals/add-individual";

export function meta() {
  return [{ title: "Add Individual | Flagship" }];
}

export default function AdminFlagshipAddIndividualPage() {
  return <AddIndividual backPath="/admin/flagship/individuals" requireFlagship />;
}
