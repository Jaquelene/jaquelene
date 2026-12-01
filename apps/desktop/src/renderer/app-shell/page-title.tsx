import { useMatches } from "@tanstack/react-router";

export function PageTitle() {
  const page = useMatches({
    select: (matches) => matches.findLast(({ staticData }) => staticData.title),
  });

  return <h1 className="min-w-0 font-medium">{page?.staticData.title}</h1>;
}
