import { z } from "zod";
import { Sport } from "./catalog";
import { HttpUrl, optionalText, PageQuery, Uuid } from "./common";

export const WORKFLOW_STATUSES = ["submitted", "in_review", "accepted", "rejected"] as const;
export const WorkflowStatus = z.enum(WORKFLOW_STATUSES);
export type WorkflowStatus = z.infer<typeof WorkflowStatus>;

export const SubmitSuggestion = z.object({
  eventName: z.string().trim().min(3).max(160),
  link: HttpUrl,
  sport: Sport.nullish().transform((value) => value ?? null),
  city: optionalText(80),
  dateText: optionalText(80),
  note: optionalText(1_000),
});
export type SubmitSuggestion = z.infer<typeof SubmitSuggestion>;

export const SuggestionQueueQuery = PageQuery.extend({ status: WorkflowStatus.optional() });

/** Omit editionId to create a draft edition from the suggestion. */
export const AcceptSuggestion = z.object({
  editionId: Uuid.optional(),
  reviewNote: optionalText(1_000),
});
export const RejectSuggestion = z.object({ reviewNote: z.string().trim().min(3).max(1_000) });

export interface Suggestion {
  id: string;
  eventName: string;
  link: string;
  sport: Sport | null;
  city: string | null;
  dateText: string | null;
  note: string | null;
  workflowStatus: WorkflowStatus;
  reviewNote: string | null;
  createdAt: string;
  /** Set once accepted; slug only while the edition is published. */
  editionSlug: string | null;
}
export interface AdminSuggestion extends Suggestion {
  editionId: string | null;
  suggestedBy: { id: string; name: string; email: string };
}
