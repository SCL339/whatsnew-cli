# 🔔 whatsnew-cli — See What's New in GitHub Repos From Your Terminal

> **whatsnew (npm package): The fastest, zero-dependency CLI tool for tracking daily GitHub commits and repository activity — right from your terminal.**

[![npm version](https://img.shields.io/npm/v/whatsnew?logo=npm&logoColor=white)](https://www.npmjs.com/package/whatsnew)
[![npm downloads](https://img.shields.io/npm/dm/whatsnew?logo=npm&logoColor=white)](https://www.npmjs.com/package/whatsnew)
[![GitHub stars](https://img.shields.io/github/stars/SCL339/whatsnew-cli?style=social)](https://github.com/SCL339/whatsnew-cli)
[![License: MIT](https://img.shields.io/github/license/SCL339/whatsnew-cli)](LICENSE)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D18-brightgreen?logo=node.js&logoColor=white)](https://nodejs.org)
[![GitHub last commit](https://img.shields.io/github/last-commit/SCL339/whatsnew-cli?logo=github)](https://github.com/SCL339/whatsnew-cli/commits)

---

## 📖 What Is whatsnew?

**whatsnew** is a **Node.js CLI tool** that helps developers track what's new in their GitHub repositories. It shows today's commits across all your repos or recent activity in a specific project — without needing a database, daemon, or any external dependencies.

**Perfect for:**
- 🧑‍💻 **Developers** who want a daily digest of their GitHub activity
- 📊 **Open source maintainers** tracking contribution activity
- 🤝 **Team leads** checking team progress across repos
- 🚀 **Anyone** who manages multiple GitHub projects

---

## ✨ Features

| Feature | Description |
|---------|-------------|
| ⚡ **Zero Dependencies** | Uses only Node.js built-in `https` module — no npm install bloat |
| 🚀 **Blazing Fast** | Direct GitHub API calls with smart caching |
| 🔒 **Private Repo Support** | Works with GitHub personal access tokens (optional) |
| 📅 **Daily Activity** | See all today's commits across your repos with `whatsnew today` |
| 📁 **Per-Repo View** | Check recent activity for any repo with `whatsnew repo <name>` |
| ⚙️ **Simple Setup** | One command to configure: `whatsnew setup` |
| 📝 **Auto-Config** | Reads from `~/.whatsnewrc` for persistent settings |

---

## 🚀 Quick Install

```bash
# Install globally via npm
npm install -g whatsnew

# Or run directly without installing
npx whatsnew
```

---

## ⚙️ Setup

```bash
# Configure your GitHub username (one-time setup)
whatsnew setup
```

Optionally add a [GitHub personal access token](https://github.com/settings/tokens) for:
- Accessing private repositories
- Higher API rate limits (5000 req/hr instead of 60)
- No special scopes needed for public repos

---

## 📋 Usage Guide

```bash
# See everything you committed today
whatsnew today

# Check activity for a specific repository
whatsnew repo facebook/react

# Use shorthand for your own repos
whatsnew repo my-project

# View or change your configuration
whatsnew config

# Get help
whatsnew help
```

### Examples

```bash
$ whatsnew today
📅 Today's commits for SCL339:

  • whatsnew-cli: Fixed API pagination edge case (abc1234)
  • repo-stats-dashboard: Added dark theme support (def5678)

$ whatsnew repo SCL339/whatsnew-cli
📁 Recent activity for SCL339/whatsnew-cli (last 7 days):

  ⭐ 5 new stars
  🐛 2 issues opened
  🔀 3 pull requests merged
  💻 12 commits
```

---

## 🔧 How It Works

```mermaid
graph LR
    A[Terminal] --> B[whatsnew CLI]
    B --> C[GitHub REST API v3]
    C --> D[(~/.whatsnewrc)]
    B --> E[Terminal Output]
```

- Uses the **GitHub REST API v3** with proper `User-Agent` headers
- Configuration stored locally in `~/.whatsnewrc` (JSON format)
- Zero runtime dependencies — just pure Node.js (18+)
- Handles rate limits gracefully with clear error messages
- Token-aware authentication for private repos

---

## 📦 As a Package

Add whatsnew to your development workflow:

```bash
# Show in your daily standup
whatsnew today | grep "SCL339"

# Automate with cron
0 9 * * * /usr/local/bin/whatsnew today >> ~/daily-commits.log
```

---

## 🔗 Related Projects

| Project | Description |
|---------|-------------|
| [repo-stats-dashboard](https://github.com/SCL339/repo-stats-dashboard) | GitHub Action for interactive HTML stats dashboards |
| [SCL339 Profile](https://github.com/SCL339/SCL339) | Full-stack developer profile with live stats |

---

## 🤝 Contributing

Contributions welcome! Open an issue or PR for:
- Bug fixes
- New features (e.g., `whatsnew week`, `whatsnew team`)
- Better output formatting
- Shell completions

---

## 📄 License

MIT © [SCL339](https://github.com/SCL339)

---

<p align="center">
  <a href="https://www.npmjs.com/package/whatsnew">
    <img src="https://img.shields.io/npm/v/whatsnew?label=npm%20package&logo=npm&style=for-the-badge" />
  </a>
  <a href="https://github.com/SCL339/whatsnew-cli">
    <img src="https://img.shields.io/github/stars/SCL339/whatsnew-cli?style=for-the-badge&logo=github" />
  </a>
</p>
