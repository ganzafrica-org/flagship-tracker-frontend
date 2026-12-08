import type { Route } from "./+types/individuals";
import IndividualsList from "~/components/pages/individuals/individuals-list";

export function meta({}: Route.MetaArgs) {
  return [{ title: "Individuals | Flagship" }];
}

export default function MeFlagshipIndividualsPage() {
  return (
    <IndividualsList
      inFlagshipsOnly
      addPath="/me/flagship/individuals/add"
      updatePath="/me/flagship/individuals/update"
      hideDownload
    />
  );
}
