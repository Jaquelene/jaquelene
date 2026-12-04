import { randomUUID } from "node:crypto";
import {
  Context,
  Deferred,
  Effect,
  Layer,
  PubSub,
  Result,
  Schema,
  Semaphore,
  Stream,
  SubscriptionRef,
} from "effect";
import {
  AccessLevel,
  type Approval,
  type ApprovalAction,
  ApprovalFailed,
  defaultAccessLevel,
} from "#bridge/approvals.ts";
import type { Document } from "#bridge/documents.ts";
import { logFailure } from "#main/log.ts";
import { readDataFile, writeDataFile } from "#main/storage/data-file.ts";

const levelFile = "assistant-access.json";
const SavedLevel = Schema.fromJsonString(AccessLevel);

export type ApprovalOutcome =
  | { readonly _tag: "Applied" }
  | { readonly _tag: "Declined" }
  | { readonly _tag: "Blocked" }
  | { readonly _tag: "Failed"; readonly message: string };

export const ChangeOutcome = Schema.Literals(["applied", "declined", "blocked"]);

export const changeOutcomeHelp =
  "outcome tells whether it was applied, declined by the user, or blocked because changes are turned off; when blocked, tell the user what you would change instead.";

const outcomeNames = { Applied: "applied", Declined: "declined", Blocked: "blocked" } as const;

export function settleOutcome(outcome: ApprovalOutcome) {
  return outcome._tag === "Failed"
    ? Effect.fail(outcome.message)
    : Effect.succeed(outcomeNames[outcome._tag]);
}

type ChangedDocuments = Effect.Effect<ReadonlyArray<Document>, string>;

type Decision = "allow" | "decline" | "block";

function verdictOn(level: AccessLevel): Decision | "ask" {
  if (level === "read") return "block";
  return level === "edit" ? "allow" : "ask";
}

interface Pending {
  readonly approval: Approval;
  readonly apply: ChangedDocuments;
  readonly outcome: Deferred.Deferred<ApprovalOutcome>;
}

const restoreLevel = Effect.gen(function* () {
  const file = yield* readDataFile(levelFile);
  return file ? yield* Schema.decodeUnknownEffect(SavedLevel)(file.toString()) : defaultAccessLevel;
}).pipe(
  Effect.catch((error) =>
    Effect.as(logFailure("Couldn't restore the assistant's access", error), defaultAccessLevel),
  ),
);

export class Approvals extends Context.Service<
  Approvals,
  {
    readonly changes: Stream.Stream<ReadonlyArray<Approval>>;
    readonly waiting: (chatId: string) => Stream.Stream<boolean>;
    readonly applied: Stream.Stream<Document>;
    readonly levels: Stream.Stream<AccessLevel>;
    readonly setLevel: (level: AccessLevel) => Effect.Effect<void>;
    readonly request: (
      chatId: string,
      action: ApprovalAction,
      apply: ChangedDocuments,
    ) => Effect.Effect<ApprovalOutcome>;
    readonly answer: (id: string, allow: boolean) => Effect.Effect<void, ApprovalFailed>;
    readonly cancel: (chatId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Approvals") {
  static readonly layer = Layer.effect(Approvals)(
    Effect.gen(function* () {
      const pending = yield* SubscriptionRef.make<ReadonlyArray<Pending>>([]);
      const level = yield* SubscriptionRef.make(yield* restoreLevel);
      const applied = yield* PubSub.unbounded<Document>();
      const saving = yield* Semaphore.make(1);

      const take = (id: string) =>
        SubscriptionRef.modify(pending, (list) => [
          list.find(({ approval }) => approval.id === id),
          list.filter(({ approval }) => approval.id !== id),
        ]);

      const takeForChat = (chatId: string) =>
        SubscriptionRef.modify(pending, (list) => [
          list.filter(({ approval }) => approval.chatId === chatId),
          list.filter(({ approval }) => approval.chatId !== chatId),
        ]);

      const applyNow = (apply: ChangedDocuments) =>
        Effect.gen(function* () {
          const result = yield* Effect.result(apply);
          if (Result.isFailure(result)) {
            return { _tag: "Failed", message: result.failure } satisfies ApprovalOutcome;
          }
          yield* PubSub.publishAll(applied, result.success);
          return { _tag: "Applied" } satisfies ApprovalOutcome;
        });

      const outcomeOf = (decision: Decision, apply: ChangedDocuments) => {
        if (decision === "allow") return applyNow(apply);
        return Effect.succeed<ApprovalOutcome>({
          _tag: decision === "block" ? "Blocked" : "Declined",
        });
      };

      const decide = ({ apply, outcome }: Pending, decision: Decision) =>
        Effect.tap(outcomeOf(decision, apply), (decided) => Deferred.succeed(outcome, decided));

      const reconsider = (newLevel: AccessLevel) => {
        const verdict = verdictOn(newLevel);
        if (verdict === "ask") return Effect.void;
        return Effect.flatMap(SubscriptionRef.getAndSet(pending, []), (settled) =>
          Effect.forEach(settled, (found) => decide(found, verdict), { discard: true }),
        );
      };

      const ask = (chatId: string, action: ApprovalAction, apply: ChangedDocuments) =>
        Effect.gen(function* () {
          const outcome = yield* Deferred.make<ApprovalOutcome>();
          const approval: Approval = { id: randomUUID(), chatId, action };
          yield* SubscriptionRef.update(pending, (list) => [...list, { approval, apply, outcome }]);
          const verdict = verdictOn(yield* SubscriptionRef.get(level));
          if (verdict !== "ask") {
            const changed = yield* take(approval.id);
            if (changed) yield* decide(changed, verdict);
          }
          return yield* Deferred.await(outcome).pipe(Effect.ensuring(take(approval.id)));
        });

      return Approvals.of({
        changes: SubscriptionRef.changes(pending).pipe(
          Stream.map((list) => list.map(({ approval }) => approval)),
        ),
        waiting: (chatId) =>
          SubscriptionRef.changes(pending).pipe(
            Stream.map((list) => list.some(({ approval }) => approval.chatId === chatId)),
            Stream.changes,
          ),
        applied: Stream.fromPubSub(applied),
        levels: SubscriptionRef.changes(level),
        setLevel: (newLevel) =>
          SubscriptionRef.set(level, newLevel).pipe(
            Effect.andThen(reconsider(newLevel)),
            Effect.andThen(
              writeDataFile(levelFile, JSON.stringify(newLevel)).pipe(Semaphore.withPermit(saving)),
            ),
            Effect.catch(({ cause }) => logFailure("Couldn't save the assistant's access", cause)),
            Effect.uninterruptible,
          ),
        request: (chatId, action, apply) =>
          Effect.flatMap(SubscriptionRef.get(level), (current) => {
            const verdict = verdictOn(current);
            return verdict === "ask" ? ask(chatId, action, apply) : outcomeOf(verdict, apply);
          }),
        cancel: (chatId) =>
          Effect.flatMap(takeForChat(chatId), (cancelled) =>
            Effect.forEach(cancelled, ({ outcome }) => Deferred.interrupt(outcome), {
              discard: true,
            }),
          ),
        answer: Effect.fnUntraced(function* (id, allow) {
          const found = yield* take(id);
          if (!found) return;
          const outcome = yield* decide(found, allow ? "allow" : "decline");
          if (outcome._tag === "Failed")
            return yield* new ApprovalFailed({ message: outcome.message });
        }),
      });
    }),
  );
}
