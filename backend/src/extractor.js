const { execSync } = require('child_process');

/**
 * Extract all commits from a git repository.
 * Runs: git -C <path> log --all --pretty=format:"%H|%P|%an|%ae|%ad|%s" --date=iso --numstat
 * @param {string} repoPath - Absolute path to the git repository
 * @returns {Array<{hash: string, parents: string[], author: string, email: string, date: string, message: string, files: Array<{path: string, added: number, removed: number}>}>}
 */
function extractCommits(repoPath) {
  const raw = execSync(
    `git -C "${repoPath}" log --all --pretty=format:"%H|%P|%an|%ae|%ad|%s" --date=iso --numstat`,
    { encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 }
  );

  const commits = [];
  const blocks = raw.trim().split(/\n(?=[a-f0-9]{40}\|)/);

  for (const block of blocks) {
    if (!block.trim()) continue;

    const lines = block.split('\n');
    const header = lines[0];
    const parts = header.split('|');

    if (parts.length < 6) continue;

    const [hash, parentStr, author, email, date, ...messageParts] = parts;
    const message = messageParts.join('|'); // rejoin in case the subject contained '|'
    const parents = parentStr.trim() ? parentStr.trim().split(' ') : [];

    const files = [];
    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const match = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
      if (match) {
        files.push({
          added: match[1] === '-' ? 0 : parseInt(match[1], 10),
          removed: match[2] === '-' ? 0 : parseInt(match[2], 10),
          path: match[3],
        });
      }
    }

    commits.push({ hash, parents, author, email, date, message, files });
  }

  return commits;
}

/**
 * Extract all branches (local and remote) from a git repository.
 * Runs: git -C <path> branch -a
 * @param {string} repoPath - Absolute path to the git repository
 * @returns {string[]} Array of branch names
 */
function extractBranches(repoPath) {
  const raw = execSync(
    `git -C "${repoPath}" branch -a`,
    { encoding: 'utf-8' }
  );

  return raw
    .split('\n')
    .map((line) => line.replace(/^\*?\s+/, '').trim())
    .filter((line) => line && !line.includes('->'));
}

module.exports = { extractCommits, extractBranches };
