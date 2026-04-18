function generateSummary(commits, repoName) {
    const extCount = {};
    const dirCount = {};
    const uniqueFiles = new Set();
    const projectFiles = new Set();

    for (const commit of commits) {
        for (const file of commit.files || []) {
            uniqueFiles.add(file.path);

            const ext = file.path.includes('.') ? file.path.split('.').pop().toLowerCase() : null;
            if (ext) extCount[ext] = (extCount[ext] || 0) + 1;

            const rootDir = file.path.split('/')[0];
            if (rootDir) dirCount[rootDir] = (dirCount[rootDir] || 0) + 1;

            const basename = file.path.split('/').pop();
            projectFiles.add(basename);
        }
    }

    const detectedLanguages = Object.entries(extCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([ext]) => ext);

    const activeDirectories = Object.entries(dirCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([dir]) => dir);

    let projectType = 'unknown';
    if (projectFiles.has('package.json')) projectType = 'node';
    else if (projectFiles.has('requirements.txt')) projectType = 'python';
    else if (projectFiles.has('pom.xml')) projectType = 'java';
    else if ([...uniqueFiles].some(f => f.endsWith('.go'))) projectType = 'go';

    return {
        repoName,
        detectedLanguages,
        activeDirectories,
        projectType,
        totalUniqueFiles: uniqueFiles.size
    };
}

module.exports = { generateSummary };