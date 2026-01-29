import type { GitHubRepository, GitHubContent, GitHubRelease } from "~/types/github";

const GITHUB_API_BASE = "https://api.github.com";

interface GitHubError {
  message: string;
  documentation_url?: string;
}

async function githubFetch<T>(
  endpoint: string,
  pat: string,
  options: RequestInit = {}
): Promise<T> {
  const url = endpoint.startsWith("http")
    ? endpoint
    : `${GITHUB_API_BASE}${endpoint}`;

  const response = await fetch(url, {
    ...options,
    headers: {
      Accept: "application/vnd.github.v3+json",
      Authorization: `Bearer ${pat}`,
      ...options.headers,
    },
  });

  if (!response.ok) {
    const error = (await response.json()) as GitHubError;
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  return response.json() as Promise<T>;
}

export async function fetchRepositories(
  pat: string,
  options: {
    page?: number;
    perPage?: number;
    sort?: "updated" | "created" | "pushed" | "full_name";
    type?: "all" | "owner" | "public" | "private" | "member";
  } = {}
): Promise<{
  repositories: GitHubRepository[];
  hasNext: boolean;
}> {
  const { page = 1, perPage = 30, sort = "updated", type = "all" } = options;

  const params = new URLSearchParams({
    page: page.toString(),
    per_page: perPage.toString(),
    sort,
    type,
    direction: "desc",
  });

  const response = await fetch(
    `${GITHUB_API_BASE}/user/repos?${params.toString()}`,
    {
      headers: {
        Accept: "application/vnd.github.v3+json",
        Authorization: `Bearer ${pat}`,
      },
    }
  );

  if (!response.ok) {
    const error = (await response.json()) as GitHubError;
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  const repositories = (await response.json()) as GitHubRepository[];
  const linkHeader = response.headers.get("Link");
  const hasNext = linkHeader?.includes('rel="next"') ?? false;

  return { repositories, hasNext };
}

export async function searchRepositories(
  pat: string,
  query: string,
  options: { page?: number; perPage?: number } = {}
): Promise<{
  repositories: GitHubRepository[];
  totalCount: number;
  hasNext: boolean;
}> {
  const { page = 1, perPage = 30 } = options;

  const params = new URLSearchParams({
    q: `${query} user:@me`,
    page: page.toString(),
    per_page: perPage.toString(),
    sort: "updated",
    order: "desc",
  });

  const response = await fetch(
    `${GITHUB_API_BASE}/search/repositories?${params.toString()}`,
    {
      headers: {
        Accept: "application/vnd.github.v3+json",
        Authorization: `Bearer ${pat}`,
      },
    }
  );

  if (!response.ok) {
    const error = (await response.json()) as GitHubError;
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    total_count: number;
    items: GitHubRepository[];
  };

  return {
    repositories: data.items,
    totalCount: data.total_count,
    hasNext: page * perPage < data.total_count,
  };
}

export async function fetchPackageJson(
  owner: string,
  repo: string,
  options: { ref?: string; pat?: string } = {}
): Promise<{ content: Record<string, unknown>; sha: string; path: string }> {
  const { ref, pat } = options;
  const params = ref ? `?ref=${ref}` : "";

  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };
  if (pat) {
    headers.Authorization = `Bearer ${pat}`;
  }

  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/package.json${params}`,
    { headers }
  );

  if (!response.ok) {
    const error = (await response.json()) as GitHubError;
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  const data = (await response.json()) as GitHubContent;

  if (data.type !== "file" || !data.content) {
    throw new Error("package.json not found or is not a file");
  }

  const content = JSON.parse(
    Buffer.from(data.content, "base64").toString("utf-8")
  );

  return {
    content,
    sha: data.sha,
    path: data.path,
  };
}

export async function fetchReleases(
  pat: string,
  owner: string,
  repo: string,
  perPage = 5
): Promise<GitHubRelease[]> {
  const params = new URLSearchParams({
    per_page: perPage.toString(),
  });

  return githubFetch<GitHubRelease[]>(
    `/repos/${owner}/${repo}/releases?${params.toString()}`,
    pat
  );
}

export async function validatePat(pat: string): Promise<{
  valid: boolean;
  login?: string;
  error?: string;
}> {
  try {
    const user = await githubFetch<{ login: string }>("/user", pat);
    return { valid: true, login: user.login };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : "Invalid PAT",
    };
  }
}

/**
 * 公開リポジトリを検索（user:@me フィルタなし）
 */
export async function searchPublicRepositories(
  query: string,
  options: { page?: number; perPage?: number; pat?: string } = {}
): Promise<{
  repositories: GitHubRepository[];
  totalCount: number;
  hasNext: boolean;
}> {
  const { page = 1, perPage = 30, pat } = options;

  const params = new URLSearchParams({
    q: query,
    page: page.toString(),
    per_page: perPage.toString(),
    sort: "stars",
    order: "desc",
  });

  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };

  // PATがあればレートリミット向上
  if (pat) {
    headers.Authorization = `Bearer ${pat}`;
  }

  const response = await fetch(
    `${GITHUB_API_BASE}/search/repositories?${params.toString()}`,
    { headers }
  );

  if (!response.ok) {
    const error = (await response.json()) as GitHubError;
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    total_count: number;
    items: GitHubRepository[];
  };

  return {
    repositories: data.items,
    totalCount: data.total_count,
    hasNext: page * perPage < data.total_count,
  };
}

/**
 * 単一リポジトリの情報を取得（存在確認用）
 */
export async function fetchRepository(
  owner: string,
  repo: string,
  pat?: string
): Promise<GitHubRepository> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
  };

  if (pat) {
    headers.Authorization = `Bearer ${pat}`;
  }

  const response = await fetch(
    `${GITHUB_API_BASE}/repos/${owner}/${repo}`,
    { headers }
  );

  if (!response.ok) {
    if (response.status === 404) {
      throw new Error("リポジトリが見つかりません");
    }
    const error = (await response.json()) as GitHubError;
    throw new Error(error.message || `GitHub API error: ${response.status}`);
  }

  return response.json() as Promise<GitHubRepository>;
}
