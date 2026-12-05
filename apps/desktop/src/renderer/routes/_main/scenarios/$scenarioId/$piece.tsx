import { createFileRoute, redirect } from "@tanstack/react-router";
import { ScenarioPiecePage } from "#renderer/scenarios/scenario-piece-page.tsx";
import { ScenarioPieceTitle } from "#renderer/scenarios/scenario-title.tsx";
import { scenarioPieces } from "#renderer/scenarios/scenarios.ts";

export const Route = createFileRoute("/_main/scenarios/$scenarioId/$piece")({
  staticData: { title: <ScenarioPieceTitle /> },
  beforeLoad: ({ params: { scenarioId, piece } }) => {
    const found = scenarioPieces.find(({ slug }) => slug === piece);
    if (!found) throw redirect({ to: "/scenarios/$scenarioId", params: { scenarioId } });
    return { piece: found };
  },
  component: Piece,
});

function Piece() {
  const { piece } = Route.useRouteContext();
  return <ScenarioPiecePage key={piece.slug} piece={piece} />;
}
