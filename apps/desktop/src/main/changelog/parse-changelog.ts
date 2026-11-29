const versionHeading = /^#{2,3} \[?(\d+\.\d+\.\d+[^\]\s]*)/;
const sectionHeading = /^### (.+)$/;
const listItem = /^\* (?:\*\*[^*]+:\*\* )?(.+)$/;
const references = /(?:,? (?:closes )?\(?\[(?:[^\]]*#\d+|[0-9a-f]{7,})\]\([^)]*\)\)?)+$/;

function toChange(item: string) {
  const text = item.replace(references, "");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function parseChangelog(changelog: string, from: string) {
  const breaking = new Set<string>();
  const features = new Set<string>();
  const fixes = new Set<string>();
  let section = fixes;

  for (const line of changelog.split("\n")) {
    if (versionHeading.exec(line)?.[1] === from) {
      return {
        features: [...new Set([...breaking, ...features])],
        fixes: [...fixes].filter((fix) => !breaking.has(fix)),
      };
    }

    const heading = sectionHeading.exec(line)?.[1];
    if (heading === "⚠ BREAKING CHANGES") section = breaking;
    else if (heading === "Features") section = features;
    else if (heading) section = fixes;

    const item = listItem.exec(line)?.[1];
    if (item) section.add(toChange(item));
  }

  return null;
}
