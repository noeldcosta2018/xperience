import Link from "next/link";
import { notFound } from "next/navigation";
import { getPosition, listActiveMappingStatuses } from "@/lib/succession/queries";
import { getSessionContext } from "@/lib/auth/session";
import { prisma } from "@/lib/db/prisma";
import { activeFilter } from "@/lib/directory/constants";
import { groupMappingsByStatus } from "@/lib/succession/status";
import {
  mapCandidate,
  removeMapping,
  setMappingStatus,
  appointCandidate,
  unappointCandidate,
} from "@/lib/succession/actions";
import { buttonVariants } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SuggestionsPanel } from "@/components/succession/SuggestionsPanel";
import { Portrait } from "@/components/directory/Portrait";
import { Search } from "lucide-react";
import { getI18n } from "@/lib/i18n/server";

export default async function PositionBoardPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ q?: string }>;
}) {
  const { id } = await params;
  const { q } = await searchParams;
  const [position, statuses, ctx, { t }] = await Promise.all([
    getPosition(id),
    listActiveMappingStatuses(),
    getSessionContext(),
    getI18n(),
  ]);
  if (!position) notFound();

  const TYPE_LABEL: Record<string, string> = {
    BOARD_SEAT: t("pos.typeBoardSeat"),
    LEADERSHIP: t("pos.typeLeadership"),
    ADVISORY: t("pos.typeAdvisory"),
    OTHER: t("pos.typeOther"),
  };

  const canManage =
    ctx?.roleName === "SUPER_ADMIN" ||
    (ctx?.roleName === "ENTITY_ADMIN" && ctx.qfEntityId === position.qfEntity.id);

  const columns = groupMappingsByStatus(position.mappings, statuses);
  const activeColumns = columns.filter((c) => !c.status.isTerminal);
  const terminalColumns = columns.filter((c) => c.status.isTerminal);
  const mappedIds = new Set(position.mappings.map((m) => m.personId));
  const mappedPersonIds = [...new Set(position.mappings.map((m) => m.person.id))];

  const query = (q ?? "").trim();
  const candidates =
    canManage && query
      ? await prisma.person.findMany({
          where: { ...activeFilter, fullName: { contains: query, mode: "insensitive" } },
          take: 10,
          select: { id: true, fullName: true, honorific: true, gender: true },
        })
      : [];

  return (
    <div className="flex flex-col gap-8">
      {/* Header */}
      <div className="xp-grid border-border relative -mx-6 -mt-6 flex flex-wrap items-start justify-between gap-4 border-b px-6 pt-10 pb-8">
        <div className="max-w-2xl">
          <h1
            className="xp-serif text-3xl font-medium tracking-tight text-balance"
            data-testid="position-title"
          >
            {position.title}
          </h1>
          <p className="text-muted-foreground mt-2 flex flex-wrap items-center gap-2 text-sm">
            <Badge variant="outline">{TYPE_LABEL[position.type] ?? position.type}</Badge>
            <Badge variant="secondary">{t(`pos.status${position.status}`)}</Badge>
            <span>{position.qfEntity.name}</span>
          </p>
          {position.criteria && (
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
              <span className="text-foreground/80 font-medium">{t("pos.criteria")}</span>{" "}
              {position.criteria}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          {mappedPersonIds.length >= 2 && (
            <Link
              href={`/compare?ids=${mappedPersonIds.join(",")}`}
              className={buttonVariants({ variant: "outline", className: "rounded-full" })}
            >
              {t("pos.compareCandidates")}
            </Link>
          )}
          {canManage && (
            <Link
              href={`/positions/${position.id}/edit`}
              className={buttonVariants({ variant: "outline", className: "rounded-full" })}
            >
              {t("pos.edit")}
            </Link>
          )}
        </div>
      </div>

      {/* Board: candidates grouped by status */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        {activeColumns.map((col) => (
          <div
            key={col.status.id}
            data-testid="status-column"
            data-status={col.status.name}
            className="flex flex-col gap-3"
          >
            <h2 className="flex items-center justify-between border-b border-border pb-2 text-sm font-semibold">
              <span>{col.status.name}</span>
              <span className="text-coral-ink">{col.mappings.length}</span>
            </h2>
            {col.mappings.map((m) => {
              const aff = m.person.affiliations[0];
              return (
                <div
                  key={m.id}
                  data-testid="candidate-card"
                  className="bg-card rounded-xl border p-3 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <Portrait
                      name={m.person.fullName}
                      gender={m.person.gender}
                      id={m.person.id}
                      className="h-9 w-9"
                    />
                    <Link
                      href={`/people/${m.person.id}`}
                      className="hover:text-coral-ink leading-tight font-medium transition-colors"
                    >
                      {m.person.honorific ? `${m.person.honorific} ` : ""}
                      {m.person.fullName}
                    </Link>
                  </div>
                  {aff && (
                    <p className="text-muted-foreground mt-2 text-xs">
                      {aff.role} · {aff.organization.name}
                    </p>
                  )}
                  {m.appointedAt && (
                    <span className="bg-coral/12 text-coral-ink mt-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium">
                      ★ {t("pos.appointed")}
                    </span>
                  )}
                  {canManage && (
                    <div className="mt-2">
                      {m.appointedAt ? (
                        <form action={unappointCandidate.bind(null, m.id)}>
                          <button type="submit" className="text-muted-foreground text-xs hover:underline">
                            {t("pos.unappoint")}
                          </button>
                        </form>
                      ) : (
                        <form action={appointCandidate.bind(null, m.id)}>
                          <button type="submit" className="text-coral-ink text-xs font-medium hover:underline">
                            {t("pos.appoint")}
                          </button>
                        </form>
                      )}
                    </div>
                  )}
                  {canManage && (
                    <div className="border-border mt-3 flex items-center gap-2 border-t pt-3">
                      <form action={setMappingStatus.bind(null, m.id)}>
                        <select
                          name="statusId"
                          defaultValue={m.statusId}
                          className="border-input h-7 rounded-md border bg-transparent px-2 text-xs"
                          aria-label={t("pos.changeStatus")}
                        >
                          {statuses.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.name}
                            </option>
                          ))}
                        </select>
                        <button type="submit" className="text-coral-ink ms-1 text-xs hover:underline">
                          {t("pos.set")}
                        </button>
                      </form>
                      <form action={removeMapping.bind(null, m.id)}>
                        <button
                          type="submit"
                          className="text-muted-foreground hover:text-destructive text-xs"
                        >
                          {t("pos.remove")}
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              );
            })}
            {col.mappings.length === 0 && (
              <p className="text-muted-foreground/60 rounded-xl border border-dashed p-3 text-center text-xs">
                {t("pos.noCandidates")}
              </p>
            )}
          </div>
        ))}
      </div>

      {terminalColumns.some((c) => c.mappings.length > 0) && (
        <div className="text-muted-foreground flex flex-wrap gap-6 rounded-xl border border-dashed p-4 text-sm">
          {terminalColumns.map((col) => (
            <div key={col.status.id}>
              <span className="text-foreground/80 font-medium">{col.status.name}:</span>{" "}
              {col.mappings.map((m) => m.person.fullName).join(", ") || t("pos.none")}
            </div>
          ))}
        </div>
      )}

      {canManage && <SuggestionsPanel positionId={position.id} />}

      {/* Map candidate from the directory */}
      {canManage && (
        <section className="bg-card rounded-xl border p-6">
          <h2 className="mb-4 text-sm font-semibold tracking-wide">{t("pos.mapFromDirectory")}</h2>
          <form method="get" className="flex items-center gap-2">
            <div className="bg-ink-elevated relative flex-1 rounded-full border border-border">
              <Search
                className="text-muted-foreground pointer-events-none absolute top-1/2 start-4 h-4 w-4 -translate-y-1/2"
                aria-hidden
              />
              <input
                name="q"
                defaultValue={query}
                placeholder={t("pos.searchPeoplePlaceholder")}
                data-testid="candidate-search"
                className="h-10 w-full rounded-full bg-transparent pe-4 ps-11 text-sm outline-none"
              />
            </div>
            <button type="submit" className={buttonVariants({ variant: "outline", className: "rounded-full" })}>
              {t("pos.search")}
            </button>
          </form>
          {query && (
            <ul className="mt-4 flex flex-col gap-2">
              {candidates.length === 0 && (
                <li className="text-muted-foreground text-sm">{t("pos.noMatches")}</li>
              )}
              {candidates.map((c) => (
                <li
                  key={c.id}
                  className="border-border flex items-center justify-between gap-3 rounded-lg border p-2.5 text-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <Portrait name={c.fullName} gender={c.gender} id={c.id} className="h-8 w-8" />
                    <span>
                      {c.honorific ? `${c.honorific} ` : ""}
                      {c.fullName}
                    </span>
                  </div>
                  {mappedIds.has(c.id) ? (
                    <Badge variant="secondary">{t("pos.alreadyMapped")}</Badge>
                  ) : (
                    <form action={mapCandidate.bind(null, position.id, c.id)}>
                      <button
                        type="submit"
                        data-testid="map-candidate"
                        className={buttonVariants({ variant: "outline", size: "sm", className: "rounded-full" })}
                      >
                        {t("pos.mapToPosition")}
                      </button>
                    </form>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
