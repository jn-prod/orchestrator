import assert from "node:assert/strict";
import test from "node:test";
import { createGitHubTicketingAdapter } from "../src/adapters/github-ticketing.mjs";

function response(payload, status = 200) {
  return {
    ok: status >= 200 && status < 300,
    status,
    statusText: status === 404 ? "Not Found" : "OK",
    async json() { return payload; },
  };
}

function mockFetch(handler) {
  const calls = [];
  const fetchImpl = async (url, options = {}) => {
    const parsed = new URL(url);
    calls.push({ url: parsed, options });
    return handler(parsed, options);
  };
  return { fetchImpl, calls };
}

test("requires host-provided credentials and an explicit repository allowlist", () => {
  assert.throws(() => createGitHubTicketingAdapter(), /token/);
  assert.throws(
    () => createGitHubTicketingAdapter({ token: "test-token" }),
    /allowedRepositories/,
  );
});

test("rejects repositories outside the host allowlist", async () => {
  const adapter = createGitHubTicketingAdapter({
    token: "test-token",
    allowedRepositories: ["acme/project"],
    fetchImpl: async () => {
      throw new Error("No request should be sent");
    },
  });

  await assert.rejects(
    adapter.findIssues({ repository: "acme/other", query: "ticketing" }),
    /allowlist/,
  );
});

test("inspects repository labels and issue form contents", async () => {
  const template = "name: Feature\nlabels: [enhancement]\n";
  const { fetchImpl, calls } = mockFetch((url) => {
    if (url.pathname.endsWith("/labels")) {
      return response([{ name: "enhancement", description: "New feature" }]);
    }
    if (url.pathname.endsWith("/ISSUE_TEMPLATE")) {
      return response([
        { name: "feature.yml", path: ".github/ISSUE_TEMPLATE/feature.yml", type: "file" },
        { name: "config.yml", path: ".github/ISSUE_TEMPLATE/config.yml", type: "file" },
      ]);
    }
    if (url.pathname === "/repos/acme/project/contents") {
      return response([
        { name: "AGENTS.md", path: "AGENTS.md", type: "file" },
      ]);
    }
    if (url.pathname === "/repos/acme/project/contents/AGENTS.md") {
      return response({
        encoding: "base64",
        content: Buffer.from("# Repository rules\\n").toString("base64"),
      });
    }
    if (url.pathname.endsWith("/feature.yml")) {
      return response({
        encoding: "base64",
        content: Buffer.from(template).toString("base64"),
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  const adapter = createGitHubTicketingAdapter({
    token: "test-token",
    allowedRepositories: ["acme/project"],
    fetchImpl,
    apiBaseUrl: "https://api.github.test",
  });

  const result = await adapter.inspectRepository({ repository: "acme/project" });

  assert.deepEqual(result.labels, [{ name: "enhancement", description: "New feature" }]);
  assert.deepEqual(result.issueTemplates, [
    { path: ".github/ISSUE_TEMPLATE/feature.yml", content: template },
  ]);
  assert.deepEqual(result.contributionGuides, [
    { path: "AGENTS.md", content: "# Repository rules\\n" },
  ]);
  assert.equal(calls.length, 5);
  assert.equal(calls[0].options.headers.Authorization, "Bearer test-token");
});

test("searches before creating and returns an existing exact-title issue", async () => {
  const { fetchImpl, calls } = mockFetch((url) => {
    if (url.pathname === "/search/issues") {
      return response({
        items: [{
          number: 12,
          title: "Add ticketing",
          body: "Already tracked",
          html_url: "https://github.com/acme/project/issues/12",
          state: "open",
          labels: [{ name: "enhancement" }],
        }],
      });
    }
    throw new Error("A duplicate must not be posted");
  });
  const adapter = createGitHubTicketingAdapter({
    token: "test-token",
    allowedRepositories: ["acme/project"],
    fetchImpl,
    apiBaseUrl: "https://api.github.test",
  });

  const issue = await adapter.createIssue({
    repository: "acme/project",
    title: "Add ticketing",
    body: "Duplicate request",
  });

  assert.equal(issue.number, 12);
  assert.equal(issue.created, false);
  assert.equal(calls.length, 1);
});

test("creates a new issue when no exact-title duplicate exists", async () => {
  const { fetchImpl, calls } = mockFetch((url, options) => {
    if (url.pathname === "/search/issues") return response({ items: [] });
    if (url.pathname === "/repos/acme/project/issues" && options.method === "POST") {
      return response({
        number: 13,
        title: "Add ticketing",
        body: "Acceptance criteria",
        html_url: "https://github.com/acme/project/issues/13",
        state: "open",
        labels: [{ name: "enhancement" }],
      });
    }
    throw new Error(`Unexpected request: ${url}`);
  });
  const adapter = createGitHubTicketingAdapter({
    token: "test-token",
    allowedRepositories: ["acme/project"],
    fetchImpl,
    apiBaseUrl: "https://api.github.test",
  });

  const issue = await adapter.createIssue({
    repository: "acme/project",
    title: "Add ticketing",
    body: "Acceptance criteria",
    labels: ["enhancement"],
  });

  assert.equal(issue.number, 13);
  assert.equal(issue.created, true);
  assert.equal(calls[1].options.method, "POST");
});

test("updates an issue through the GitHub API", async () => {
  const { fetchImpl, calls } = mockFetch((url, options) => {
    assert.equal(url.pathname, "/repos/acme/project/issues/13");
    assert.equal(options.method, "PATCH");
    return response({
      number: 13,
      title: "Updated",
      body: "",
      html_url: "https://github.com/acme/project/issues/13",
      state: "closed",
      labels: [],
    });
  });
  const adapter = createGitHubTicketingAdapter({
    token: "test-token",
    allowedRepositories: ["acme/project"],
    fetchImpl,
    apiBaseUrl: "https://api.github.test",
  });

  const issue = await adapter.updateIssue({
    repository: "acme/project",
    issueNumber: 13,
    changes: { state: "closed" },
  });

  assert.equal(issue.state, "closed");
  assert.equal(calls.length, 1);
});
