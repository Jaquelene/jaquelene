import { createStore } from "#renderer/store.ts";

export interface AgentPanelState {
  readonly isOpen: boolean;
  readonly isExpanded: boolean;
  readonly chatId: string | null;
}

export const agentPanel = createStore<AgentPanelState>({
  isOpen: false,
  isExpanded: false,
  chatId: null,
});

export function changeAgentPanel(change: Partial<AgentPanelState>) {
  agentPanel.set({ ...agentPanel.get(), ...change });
}
