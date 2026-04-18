function computeInsights(commits) {
    const totalCommits = commits.length;

    const contributorMap = {};
    for (const commit of commits) {
        const key = commit.email;
        if (!contributorMap[key]) {
            contributorMap[key] = { name: commit.author, email: commit.email, count: 0 };
        }
        contributorMap[key].count++;
    }
    const contributors = Object.values(contributorMap).sort((a, b) => b.count - a.count);
    const mostActiveContributor = contributors[0] || null;

    const fileChangeFrequency = {};
    for (const commit of commits) {
        for (const file of commit.files || []) {
            fileChangeFrequency[file.path] = (fileChangeFrequency[file.path] || 0) + 1;
        }
    }

    const hotspots = Object.entries(fileChangeFrequency)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 10)
        .reduce((acc, [file, count]) => { acc[file] = count; return acc; }, {});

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
        mostActiveContributor,
        fileChangeFrequency,
        hotspots,
        commitsByDate,
        peakDay
    };
}

module.exports = { computeInsights };