function detectIntent(message) {
    const msg = message.toLowerCase();
    if (/\b(fix|bug|issue|patch|closes|fixes|fixed)\b|fix:/i.test(msg)) return 'fix';
    if (/\b(feat|feature|add|new|implement|implemented)\b|feat:/i.test(msg)) return 'feat';
    if (/\b(refactor|cleanup|polish|optimize|refactored)\b|refactor:/i.test(msg)) return 'refactor';
    if (/\b(docs|readme|style|comment)\b|docs:|style:/i.test(msg)) return 'docs';
    if (/\b(chore|build|ci|test|update|pkg|deps)\b|chore:|build:|ci:|test:/i.test(msg)) return 'chore';
    return 'other';
}

function computeInsights(commits) {
    const totalCommits = commits.length;

    const contributorMap = {};
    const fileAuthorMap = {}; // { filePath: { authorEmail: count } }
    const couplingMatrix = {}; // { fileA: { fileB: count } }
    const intentStats = { fix: 0, feat: 0, refactor: 0, docs: 0, chore: 0, other: 0 };

    for (const commit of commits) {
        const key = commit.email;
        if (!contributorMap[key]) {
            contributorMap[key] = { name: commit.author, email: commit.email, count: 0 };
        }
        contributorMap[key].count++;

        // Intent
        const intent = detectIntent(commit.message);
        intentStats[intent]++;

        const touchedFiles = commit.files?.map(f => f.path) || [];
        for (let i = 0; i < touchedFiles.length; i++) {
            const fileA = touchedFiles[i];
            
            // File Author Stats
            if (!fileAuthorMap[fileA]) fileAuthorMap[fileA] = {};
            fileAuthorMap[fileA][key] = (fileAuthorMap[fileA][key] || 0) + 1;

            // Logical Coupling Matrix (limit to commits with < 20 files to avoid noise/blowup)
            if (touchedFiles.length < 20) {
                if (!couplingMatrix[fileA]) couplingMatrix[fileA] = {};
                for (let j = 0; j < touchedFiles.length; j++) {
                    if (i === j) continue;
                    const fileB = touchedFiles[j];
                    couplingMatrix[fileA][fileB] = (couplingMatrix[fileA][fileB] || 0) + 1;
                }
            }
        }
    }

    const contributors = Object.values(contributorMap).sort((a, b) => b.count - a.count);
    const mostActiveContributor = contributors[0] || null;

    const LANG_MAP = {
        'js': 'javascript', 'jsx': 'javascript', 'ts': 'typescript', 'tsx': 'typescript',
        'py': 'python', 'go': 'go', 'rs': 'rust', 'java': 'java', 'cpp': 'c++', 'cc': 'c++', 'c': 'c',
        'rb': 'ruby', 'php': 'php', 'cs': 'c#', 'sh': 'shell', 'bat': 'batch', 'ps1': 'powershell',
        'html': 'html', 'css': 'css', 'scss': 'css', 'less': 'css', 'json': 'json', 'yml': 'yaml', 'yaml': 'yaml',
        'md': 'markdown', 'sql': 'sql', 'dockerfile': 'docker', 'docker': 'docker'
    };

    const fileStats = Object.entries(fileAuthorMap).map(([filePath, authors]) => {
        const churn = Object.values(authors).reduce((a, b) => a + b, 0);
        const fileContributors = Object.entries(authors)
            .map(([email, count]) => ({
                email,
                name: contributorMap[email].name,
                count
            }))
            .sort((a, b) => b.count - a.count);

        const ext = filePath.includes('.') ? filePath.split('.').pop().toLowerCase() : 'other';
        const language = LANG_MAP[ext] || ext;

        // Coupling
        const related = couplingMatrix[filePath] ? 
            Object.entries(couplingMatrix[filePath])
                .sort((a, b) => b[1] - a[1])
                .slice(0, 3)
                .map(([path, weight]) => ({ path, weight }))
            : [];

        // Score for "Where Should I Start?"
        // Formula: (Normalized Churn * 0.4) + (Centrality * 0.4) + (ContributorDiversity * 0.2)
        const centrality = Object.keys(couplingMatrix[filePath] || {}).length;
        const diversity = fileContributors.length;
        
        return {
            path: filePath,
            churn,
            contributors: fileContributors.slice(0, 3),
            language,
            related,
            centrality,
            diversity
        };
    }).sort((a, b) => b.churn - a.churn);

    // Final Starting Score Calculation
    const maxChurn = Math.max(...fileStats.map(f => f.churn), 1);
    const maxCentrality = Math.max(...fileStats.map(f => f.centrality), 1);
    const maxDiversity = Math.max(...fileStats.map(f => f.diversity), 1);

    fileStats.forEach(f => {
        f.startingScore = (
            (f.churn / maxChurn) * 0.4 +
            (f.centrality / maxCentrality) * 0.4 +
            (f.diversity / maxDiversity) * 0.2
        ).toFixed(2);
    });

    const recommendedFiles = [...fileStats]
        .sort((a, b) => b.startingScore - a.startingScore)
        .slice(0, 3);

    const hotspots = fileStats.slice(0, 10).reduce((acc, f) => {
        acc[f.path] = f.churn;
        return acc;
    }, {});

    const commitsByDate = {};
    for (const commit of commits) {
        const day = commit.date ? commit.date.slice(0, 10) : 'unknown';
        commitsByDate[day] = (commitsByDate[day] || 0) + 1;
    }

    const peakDay = Object.entries(commitsByDate)
        .sort((a, b) => b[1] - a[1])[0]?.[0] || null;

    return {
        totalCommits,
        contributors,
        recommendedFiles,
        mostActiveContributor,
        fileStats,
        hotspots,
        commitsByDate,
        intentStats,
        peakDay
    };
}

module.exports = { computeInsights, detectIntent };