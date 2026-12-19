import { eventEdition } from "@runify/db";
import {
  AdminEditionQuery,
  CreateCategoryRow,
  CreateEdition,
  type EditionDetail,
  type EditionListItem,
  ImportCheckBody,
  ImportCreateBody,
  type Page,
  SetPublishStatus,
  UpdateCategoryRow,
  UpdateEdition,
} from "@runify/validation";
import { and, asc, desc, eq, ilike, isNull, or } from "drizzle-orm";
import { Elysia } from "elysia";
import type { Deps } from "../../../lib/deps";
import { IdParam } from "../../../lib/params";
import type { SessionGuard } from "../../account/rbac";
import { createEdition, deleteEdition, setEditionPublishStatus, updateEdition } from "./editions";
import { checkImport, importRaces } from "./import";
import { adminDetail, listEditions } from "./queries";
import { createRow, deleteRow, setRowPublishStatus, updateRow } from "./rows";

const only = { allow: ["race_admin" as const] };

export const adminApi = ({ db }: Deps, guard: SessionGuard) =>
  new Elysia({ prefix: "/admin" })
    .use(guard)
    .get(
      "/editions",
      ({ query }): Promise<Page<EditionListItem>> => {
        const like = query.q ? `%${query.q.replace(/[\\%_]/g, "\\$&")}%` : null;
        return listEditions(db, {
          where: and(
            isNull(eventEdition.deletedAt),
            query.publishStatus ? eq(eventEdition.publishStatus, query.publishStatus) : undefined,
            like
              ? or(
                  ilike(eventEdition.title, like),
                  ilike(eventEdition.city, like),
                  ilike(eventEdition.organizerName, like),
                )
              : undefined,
          ),
          order: [desc(eventEdition.updatedAt), asc(eventEdition.id)],
          page: query.page,
          pageSize: query.pageSize,
          onlyPublicRows: false,
        });
      },
      { ...only, query: AdminEditionQuery },
    )
    .get("/editions/:id", ({ params }): Promise<EditionDetail> => adminDetail(db, params.id), {
      ...only,
      params: IdParam,
    })
    .post("/import/check", ({ body }) => checkImport(db, body.races), {
      ...only,
      body: ImportCheckBody,
    })
    .post("/import", ({ body, actor }) => importRaces(db, actor.id, body), {
      ...only,
      body: ImportCreateBody,
    })
    .post(
      "/editions",
      ({ body, actor }): Promise<EditionDetail> => createEdition(db, actor.id, body),
      { ...only, body: CreateEdition },
    )
    .patch(
      "/editions/:id",
      ({ params, body, actor }): Promise<EditionDetail> =>
        updateEdition(db, actor.id, params.id, body),
      { ...only, params: IdParam, body: UpdateEdition },
    )
    .put(
      "/editions/:id/publish-status",
      ({ params, body, actor }): Promise<EditionDetail> =>
        setEditionPublishStatus(db, actor.id, params.id, body.publishStatus),
      { ...only, params: IdParam, body: SetPublishStatus },
    )
    .delete(
      "/editions/:id",
      ({ params, actor }): Promise<{ ok: true }> => deleteEdition(db, actor.id, params.id),
      { ...only, params: IdParam },
    )
    .post(
      "/editions/:id/rows",
      ({ params, body, actor }): Promise<EditionDetail> => createRow(db, actor.id, params.id, body),
      { ...only, params: IdParam, body: CreateCategoryRow },
    )
    .patch(
      "/rows/:id",
      ({ params, body, actor }): Promise<EditionDetail> => updateRow(db, actor.id, params.id, body),
      { ...only, params: IdParam, body: UpdateCategoryRow },
    )
    .put(
      "/rows/:id/publish-status",
      ({ params, body, actor }): Promise<EditionDetail> =>
        setRowPublishStatus(db, actor.id, params.id, body.publishStatus),
      { ...only, params: IdParam, body: SetPublishStatus },
    )
    .delete(
      "/rows/:id",
      ({ params, actor }): Promise<EditionDetail> => deleteRow(db, actor.id, params.id),
      { ...only, params: IdParam },
    );
