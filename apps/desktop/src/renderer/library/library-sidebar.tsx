import Note01Icon from "@hugeicons-pro/core-stroke-rounded/Note01Icon";
import { HugeiconsIcon } from "@hugeicons/react";
import { Nav } from "@jaquelene/ui/nav";
import { Link } from "@tanstack/react-router";
import { BackToApp } from "#renderer/app-shell/back-to-app.tsx";

export function LibrarySidebar() {
  return (
    <Nav.Root aria-label="Library">
      <BackToApp />
      <Nav.Group>
        <Nav.GroupLabel>Library</Nav.GroupLabel>
        <Nav.Item render={<Link to="/library/notes" />}>
          <HugeiconsIcon icon={Note01Icon} />
          Notes
        </Nav.Item>
      </Nav.Group>
    </Nav.Root>
  );
}
