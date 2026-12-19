import {
  type CheckItem,
  CloseReport,
  type EditionDetail,
  type Page,
  PageQuery,
  PostNotice,
  type RaceReport,
  ReportMistake,
  ReportQuery,
  Uuid,
} from "@runify/validation";
import { Elysia } from "elysia";
import type { Deps } from "../../../lib/deps";
import { IdParam } from "../../../lib/params";
import type { SessionGuard } from "../../account/rbac";
import { checkList } from "./checks";
import { markChecked, postNotice, takeDownNotice } from "./notices";
import { closeReport, reportMistake, reportQueue } from "./reports";

const admin = { allow: ["race_admin" as const], params: IdParam };

export const trustApi = ({ db }: Deps, guard: SessionGuard) =>
  new Elysia()
    .use(guard)
    .post(
      "/admin/editions/:id/notices",
      ({ params, body, actor }): Promise<EditionDetail> =>
        postNotice(db, actor.id, params.id, body),
      { ...admin, body: PostNotice },
    )
    .delete(
      "/admin/notices/:id",
      ({ params, actor }): Promise<EditionDetail> => takeDownNotice(db, actor.id, params.id),
      admin,
    )
    .put(
      "/admin/editions/:id/checked",
      ({ params, actor }): Promise<EditionDetail> => markChecked(db, actor.id, params.id),
      admin,
    )
    .get("/admin/checks", ({ query }): Promise<Page<CheckItem>> => checkList(db, query), {
      allow: ["race_admin"],
      query: PageQuery,
    })
    .post("/reports", ({ body, actor }) => reportMistake(db, actor.id, body.editionId, body), {
      allow: [],
      body: ReportMistake.extend({ editionId: Uuid }),
    })
    .get("/admin/reports", ({ query }): Promise<Page<RaceReport>> => reportQueue(db, query), {
      allow: ["race_admin"],
      query: ReportQuery,
    })
    .put(
      "/admin/reports/:id",
      ({ params, body, actor }) => closeReport(db, actor.id, params.id, body),
      { ...admin, body: CloseReport },
    );
