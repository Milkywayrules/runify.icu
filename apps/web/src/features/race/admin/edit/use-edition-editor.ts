import { useForm } from "@mantine/form";
import type { EditionDetail } from "@runify/validation";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { api, RequestError, unwrap } from "@/lib/api";
import { adminEditionKey, adminEditionListKey } from "../keys";
import { adoptSaved, allChanges, heldBack, payloadOf, validChanges } from "./changes";
import { type EditionPayload, editionToValues, validateEdition } from "./edition-values";

const PAUSE = 1_000;
/** Browsers refuse a larger request that has to outlive the page. */
const KEEPALIVE_LIMIT = 60_000;

/**
 * The form of one race and everything that writes to it. A draft saves itself; a race that is or
 * was listed waits for `saveAll`. Writes go one after another, so an older one can never overtake.
 */
export function useEditionEditor(edition: EditionDetail) {
  const queryClient = useQueryClient();
  const form = useForm({ initialValues: editionToValues(edition) });
  const saved = useRef(edition);
  const tail = useRef<Promise<unknown>>(Promise.resolve());
  const closed = useRef(false);
  const [savedAt, setSavedAt] = useState<Date | null>(null);
  const [problem, setProblem] = useState<string | null>(null);

  function inOrder<T>(job: () => Promise<T>): Promise<T> {
    const run = tail.current.then(job);
    tail.current = run.catch(() => undefined);
    return run;
  }

  function adopt(next: EditionDetail, base: EditionPayload) {
    const values = form.getValues();
    const adopted = adoptSaved(values, base, next);
    saved.current = next;
    if (adopted === values) return;
    form.setValues(adopted);
    // Setting values clears the messages.
    form.setErrors(validateEdition(adopted));
  }

  async function accept(next: EditionDetail, sent: Partial<EditionPayload> = {}) {
    const queryKey = adminEditionKey(edition.id);
    await queryClient.cancelQueries({ queryKey });
    adopt(next, { ...payloadOf(saved.current), ...sent });
    queryClient.setQueryData(queryKey, next);
    void queryClient.invalidateQueries({ queryKey: adminEditionListKey });
  }

  /** True when the server took it. */
  async function send(changes: Partial<EditionPayload>) {
    const keepalive = JSON.stringify(changes).length < KEEPALIVE_LIMIT;
    try {
      const next = await unwrap(
        api.race.admin.editions({ id: edition.id }).patch(changes, { fetch: { keepalive } }),
      );
      await accept(next, changes);
      setProblem(null);
      setSavedAt(new Date());
      return true;
    } catch (error) {
      if (error instanceof RequestError)
        form.setErrors({ ...validateEdition(form.getValues()), ...error.fields });
      setProblem(error instanceof Error ? error.message : "Something went wrong");
      return false;
    }
  }

  /** Saves what is valid, when this is a draft. Reads the form when its turn comes. */
  const autosave = () =>
    inOrder(async () => {
      if (closed.current || saved.current.publishStatus !== "draft") return true;
      const changes = validChanges(form.getValues(), saved.current);
      return Object.keys(changes).length === 0 || send(changes);
    });

  /** The deliberate save of a listed race. Nothing is sent while a field is wrong. */
  function saveAll() {
    const errors = validateEdition(form.getValues());
    form.setErrors(errors);
    if (Object.keys(errors).length > 0) return Promise.resolve(false);
    return inOrder(() => send(allChanges(form.getValues(), saved.current)));
  }

  /** Any other write that answers with the whole race. */
  const apply = (call: () => Promise<EditionDetail>) => inOrder(async () => accept(await call()));

  function discard() {
    form.setValues(editionToValues(saved.current));
    setProblem(null);
  }

  // The newest closures, for listeners that live as long as the page.
  const live = useRef({ autosave, adopt });
  useEffect(() => {
    live.current = { autosave, adopt };
  });

  // Another admin changed the race, or another part of this page did.
  useEffect(() => {
    if (edition !== saved.current) live.current.adopt(edition, payloadOf(saved.current));
  }, [edition]);

  const { values, setErrors } = form;
  const lastChecked = useRef(values);
  useEffect(() => {
    if (values === lastChecked.current) return;
    const timer = setTimeout(() => {
      lastChecked.current = values;
      setErrors(validateEdition(values));
      void live.current.autosave();
    }, PAUSE);
    return () => clearTimeout(timer);
  }, [values, setErrors]);

  useEffect(() => {
    const flush = () => void live.current.autosave();
    const whenHidden = () => document.visibilityState === "hidden" && flush();
    document.addEventListener("visibilitychange", whenHidden);
    window.addEventListener("pagehide", flush);
    return () => {
      document.removeEventListener("visibilitychange", whenHidden);
      window.removeEventListener("pagehide", flush);
      flush();
    };
  }, []);

  const draft = edition.publishStatus === "draft";
  const changes = Object.keys(
    draft ? validChanges(values, edition) : allChanges(values, edition),
  ).length;
  const held = heldBack(values);

  return {
    form,
    draft,
    /** Fields that differ from the saved race; for a draft only those on their way. */
    changes,
    /** Paths of fields that wait because they are wrong. */
    held,
    savedAt,
    problem,
    /** Leaving now would lose something. */
    unsafe: held.length > 0 || (draft ? problem !== null : changes > 0),
    autosave,
    saveAll,
    discard,
    apply,
    inOrder,
    /** After the race is deleted there is nothing left to save to. */
    close: () => {
      closed.current = true;
    },
  };
}
export type EditionEditor = ReturnType<typeof useEditionEditor>;

export interface StepProps {
  edition: EditionDetail;
  editor: EditionEditor;
}
