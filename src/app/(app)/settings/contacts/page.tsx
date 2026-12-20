import { ContactsTable } from '@/components/settings/contacts-table';
import { getRepo } from '@/lib/repo';

export const dynamic = 'force-dynamic';

export default async function DepartmentContactsPage() {
  const contacts = await getRepo().listContacts({ activeOnly: false });

  return (
    <div className="mx-auto w-full max-w-[1440px] space-y-5 px-4 py-5 lg:px-6 lg:py-6">
      <div className="space-y-1">
        <h1 className="text-xl font-semibold leading-7 tracking-[-0.015em] text-[#0F172A]">
          Department Contacts &amp; Routing
        </h1>
        <p className="text-[13.5px] leading-5 text-[#64748B]">
          Manage factory department leads and buyer clarification recipients for Email and WhatsApp Cloud API dispatch.
        </p>
      </div>

      <ContactsTable initialContacts={contacts} />
    </div>
  );
}
