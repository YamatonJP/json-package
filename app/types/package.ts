export type UpdateType = "major" | "minor" | "patch" | "latest";

export interface PackageInfo {
  name: string;
  currentVersion: string;
  latestVersion: string;
  updateType: UpdateType;
  description?: string;
  homepage?: string;
  repository?: string;
}

export interface PackageJson {
  name?: string;
  version?: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

export interface RecentRepo {
  owner: string;
  repo: string;
  fullName: string;
  selectedAt: string;
}
