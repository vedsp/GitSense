const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const CLONE_BASE = path.join(os.tmpdir(), 'gitsense');

function resolveInput(input) {
  if (input.startsWith('https://github.com/') || input.startsWith('git@github.com:')) {
    const repoName = input.split('/').pop().replace('.git', '');
    const clonePath = path.join(CLONE_BASE, repoName);
    fs.mkdirSync(CLONE_BASE, { recursive: true });
    if (!fs.existsSync(clonePath)) {
      execSync(`git clone ${input} ${clonePath}`, { stdio: 'pipe' });
    }
    return clonePath;
  }
  return input;
}

function validateRepo(repoPath) {
  try {
    execSync(`git -C ${repoPath} rev-parse`, { stdio: 'pipe' });
  } catch {
    throw new Error(`Invalid git repository: ${repoPath}`);
  }
}

function clearRepoClone(repoPath) {
  if (repoPath.startsWith(CLONE_BASE) && fs.existsSync(repoPath)) {
    fs.rmSync(repoPath, { recursive: true, force: true });
    return true;
  }
  return false;
}

module.exports = { resolveInput, validateRepo, clearRepoClone, CLONE_BASE };