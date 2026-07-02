import { PersonForm } from "@/components/directory/PersonForm";
import { createPerson } from "@/lib/directory/actions";
import { listExpertise } from "@/lib/directory/queries";

export default async function NewPersonPage() {
  const expertise = await listExpertise();
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New person</h1>
      <PersonForm action={createPerson} expertise={expertise} submitLabel="Create person" />
    </div>
  );
}
