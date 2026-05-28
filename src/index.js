import { stdin, stdout } from 'node:process';
import { createInterface } from 'node:readline';
import { resolve } from 'node:path';
import { homedir } from 'node:os';
import { readFile, writeFile } from 'node:fs/promises';
import { get } from 'node:https';

// ── Configuration ──────────────────────────────────────────────────────────────

const CONFIG_PATH = resolve(homedir(), '.whatsnewrc');
const GITHUB_API = 'https://api.github.com';
const USER_AGENT = 'whatsnew-cli/1.0.0';

// ── Helpers ────────────────────────────────────────────────────────────────────

function httpsGet(url) {
  return new Promise((resolve, reject) => {
    const req = get(url, { headers: { 'User-Agent': USER_AGENT } }, (res) => {
      if (res.statusCode === 301 || res.statusCode === 302) {
        // Follow redirect
        const redirectUrl = typeof res.headers.location === 'string'
          ? res.headers.location
          : res.headers.location?.[0];
        if (redirectUrl) {
          resolve(httpsGet(redirectUrl));
          return;
        }
      }
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        if (res.statusCode >= 400) {
          let msg;
          try {
            const parsed = JSON.parse(data);
            msg = parsed.message || data;
          } catch {
            msg = data;
          }
          reject(new Error(`GitHub API ${res.statusCode}: ${msg}`));
        } else {
          resolve(JSON.parse(data));
        }
      });
    });
    req.on('error', reject);
    req.setTimeout(15000, () => { req.destroy(new Error('Request timed out')); });
  });
}

