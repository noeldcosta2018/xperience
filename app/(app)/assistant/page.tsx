import { getI18n } from "@/lib/i18n/server";
import { Chat } from "@/components/assistant/Chat";

export const metadata = { title: "Assistant · Xperience" };

export default async function AssistantPage() {
  const { t } = await getI18n();
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header>
        <h1 className="xp-serif text-3xl font-medium tracking-tight">{t("asst.title")}</h1>
        <p className="text-muted-foreground mt-2 max-w-2xl text-sm">{t("asst.intro")}</p>
      </header>
      <Chat />
    </div>
  );
}
