const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const CACHE_DIR = path.join(os.tmpdir(), 'gitsense-cache');

/**
 * Single git log --numstat call — O(1) git processes regardless of repo size.
 * Previously ran git show --numstat per file per commit → minutes for large repos.
 * Now parses in seconds.
 */
function extractCommits(repoPath) {
    const raw = execSync(
        `git -C "${repoPath}" log --all --pretty=format:"COMMIT:%H|%P|%an|%ae|%ai|%s" --numstat`,
        { stdio: 'pipe', maxBuffer: 100 * 1024 * 1024 }
    ).toString();

    const commits = [];
    let current = null;

    for (const line of raw.split('\n')) {
        if (line.startsWith('COMMIT:')) {
            if (current) commits.push(current);
            const parts = line.slice(7).split('|');
            const [hash, parents, author, email, date, ...msgParts] = parts;
            current = {
                hash:    hash?.trim(),
                parents: parents?.trim() ? parents.trim().split(' ') : [],
                author:  author?.trim(),
                email:   email?.trim(),
                date:    date?.trim(),
                message: msgParts.join('|').trim(),
                files:   []
            };
        } else if (current && line.trim()) {
            // numstat line: "added\tremoved\tpath"
            const m = line.match(/^(\d+|-)\t(\d+|-)\t(.+)$/);
            if (m && current.files.length < 500) {  // cap at 500 files/commit
                current.files.push({
                    added:   m[1] === '-' ? 0 : parseInt(m[1], 10),
                    removed: m[2] === '-' ? 0 : parseInt(m[2], 10),
                    path:    m[3]
                });
            }
        }
    }
    if (current) commits.push(current);
    return commits;
}

function extractBranches(repoPath) {
    return execSync(`git -C "${repoPath}" branch -a`, { stdio: 'pipe' })
        .toString()
        .split('\n')
        .map(b => b.replace('*', '').trim())
        .filter(Boolean);
}

function buildRepoJSON(repoPath) {
    const repoName = path.basename(repoPath);
    const branches = extractBranches(repoPath);
    const commits  = extractCommits(repoPath);
    return { repoName, extractedAt: new Date().toISOString(), branches, commits };
}

function saveRepoJSON(data) {
    fs.mkdirSync(CACHE_DIR, { recursive: true });
    const filePath = path.join(CACHE_DIR, `${data.repoName}.json`);
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2));
    return filePath;
}

function loadRepoJSON(name) {
    const filePath = path.join(CACHE_DIR, `${name}.json`);
    if (!fs.existsSync(filePath)) throw new Error(`Cache not found: ${name}`);
    return JSON.parse(fs.readFileSync(filePath, 'utf-8'));
}

module.exports = { buildRepoJSON, saveRepoJSON, loadRepoJSON };