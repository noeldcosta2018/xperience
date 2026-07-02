import { notFound } from "next/navigation";
import { getOrganization } from "@/lib/directory/queries";
import { OrganizationForm } from "@/components/directory/OrganizationForm";
import { updateOrganization } from "@/lib/directory/actions";

export default async function EditOrganizationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await getOrganization(id);
  if (!data) notFound();
  const { organization } = data;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Edit organization</h1>
      <OrganizationForm
        action={updateOrganization.bind(null, id)}
        defaults={{
          id: organization.id,
          name: organization.name,
          type: organization.type,
          locationType: organization.locationType,
          country: organization.country,
          region: organization.region,
          website: organization.website,
          primaryContact: organization.primaryContact,
          description: organization.description,
          notes: organization.notes,
        }}
        submitLabel="Save changes"
      />
    </div>
  );
}
