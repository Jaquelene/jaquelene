import { toasts } from "@jaquelene/ui/toast";
import { Schema } from "effect";
import { Activity, useEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";
import type { ChatMessage } from "#bridge/chats.ts";
import { callBackend } from "#renderer/backend/client.ts";
import { CampaignComposer } from "#renderer/campaigns/campaign-composer.tsx";
import { CampaignDetails } from "#renderer/campaigns/campaign-details.tsx";
import { useCampaignDisplay } from "#renderer/campaigns/campaign-display.ts";
import { campaignIcon } from "#renderer/campaigns/campaign-icon.ts";
import {
  campaignSettingsLabel,
  CampaignSettingsPane,
} from "#renderer/campaigns/campaign-settings-pane.tsx";
import { campaigns } from "#renderer/campaigns/campaigns.ts";
import { deleteCampaignsPrompt } from "#renderer/campaigns/delete-campaigns-dialog.tsx";
import { ChatDisplayScope } from "#renderer/chats/chat-display.tsx";
import type { LiveChatKnowledge } from "#renderer/chats/chat-knowledge.ts";
import { ChatScrollArea } from "#renderer/chats/chat-scroll-area.tsx";
import type { ChatUsage, LiveContextTokens } from "#renderer/chats/chat-usage.ts";
import { liveChat, loadOlderMessages, type OpenChat } from "#renderer/chats/chats.ts";
import type { Composer } from "#renderer/chats/composer/index.ts";
import { DeleteMessagesDialog } from "#renderer/chats/delete-messages-dialog.tsx";
import type { Draft } from "#renderer/chats/drafts.ts";
import { MessageActions } from "#renderer/chats/message-actions.tsx";
import { MessageEditor } from "#renderer/chats/message-editor.tsx";
import { Message } from "#renderer/chats/message/index.ts";
import { Transcript } from "#renderer/chats/transcript.tsx";
import { useMarkRead } from "#renderer/chats/use-mark-read.ts";
import { CompactionBar } from "#renderer/compaction/compaction-bar.tsx";
import { createDeletePrompt } from "#renderer/items/delete-prompt.ts";
import { useModelSelection } from "#renderer/models/model-choice.ts";
import { createPreference } from "#renderer/preferences/preference.ts";
import { createCampaignScope, SettingsScopeProvider } from "#renderer/settings/settings-scope.tsx";
import { SidePanelLayout } from "#renderer/side-panel/side-panel-layout.tsx";
import { type LiveChatStatistics, useRecordOpen } from "#renderer/statistics/chat-statistics.ts";
import { useStore } from "#renderer/store.ts";
import { rememberVisit } from "#renderer/visits.ts";

const panelPreference = createPreference("campaign.panel", Schema.Boolean, true);

interface Props {
  loadedChat: OpenChat;
  knowledge: LiveChatKnowledge;
  draft: Draft;
  usage: ChatUsage;
  contextTokens: LiveContextTokens;
  statistics: LiveChatStatistics;
}

export function CampaignPage(props: Props) {
  const [scope] = useState(() => createCampaignScope(props.loadedChat.chat.id));

  return (
    <SettingsScopeProvider scope={scope}>
      <CampaignView {...props} />
    </SettingsScopeProvider>
  );
}

function CampaignView({ loadedChat, knowledge, draft, usage, contextTokens, statistics }: Props) {
  const chatId = loadedChat.chat.id;
  const { chat, messages, hasOlder } = useStore(liveChat(chatId)) ?? loadedChat;
  const attachment = useMemo(
    () => ({
      target: { _tag: "Campaign", id: chatId } as const,
      name: chat.title,
      icon: campaignIcon,
    }),
    [chatId, chat.title],
  );
  const modelSelection = useModelSelection("campaign", chat.choice);
  const display = useCampaignDisplay();
  const composer = useRef<Composer.Handle>(null);
  const [deletePrompt] = useState(() =>
    createDeletePrompt("message", (items) =>
      items.length > 1 ? " You’ll delete this message and everything after it." : "",
    ),
  );
  const [editingId, setEditingId] = useState<string>();
  const [scrollId] = useState(() => crypto.randomUUID());
  const editing = messages.find(({ id }) => id === editingId);
  const latest = messages.at(-1);
  const hasPrompt = messages.some(({ role }) => role === "user");
  const isReplying = latest?.status === "streaming";
  const choice = modelSelection.selected?.choice;

  useRecordOpen(chatId);
  useMarkRead(chatId, campaigns);
  useEffect(() => rememberVisit(chatId), [chatId]);

  const regenerate =
    choice &&
    (() => {
      composer.current?.focus();
      callBackend((backend) => backend.RegenerateReply({ chatId, choice })).catch(() =>
        toasts.add({ title: "Couldn’t regenerate the reply" }),
      );
    });

  function selectVersion(messageId: string) {
    callBackend((backend) => backend.SelectVersion({ chatId, messageId })).catch(() =>
      toasts.add({ title: "Couldn’t switch versions" }),
    );
  }

  function requestDelete(messageId: string) {
    const index = messages.findIndex(({ id }) => id === messageId);
    const focusComposer = () => {
      composer.current?.focus();
      return false;
    };

    if (index === 0 && !hasOlder) {
      void deleteCampaignsPrompt.open([{ id: chatId, name: chat.title }], focusComposer);
    } else {
      const items = messages
        .slice(index)
        .map(({ id, role }) => ({ id, name: role === "user" ? "Your message" : "Reply" }));
      void deletePrompt.open(items, focusComposer);
    }
  }

  function closeEditor() {
    flushSync(() => setEditingId(undefined));
    composer.current?.focus();
  }

  function renderMessage(message: ChatMessage) {
    const isDimmed = editing !== undefined && message !== editing;

    return (
      <div inert={isDimmed} className={`transition-opacity ${isDimmed ? "opacity-30" : ""}`}>
        <Message.Root message={message}>
          {message.role === "user" ? <Message.Prompt /> : <Message.Reply />}
          <Message.Actions>
            {!editing && (
              <>
                <Message.Copy />
                {!isReplying && (
                  <MessageActions
                    message={message}
                    canRegenerate={message === latest && hasPrompt}
                    onEdit={setEditingId}
                    onRegenerate={regenerate}
                    onDelete={requestDelete}
                    onSelectVersion={selectVersion}
                  />
                )}
                <Message.Time />
              </>
            )}
          </Message.Actions>
        </Message.Root>
      </div>
    );
  }

  const footer = (
    <>
      <Activity mode={editing ? "hidden" : "visible"}>
        <CampaignComposer
          ref={composer}
          draft={draft}
          modelSelection={modelSelection}
          tray={<CompactionBar chatId={chatId} choice={choice} isReplying={isReplying} />}
          onSend={(message) =>
            callBackend((backend) => backend.SendMessage({ chatId, ...message }))
          }
          onStop={
            isReplying ? () => callBackend((backend) => backend.StopReply({ chatId })) : undefined
          }
        />
      </Activity>
      {editing && <MessageEditor chatId={chatId} message={editing} onClose={closeEditor} />}
    </>
  );

  return (
    <>
      <ChatDisplayScope display={display} className="h-full">
        <SidePanelLayout
          label="Campaign details"
          openPreference={panelPreference}
          contentWidth="w-chat-page"
          attachment={attachment}
          settings={{ label: campaignSettingsLabel, content: <CampaignSettingsPane /> }}
          details={
            <CampaignDetails
              campaignId={chatId}
              knowledge={knowledge}
              usage={usage}
              contextTokens={contextTokens}
              statistics={statistics}
              contextLimit={modelSelection.selected?.model.contextLength ?? undefined}
            />
          }
        >
          {(inset) => (
            <ChatScrollArea
              data-scroll-restoration-id={scrollId}
              className="h-full"
              contentClassName={inset}
              footer={<div className={inset}>{footer}</div>}
            >
              <Transcript
                messages={messages}
                isReplying={isReplying}
                renderMessage={renderMessage}
                onReachStart={() => loadOlderMessages(chatId)}
              />
            </ChatScrollArea>
          )}
        </SidePanelLayout>
      </ChatDisplayScope>
      <DeleteMessagesDialog chatId={chatId} deletePrompt={deletePrompt} />
    </>
  );
}
