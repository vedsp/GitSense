const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');

const CACHE_DIR = path.join(os.tmpdir(), 'gitsense-cache');

function extractCommits(repoPath) {
    const log = execSync(
        `git -C ${repoPath} log --all --pretty=format:"%H|%P|%an|%ae|%ai|%s" --name-status`,
        { stdio: 'pipe' }
    ).toString();

    const commits = [];
    const blocks = log.split('\n\n');

    for (const block of blocks) {
        const lines = block.trim().split('\n');
        if (!lines[0]) continue;

        const [hash, parents, author, email, date, message] = lines[0].split('|');
        const files = [];

        for (let i = 1; i < lines.length; i++) {
            const parts = lines[i].split('\t');
            if (parts.length < 2) continue;
            const status = parts[0].trim();
            const filePath = parts[1].trim();

            let added = 0, removed = 0;
            try {
                const diff = execSync(
                    `git -C ${repoPath} show --numstat ${hash} -- "${filePath}"`,
                    { stdio: 'pipe' }
                ).toString().trim().split('\n').find(l => l.includes(filePath));
                if (diff) {
                    const [a, r] = diff.split('\t');
                    added = parseInt(a) || 0;
                    removed = parseInt(r) || 0;
                }
            } catch { }

            files.push({ path: filePath, added, removed });
        }

        commits.push({
            hash: hash?.trim(),
            parents: parents?.trim() ? parents.trim().split(' ') : [],
            author: author?.trim(),
            email: email?.trim(),
            date: date?.trim(),
            message: message?.trim(),
            files
        });
    }

    return commits;
}

function extractBranches(repoPath) {
    return execSync(`git -C ${repoPath} branch -a`, { stdio: 'pipe' })
        .toString()
        .split('\n')
        .map(b => b.replace('*', '').trim())
        .filter(Boolean);
}

function buildRepoJSON(repoPath) {
    const repoName = path.basename(repoPath);
    const branches = extractBranches(repoPath);
    const commits = extractCommits(repoPath);

    return {
        repoName,
        extractedAt: new Date().toISOString(),
        branches,
        commits
    };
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