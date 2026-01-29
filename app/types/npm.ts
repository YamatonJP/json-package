export interface NpmPackageInfo {
  name: string;
  description?: string;
  "dist-tags": {
    latest: string;
    [tag: string]: string;
  };
  versions?: Record<string, unknown>;
  homepage?: string;
  repository?: {
    type: string;
    url: string;
  } | string;
}

export interface NpmVersionInfo {
  latest: string;
  description?: string;
  homepage?: string;
  repository?: string;
  error?: string;
}
