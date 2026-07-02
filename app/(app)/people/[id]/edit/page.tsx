import { notFound } from "next/navigation";
import { getPerson, listExpertise } from "@/lib/directory/queries";
import { PersonForm } from "@/components/directory/PersonForm";
import { updatePerson } from "@/lib/directory/actions";

export default async function EditPersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [data, expertise] = await Promise.all([getPerson(id), listExpertise()]);
  if (!data) notFound();
  const { person } = data;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit person</h1>
      <PersonForm
        action={updatePerson.bind(null, id)}
        expertise={expertise}
        selectedExpertiseIds={person.expertise.map((pe) => pe.expertiseId)}
        defaults={{
          id: person.id,
          fullName: person.fullName,
          honorific: person.honorific,
          gender: person.gender,
          primaryEmail: person.primaryEmail,
          phone: person.phone,
          locationType: person.locationType,
          country: person.country,
          region: person.region,
          bio: person.bio,
          notes: person.notes,
        }}
        submitLabel="Save changes"
      />
    </div>
  );
}
