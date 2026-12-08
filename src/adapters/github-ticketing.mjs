const DEFAULT_API_BASE_URL = "https://api.github.com";
const API_VERSION = "2022-11-28";

function repositoryPath(repository) {
  if (
    typeof repository !== "string" ||
    !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)
  ) {
    throw new TypeError("repository must be in owner/name format");
  }

  return repository.split("/").map(encodeURIComponent).join("/");
}

function createRepositoryGuard(allowedRepositories) {
  if (!Array.isArray(allowedRepositories) || allowedRepositories.length === 0) {
    throw new TypeError("allowedRepositories must be a non-empty array");
  }

  const allowed = new Set(
    allowedRepositories.map((repository) => {
      repositoryPath(repository);
      return repository;
    }),
  );

  return (repository) => {
    const path = allowedRepositoryPath(repository);
    if (!allowed.has(repository)) {
      throw new Error("Repository is not in the host allowlist");
    }
    return path;
  };
}

function normalizeIssue(issue) {
  return {
    number: issue.number,
    title: issue.title,
    body: issue.body ?? "",
    url: issue.html_url,
    state: issue.state,
    labels: (issue.labels ?? []).map((label) =>
      typeof label === "string" ? label : label.name,
    ),
  };
}

/**
 * Create a dependency-free GitHub Issues adapter.
 *
 * The host must inject a token with repository metadata and issue read/write
 * permissions. Tokens are never stored or logged by this adapter.
 */
export function createGitHubTicketingAdapter({
  token,
  fetchImpl = globalThis.fetch,
  apiBaseUrl = DEFAULT_API_BASE_URL,
  allowedRepositories,
} = {}) {
  if (typeof token !== "string" || token.trim().length === 0) {
    throw new TypeError("A GitHub token must be supplied by the host");
  }
  if (typeof fetchImpl !== "function") {
    throw new TypeError("fetchImpl must be a function");
  }
  if (typeof apiBaseUrl !== "string" || !/^https:\/\//.test(apiBaseUrl)) {
    throw new TypeError("apiBaseUrl must be an HTTPS URL");
  }

  const allowedRepositoryPath = createRepositoryGuard(allowedRepositories);
  const baseUrl = apiBaseUrl.replace(/\/$/, "");

  async function request(path, { method = "GET", body, signal } = {}) {
    const response = await fetchImpl(`${baseUrl}${path}`, {
      method,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: `Bearer ${token}`,
        "X-GitHub-Api-Version": API_VERSION,
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      ...(signal === undefined ? {} : { signal }),
    });

    let payload;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (!response.ok) {
      const error = new Error(
        `GitHub API request failed (${response.status}): ${payload?.message ?? response.statusText}`,
      );
      error.status = response.status;
      throw error;
    }

    return payload;
  }

  async function findIssues({ repository, query, state = "open", signal }) {
    const path = allowedRepositoryPath(repository);
    if (typeof query !== "string" || query.trim().length === 0) {
      throw new TypeError("query must be a non-empty string");
    }
    if (!["open", "closed", "all"].includes(state)) {
      throw new TypeError("state must be open, closed or all");
    }

    const qualifiers = [
      `repo:${repository}`,
      "is:issue",
      state === "all" ? "" : `is:${state}`,
      query.trim(),
    ].filter(Boolean);
    const search = new URLSearchParams({
      q: qualifiers.join(" "),
      per_page: "100",
    });
    const result = await request(`/search/issues?${search}`, { signal });
    return (result.items ?? []).map(normalizeIssue);
  }

  return Object.freeze({
    async inspectRepository({ repository, signal }) {
      const path = allowedRepositoryPath(repository);
      const [labels, templates, root] = await Promise.all([
        request(`/repos/${path}/labels?per_page=100`, { signal }),
        request(`/repos/${path}/contents/.github/ISSUE_TEMPLATE`, { signal })
          .catch((error) => {
            if (error.status === 404) return [];
            throw error;
          }),
        request(`/repos/${path}/contents`, { signal }),
      ]);

      const templateFiles = (templates ?? []).filter(
        (file) =>
          file.type === "file" &&
          file.name !== "config.yml" &&
          /\.(md|ya?ml)$/i.test(file.name),
      );

      const issueTemplates = await Promise.all(
        templateFiles.map(async (file) => {
          const content = await request(
            `/repos/${path}/contents/${file.path
              .split("/")
              .map(encodeURIComponent)
              .join("/")}`,
            { signal },
          );
          return {
            path: file.path,
            content:
              content.encoding === "base64"
                ? Buffer.from(content.content, "base64").toString("utf8")
                : content.content ?? "",
          };
        }),
      );

      const guideNames = new Set(["AGENTS.md", "CONTRIBUTING.md", "GOVERNANCE.md"]);
      const guideFiles = (root ?? []).filter(
        (file) => file.type === "file" && guideNames.has(file.name),
      );
      const contributionGuides = await Promise.all(
        guideFiles.map(async (file) => {
          const content = await request(`/repos/${path}/contents/${file.path}`, { signal });
          return {
            path: file.path,
            content:
              content.encoding === "base64"
                ? Buffer.from(content.content, "base64").toString("utf8")
                : content.content ?? "",
          };
        }),
      );

      return {
        repository,
        labels: (labels ?? []).map(({ name, description }) => ({
          name,
          description: description ?? "",
        })),
        issueTemplates,
        contributionGuides,
      };
    },

    findIssues,

    async createIssue({
      repository,
      title,
      body = "",
      labels = [],
      signal,
    }) {
      const path = allowedRepositoryPath(repository);
      if (typeof title !== "string" || title.trim().length === 0) {
        throw new TypeError("title must be a non-empty string");
      }

      const matches = await findIssues({
        repository,
        query: `in:title "${title.replaceAll('"', '\\"')}"`,
        state: "all",
        signal,
      });
      const duplicate = matches.find(
        (issue) => issue.title.toLocaleLowerCase() === title.trim().toLocaleLowerCase(),
      );
      if (duplicate) return { ...duplicate, created: false };

      const issue = await request(`/repos/${path}/issues`, {
        method: "POST",
        body: { title: title.trim(), body, labels },
        signal,
      });
      return { ...normalizeIssue(issue), created: true };
    },

    async updateIssue({ repository, issueNumber, changes, signal }) {
      const path = allowedRepositoryPath(repository);
      if (!Number.isInteger(issueNumber) || issueNumber < 1) {
        throw new TypeError("issueNumber must be a positive integer");
      }
      if (!changes || typeof changes !== "object" || Array.isArray(changes)) {
        throw new TypeError("changes must be an object");
      }

      const allowed = ["title", "body", "state", "labels", "assignees", "milestone"];
      const body = Object.fromEntries(
        Object.entries(changes).filter(([key]) => allowed.includes(key)),
      );
      if (Object.keys(body).length === 0) {
        throw new TypeError("changes must include at least one supported field");
      }

      const issue = await request(
        `/repos/${path}/issues/${issueNumber}`,
        { method: "PATCH", body, signal },
      );
      return normalizeIssue(issue);
    },
  });
}
