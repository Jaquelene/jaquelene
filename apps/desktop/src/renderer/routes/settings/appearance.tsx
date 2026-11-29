import { Field } from "@jaquelene/ui/field";
import { Switch } from "@jaquelene/ui/switch";
import { createFileRoute } from "@tanstack/react-router";
import { pointerCursors } from "#renderer/preferences/pointer-cursors.ts";
import { usePreference } from "#renderer/preferences/preference.ts";

export const Route = createFileRoute("/settings/appearance")({
  staticData: { title: "Appearance" },
  component: Appearance,
});

function Appearance() {
  const [enabled, setEnabled] = usePreference(pointerCursors);

  return (
    <div className="mx-auto max-w-2xl p-6">
      <Field.Group>
        <Field.Root>
          <Field.Content>
            <Field.Label>Use pointer cursors</Field.Label>
            <Field.Description>
              Show a hand cursor over anything you can click, not just links
            </Field.Description>
          </Field.Content>
          <Switch checked={enabled} onCheckedChange={(checked) => setEnabled(checked)} />
        </Field.Root>
      </Field.Group>
    </div>
  );
}