function formatDate(dateStr) {
  const d = new Date(dateStr);
  return d.toLocaleString('en-US', {
    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function isToday(dateStr) {
  const d = new Date(dateStr);
  const now = new Date();
  return d.getFullYear() === now.getFullYear()
    && d.getMonth() === now.getMonth()
    && d.getDate() === now.getDate();
}

function repoFullName(repo) {
  return repo.full_name || `${repo.owner?.login || '?'}/${repo.name || '?'}`;
}

// ── Config file management ─────────────────────────────────────────────────────

async function loadConfig() {
  try {
    const raw = await readFile(CONFIG_PATH, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return { username: null, token: null };
  }
}

async function saveConfig(config) {
  await writeFile(CONFIG_PATH, JSON.stringify(config, null, 2), 'utf-8');
}

function askQuestion(prompt) {
  const rl = createInterface({ input: stdin, output: stdout });
  return new Promise((resolve) => {
    rl.question(prompt, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

// ── Core commands ──────────────────────────────────────────────────────────────

async function getRepos(username, token) {
  const headers = { 'User-Agent': USER_AGENT };
  if (token) headers.Authorization = `Bearer ${token}`;

  let repos = [];
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const url = `${GITHUB_API}/users/${username}/repos?per_page=100&page=${page}&sort=pushed&type=owner`;
    const data = await httpsGet(url);
    if (data.length === 0) break;
    repos = repos.concat(data);
    page++;
    // Safety limit to avoid too many requests
    if (page > 5) break;
  }

  return repos;
}

async function getCommits(repoFullName, since, until, token) {
  const headers = { 'User-Agent': USER_AGENT };
  if (token) headers.Authorization = `Bearer ${token}`;

  const url = `${GITHUB_API}/repos/${repoFullName}/commits?sha=&since=${since}&until=${until}&per_page=30`;
  const data = await httpsGet(url);
  return data;
}

async function cmdToday(username, token) {
  const now = new Date();
  const since = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
  const until = now.toISOString();

  console.log(`\n  📅  What's New Today — ${now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' })}\n`);

  const repos = await getRepos(username, token);
  console.log(`  Scanning ${repos.length} repositories...\n`);

  let totalCommits = 0;

  for (const repo of repos) {
    // Skip forks
    if (repo.fork) continue;

    const fullName = repoFullName(repo);
    let commits;
    try {
      commits = await getCommits(fullName, since, until, token);
    } catch {
      // Silently skip repos that fail (e.g., empty repos)
      continue;
    }

    const todayCommits = (commits || []).filter((c) => isToday(c.commit?.committer?.date || c.commit?.author?.date));

    if (todayCommits.length > 0) {
      totalCommits += todayCommits.length;
      console.log(`  \x1b[1m${fullName}\x1b[22m`);
      for (const c of todayCommits) {
        const msg = (c.commit?.message || '').split('\n')[0];
        const author = c.commit?.author?.name || c.commit?.committer?.name || 'unknown';
        const time = formatDate(c.commit?.committer?.date || c.commit?.author?.date);
        console.log(`    \x1b[90m${time}\x1b[39m  \x1b[33m${author}\x1b[39m  ${msg}`);
      }
      console.log();
    }
  }

  if (totalCommits === 0) {
    console.log('  No commits today. Time to write some code! 🚀\n');
  } else {
    const plural = totalCommits === 1 ? 'commit' : 'commits';
    console.log(`  ✨  ${totalCommits} ${plural} across your repos today.\n`);
  }
}

async function cmdRepo(repoArg, username, token) {
  // repoArg can be "owner/repo" or just "repo" (uses configured username)
  const fullName = repoArg.includes('/') ? repoArg : `${username}/${repoArg}`;

  console.log(`\n  📦  Recent Activity — \x1b[1m${fullName}\x1b[22m\n`);

  const now = new Date();
  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
  const until = now.toISOString();

  let commits;
  try {
    commits = await getCommits(fullName, since, until, token);
  } catch (err) {
    console.error(`  \x1b[31mError fetching repo: ${err.message}\x1b[39m`);
    console.log('  Make sure the repo exists and is public (or you have a token with access).\n');
    return;
  }

  if (!commits || commits.length === 0) {
    console.log('  No commits in the last 7 days.\n');
    return;
  }

  // Group by day
  const byDay = {};
  for (const c of commits) {
    const date = new Date(c.commit?.committer?.date || c.commit?.author?.date);
    const dayKey = date.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
    if (!byDay[dayKey]) byDay[dayKey] = [];
    byDay[dayKey].push(c);
  }

  for (const [day, dayCommits] of Object.entries(byDay)) {
    console.log(`  \x1b[1m${day}\x1b[22m`);
    for (const c of dayCommits.slice(0, 10)) {
      const msg = (c.commit?.message || '').split('\n')[0];
      const author = c.commit?.author?.name || c.commit?.committer?.name || 'unknown';
      const time = formatDate(c.commit?.committer?.date || c.commit?.author?.date);
      console.log(`    \x1b[90m${time}\x1b[39m  \x1b[33m${author}\x1b[39m  ${msg}`);
    }
    if (dayCommits.length > 10) {
      console.log(`    \x1b[90m... and ${dayCommits.length - 10} more commits\x1b[39m`);
    }
    console.log();
  }
  console.log(`  ✨  ${commits.length} commit${commits.length === 1 ? '' : 's'} in the last 7 days.\n`);
}

async function cmdSetup() {
  console.log('\n  ⚙️  whatsnew setup\n');
  const config = await loadConfig();

  const username = await askQuestion('  GitHub username: ');
  if (!username) {
    console.log('  Aborted.\n');
    return;
  }

  console.log('  \x1b[90mGitHub token (optional — needed for private repos, higher rate limits):\x1b[39m');
  console.log('  \x1b[90mCreate one at https://github.com/settings/tokens (no scopes needed for public repos)\x1b[39m');
  const token = await askQuestion('  Token (leave blank to skip): ');

  config.username = username;
  if (token) config.token = token;

  await saveConfig(config);
  console.log(`\n  ✅  Saved configuration to ${CONFIG_PATH}\n`);
}

async function cmdConfig() {
  const config = await loadConfig();
  if (config.username) {
    console.log(`\n  Configuration at ${CONFIG_PATH}:`);
    console.log(`    Username: ${config.username}`);
    console.log(`    Token:    ${config.token ? '******** (set)' : '(not set)'}\n`);
  } else {
    console.log('\n  No configuration found. Run \x1b[1mwhatsnew setup\x1b[22m to get started.\n');
  }
}

function cmdHelp() {
  console.log(`
  \x1b[1mwhatsnew\x1b[22m — What's new in your GitHub repos

  \x1b[1mUSAGE\x1b[22m

    whatsnew today           Show today's commits across all your repos
    whatsnew repo <name>     Show recent activity (last 7 days) for a repo
    whatsnew setup            Configure your GitHub username and token
    whatsnew config           Show current configuration
    whatsnew help             Show this help message

  \x1b[1mEXAMPLES\x1b[22m

    whatsnew today
    whatsnew repo facebook/react
    whatsnew repo my-project

  \x1b[1mNOTES\x1b[22m

    • Use \x1b[1mwhatsnew setup\x1b[22m to set your GitHub username first.
    • For private repos or higher rate limits, provide a GitHub personal access token.
    • Token is stored locally at ~/.whatsnewrc.
`);
}

// ── Main entry point ───────────────────────────────────────────────────────────

export async function run(args) {
  const [command, ...rest] = args;

  if (!command || command === 'help' || command === '--help' || command === '-h') {
    cmdHelp();
    return;
  }

  if (command === 'setup') {
    await cmdSetup();
    return;
  }

  if (command === 'config') {
    await cmdConfig();
    return;
  }

  // Commands that need config
  const config = await loadConfig();

  if (!config.username) {
    console.log('\n  \x1b[31mNo GitHub username configured.\x1b[39m Run \x1b[1mwhatsnew setup\x1b[22m first.\n');
    return;
  }

  if (command === 'today') {
    await cmdToday(config.username, config.token);
  } else if (command === 'repo') {
    const repoName = rest[0];
    if (!repoName) {
      console.log('\n  Usage: whatsnew repo <name>\n');
      return;
    }
    await cmdRepo(repoName, config.username, config.token);
  } else {
    console.log(`\n  Unknown command: "${command}". Run \x1b[1mwhatsnew help\x1b[22m for usage.\n`);
  }
}
