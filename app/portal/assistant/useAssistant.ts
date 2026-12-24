"use client";

import { useChat } from "@ai-sdk/react";
import {
  getToolName,
  isToolUIPart,
  lastAssistantMessageIsCompleteWithApprovalResponses,
} from "ai";
import { useAuth0 } from "@auth0/auth0-react";
import * as React from "react";
import { useSWRConfig } from "swr";
import {
  createAssistantTransport,
  type ScreenContext,
} from "@/app/(api)/assistant";
import { AssistantRequestError } from "@/app/(api)/assistantError";
import { notifyDataChanged } from "@/app/(hooks)/dataChanged";
import { isWrite } from "./approval";

// Why the last request failed, as the panel explains it (contract: ouracademy/srtomy-ui#168).
export type AssistantProblem =
  | "session" // 401: sign in again; what was written stays
  | "forbidden" // 403: no access to the open node
  | "plan-limit" // 402: the plan has nothing left, so retrying cannot help
  | "rate-limit" // 429: wait until Retry-After
  | "failed"; // anything else: retry

export const problemOf = (
  error: Error | undefined,
): AssistantProblem | undefined => {
  if (!error) return undefined;
  if (!(error instanceof AssistantRequestError)) return "failed";
  if (error.status === 401) return "session";
  if (error.status === 402) return "plan-limit";
  if (error.status === 403) return "forbidden";
  if (error.status === 429) return "rate-limit";
  return "failed";
};

// What the agent said went wrong, if it said it: with a refusal, or inside the
// stream (a plain Error). Other errors speak of the network, in English.
export const reasonOf = (error: Error | undefined): string | undefined => {
  if (error instanceof AssistantRequestError) return error.reason;
  return error?.constructor === Error ? error.message : undefined;
};

// Without Retry-After, wait this long before allowing a new message.
const DEFAULT_WAIT_SECONDS = 30;

// The portal's conversation with the assistant. It lives in this tab only and
// belongs to the signed-in user: another user (or signing out) starts empty.
export const useAssistant = (context: ScreenContext | undefined) => {
  const { user, loginWithPopup } = useAuth0();

  const transport = React.useMemo(() => createAssistantTransport(), []);
  // Every request says which screen it was sent from (contract: ouracademy/srtomy-ui#168).
  const request = { body: { context } };

  const [blockedUntil, setBlockedUntil] = React.useState<number>();

  const { mutate } = useSWRConfig();
  // Set while a new message is about to answer a pending confirmation with
  // «no»: that answer must not be sent on its own, the message carries it.
  const holdAutoSend = React.useRef(false);

  const chat = useChat({
    id: `assistant-${user?.sub ?? "anonymous"}`,
    transport,
    // Answering a confirmation sends it to the agent, which then runs the
    // action (or drops it).
    sendAutomaticallyWhen: (options) =>
      !holdAutoSend.current &&
      lastAssistantMessageIsCompleteWithApprovalResponses(options),
    onError: (error) => {
      // For whoever debugs it: the status and the reason, never the conversation.
      console.error("The assistant failed", {
        error: error.name,
        status:
          error instanceof AssistantRequestError ? error.status : undefined,
        reason: reasonOf(error),
      });
      if (error instanceof AssistantRequestError && error.status === 429) {
        const seconds = error.retryAfterSeconds ?? DEFAULT_WAIT_SECONDS;
        setBlockedUntil(Date.now() + seconds * 1000);
      }
    },
  });

  React.useEffect(() => {
    if (blockedUntil === undefined) return;
    const timer = setTimeout(
      () => setBlockedUntil(undefined),
      Math.max(0, blockedUntil - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [blockedUntil]);

  const {
    status,
    error,
    messages,
    sendMessage,
    regenerate,
    stop,
    setMessages,
    addToolApprovalResponse,
  } = chat;

  // When an action that changes data finishes, every screen revalidates so it
  // shows the change without reloading.
  const revalidated = React.useRef(new Set<string>());
  React.useEffect(() => {
    let changed = false;
    for (const message of messages) {
      for (const part of message.parts) {
        if (
          isToolUIPart(part) &&
          part.state === "output-available" &&
          isWrite(getToolName(part)) &&
          !revalidated.current.has(part.toolCallId)
        ) {
          revalidated.current.add(part.toolCallId);
          changed = true;
        }
      }
    }
    if (changed) {
      void mutate(() => true);
      notifyDataChanged();
    }
  }, [messages, mutate]);

  const pendingApprovals = () =>
    messages
      .flatMap((message) => message.parts)
      .filter(isToolUIPart)
      .flatMap((part) =>
        part.state === "approval-requested" ? [part.approval.id] : [],
      );

  const respondToApproval = async (id: string, approved: boolean) => {
    // The answer sends a request on its own, which needs the screen too.
    await addToolApprovalResponse({ id, approved, options: request });
  };
  const busy = status === "submitted" || status === "streaming";
  const blocked = blockedUntil !== undefined;
  const canSend = Boolean(context) && !busy && !blocked;

  const send = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || !canSend) return false;
    // A message instead of the buttons cancels the pending action.
    const pending = pendingApprovals();
    if (pending.length > 0) {
      holdAutoSend.current = true;
      try {
        for (const id of pending) {
          await addToolApprovalResponse({ id, approved: false });
        }
      } finally {
        holdAutoSend.current = false;
      }
    }
    await sendMessage({ text: trimmed }, request);
    return true;
  };

  // Sends the last question again (it is still in the conversation).
  const retry = async () => {
    if (!canSend) return;
    await regenerate(request);
  };

  // A popup keeps this page, and so the conversation, while Auth0 signs in.
  const signInAgain = async () => {
    try {
      await loginWithPopup();
    } catch {
      return;
    }
    await retry();
  };

  const newConversation = async () => {
    await stop();
    setMessages([]);
    chat.clearError();
  };

  return {
    messages,
    status,
    busy,
    blocked,
    canSend,
    problem: problemOf(error),
    reason: reasonOf(error),
    send,
    stop,
    retry,
    signInAgain,
    newConversation,
    respondToApproval,
  };
};

export type Assistant = ReturnType<typeof useAssistant>;
