import { createLiveValue } from "#renderer/backend/live-value.ts";

export const approvals = createLiveValue((backend) => backend.WatchApprovals());
