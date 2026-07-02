import { OrganizationForm } from "@/components/directory/OrganizationForm";
import { createOrganization } from "@/lib/directory/actions";

export default function NewOrganizationPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">New organization</h1>
      <OrganizationForm action={createOrganization} submitLabel="Create organization" />
    </div>
  );
}
