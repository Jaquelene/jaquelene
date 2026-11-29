import { UpdateStatus } from "#bridge/updates.ts";

export function describeStatus(status: UpdateStatus) {
  return UpdateStatus.match(status, {
    Disabled: () => "Development build",
    UpToDate: () => "Up to date",
    Checking: () => "Checking for updates…",
    CheckFailed: () => "Couldn't check for updates",
    Available: ({ version }) => `${version} is available`,
    Downloading: ({ version, progress }) =>
      `Downloading ${version}… ${Math.round(progress * 100)}%`,
    DownloadFailed: ({ version }) => `Couldn't download ${version}`,
    Ready: ({ version }) => `${version} is ready to install`,
    InstallFailed: ({ version }) => `Couldn't install ${version}`,
  });
}
