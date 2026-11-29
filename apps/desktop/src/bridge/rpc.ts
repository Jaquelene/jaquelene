import { ChatRpcs } from "#bridge/chats.ts";
import { ModelRpcs } from "#bridge/models.ts";
import { OpenRouterRpcs } from "#bridge/openrouter.ts";

export class BackendRpcs extends OpenRouterRpcs.merge(ModelRpcs, ChatRpcs) {}
