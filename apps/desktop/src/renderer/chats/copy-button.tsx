import Copy01Icon from "@hugeicons-pro/core-stroke-rounded/Copy01Icon";
import Tick02Icon from "@hugeicons-pro/core-stroke-rounded/Tick02Icon";
import { toasts } from "@jaquelene/ui/toast";
import { useEffect, useState } from "react";
import { ActionButton } from "#renderer/chats/message/action-button.tsx";

const copiedFor = 1500;

interface Props {
  text: string;
  failure: string;
}

export function CopyButton({ text, failure }: Props) {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) return;
    const timer = setTimeout(() => setIsCopied(false), copiedFor);
    return () => clearTimeout(timer);
  }, [isCopied]);

  function copy() {
    navigator.clipboard.writeText(text).then(
      () => setIsCopied(true),
      () => toasts.add({ title: failure }),
    );
  }

  return (
    <ActionButton
      label={isCopied ? "Copied" : "Copy"}
      icon={isCopied ? Tick02Icon : Copy01Icon}
      onClick={copy}
    />
  );
}

export function renderCopyCodeButton(code: string) {
  return <CopyButton text={code} failure="Couldn’t copy the code" />;
}
