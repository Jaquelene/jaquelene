import { randomUUID } from "node:crypto";
import { Context, Deferred, Effect, Layer, Result, Stream, SubscriptionRef } from "effect";
import { type Approval, type ApprovalAction, ApprovalFailed } from "#bridge/approvals.ts";
import type { Document } from "#bridge/documents.ts";

export type ApprovalOutcome =
  | { readonly _tag: "Applied"; readonly document: Document }
  | { readonly _tag: "Declined" }
  | { readonly _tag: "Failed"; readonly message: string };

interface Pending {
  readonly approval: Approval;
  readonly apply: Effect.Effect<Document, string>;
  readonly outcome: Deferred.Deferred<ApprovalOutcome>;
}

export class Approvals extends Context.Service<
  Approvals,
  {
    readonly changes: Stream.Stream<ReadonlyArray<Approval>>;
    readonly request: (
      chatId: string,
      action: ApprovalAction,
      apply: Effect.Effect<Document, string>,
    ) => Effect.Effect<ApprovalOutcome>;
    readonly answer: (id: string, allow: boolean) => Effect.Effect<Document | null, ApprovalFailed>;
    readonly cancel: (chatId: string) => Effect.Effect<void>;
  }
>()("@jaquelene/desktop/Approvals") {
  static readonly layer = Layer.effect(Approvals)(
    Effect.gen(function* () {
      const pending = yield* SubscriptionRef.make<ReadonlyArray<Pending>>([]);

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

      return Approvals.of({
        changes: SubscriptionRef.changes(pending).pipe(
          Stream.map((list) => list.map(({ approval }) => approval)),
        ),
        request: (chatId, action, apply) =>
          Effect.gen(function* () {
            const outcome = yield* Deferred.make<ApprovalOutcome>();
            const approval: Approval = { id: randomUUID(), chatId, action };
            yield* SubscriptionRef.update(pending, (list) => [
              ...list,
              { approval, apply, outcome },
            ]);
            return yield* Deferred.await(outcome).pipe(Effect.ensuring(take(approval.id)));
          }),
        cancel: (chatId) =>
          Effect.flatMap(takeForChat(chatId), (cancelled) =>
            Effect.forEach(cancelled, ({ outcome }) => Deferred.interrupt(outcome), {
              discard: true,
            }),
          ),
        answer: Effect.fnUntraced(function* (id, allow) {
          const found = yield* take(id);
          if (!found) return null;
          if (!allow) {
            yield* Deferred.succeed(found.outcome, { _tag: "Declined" });
            return null;
          }
          const result = yield* Effect.result(found.apply);
          if (Result.isFailure(result)) {
            yield* Deferred.succeed(found.outcome, { _tag: "Failed", message: result.failure });
            return yield* new ApprovalFailed({ message: result.failure });
          }
          yield* Deferred.succeed(found.outcome, { _tag: "Applied", document: result.success });
          return result.success;
        }),
      });
    }),
  );
}
