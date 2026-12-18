import {
  AcceptSuggestion,
  type AdminSuggestion,
  type Page,
  RejectSuggestion,
  SubmitSuggestion,
  type Suggestion,
  SuggestionQueueQuery,
} from "@runify/validation";
import { Elysia } from "elysia";
import type { Deps } from "../../../lib/deps";
import { IdParam } from "../../../lib/params";
import type { SessionGuard } from "../../account/rbac";
import {
  acceptSuggestion,
  ownSuggestions,
  rejectSuggestion,
  startReview,
  submitSuggestion,
  suggestionQueue,
} from "./service";

const reviewer = { allow: ["race_admin" as const], params: IdParam };

export const suggestionsApi = ({ db }: Deps, guard: SessionGuard) =>
  new Elysia()
    .use(guard)
    .post(
      "/suggestions",
      ({ body, actor }): Promise<Suggestion> => submitSuggestion(db, actor.id, body),
      { allow: ["runner"], body: SubmitSuggestion },
    )
    .get("/suggestions", ({ actor }): Promise<Suggestion[]> => ownSuggestions(db, actor.id), {
      allow: ["runner"],
    })
    .get(
      "/admin/suggestions",
      ({ query }): Promise<Page<AdminSuggestion>> => suggestionQueue(db, query),
      { allow: ["race_admin"], query: SuggestionQueueQuery },
    )
    .post(
      "/admin/suggestions/:id/start-review",
      ({ params, actor }): Promise<AdminSuggestion> => startReview(db, actor.id, params.id),
      reviewer,
    )
    .post(
      "/admin/suggestions/:id/accept",
      ({ params, body, actor }): Promise<AdminSuggestion> =>
        acceptSuggestion(db, actor.id, params.id, body),
      { ...reviewer, body: AcceptSuggestion },
    )
    .post(
      "/admin/suggestions/:id/reject",
      ({ params, body, actor }): Promise<AdminSuggestion> =>
        rejectSuggestion(db, actor.id, params.id, body),
      { ...reviewer, body: RejectSuggestion },
    );
