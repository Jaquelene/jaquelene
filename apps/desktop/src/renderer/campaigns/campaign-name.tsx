import type { SubmitEvent } from "react";

interface Props {
  name: string;
  isLarge: boolean;
  onChange: (name: string) => void;
  onSubmit: () => void;
}

export function CampaignName({ name, isLarge, onChange, onSubmit }: Props) {
  function submit(event: SubmitEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form
      className={`pointer-events-none absolute inset-x-4 inset-y-0 transition-[translate] duration-300 ease-out ${isLarge ? "translate-y-[calc(50%-(--spacing(3.5)))]" : "translate-y-0"}`}
      onSubmit={submit}
    >
      <input
        autoFocus={name === ""}
        aria-label="Name"
        className={`pointer-events-auto block h-7 origin-left bg-transparent font-medium text-ellipsis outline-none transition-[width,scale] duration-300 ease-out placeholder:text-muted ${isLarge ? "w-2/3 scale-150" : "w-full scale-100"}`}
        placeholder="Name your campaign"
        value={name}
        onChange={(event) => onChange(event.currentTarget.value)}
      />
    </form>
  );
}
