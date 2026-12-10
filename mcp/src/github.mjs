// Klien GitHub kecil untuk repo bridge. Semua akses lewat REST Contents API,
// jadi tidak butuh git di server. fetch bisa diganti saat uji (fetchImpl).

export function createGithub({ repo, branch = "main", token = "", fetchImpl = globalThis.fetch }) {
  async function gh(path, options = {}) {
    const headers = {
      accept: "application/vnd.github+json",
      "x-github-api-version": "2022-11-28",
      "user-agent": "papao-freemilk-mcp/0.3.0",
      ...(options.headers || {}),
    };
    if (token) headers.authorization = `Bearer ${token}`;
    const res = await fetchImpl(`https://api.github.com${path}`, { ...options, headers });
    const text = await res.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = { message: text };
    }
    if (!res.ok) {
      const error = new Error(`GitHub ${res.status}: ${data?.message || res.statusText}`);
      error.status = res.status;
      throw error;
    }
    return data;
  }

  const encPath = (path) => path.split("/").map(encodeURIComponent).join("/");
  const ref = () => encodeURIComponent(branch);

  async function listDir(path) {
    try {
      const data = await gh(`/repos/${repo}/contents/${encPath(path)}?ref=${ref()}`);
      return Array.isArray(data) ? data : [];
    } catch (error) {
      if (error.status === 404) return [];
      throw error;
    }
  }

  async function readFile(path) {
    const data = await gh(`/repos/${repo}/contents/${encPath(path)}?ref=${ref()}`);
    return {
      path,
      sha: data.sha,
      url: data.html_url,
      content: Buffer.from(data.content || "", "base64").toString("utf8"),
    };
  }

  async function writeFile(path, content, message, sha) {
    const body = { message, content: Buffer.from(content, "utf8").toString("base64"), branch };
    if (sha) body.sha = sha;
    const data = await gh(`/repos/${repo}/contents/${encPath(path)}`, {
      method: "PUT",
      body: JSON.stringify(body),
    });
    return { path, url: data.content?.html_url, commit: data.commit?.sha?.slice(0, 7) };
  }

  async function removeFile(path, message, sha) {
    const data = await gh(`/repos/${repo}/contents/${encPath(path)}`, {
      method: "DELETE",
      body: JSON.stringify({ message, sha, branch }),
    });
    return { path, deleted: true, commit: data.commit?.sha?.slice(0, 7) };
  }

  async function commitsForPath(path, limit = 1) {
    const data = await gh(
      `/repos/${repo}/commits?sha=${ref()}&path=${encodeURIComponent(path)}&per_page=${limit}`,
    );
    return Array.isArray(data) ? data : [];
  }

  async function recentCommits(limit = 5) {
    const data = await gh(`/repos/${repo}/commits?sha=${ref()}&per_page=${limit}`);
    return Array.isArray(data) ? data : [];
  }

  const repoInfo = () => gh(`/repos/${repo}`);

  return { gh, listDir, readFile, writeFile, removeFile, commitsForPath, recentCommits, repoInfo };
}

export function commitTime(commit) {
  const iso = commit?.commit?.committer?.date || commit?.commit?.author?.date;
  const ms = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(ms) ? ms : null;
}
