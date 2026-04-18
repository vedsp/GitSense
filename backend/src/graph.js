function buildGraph(commits) {
    const nodes = commits.map(commit => ({
        id: commit.hash,
        label: commit.hash.slice(0, 7),
        author: commit.author,
        date: commit.date,
        message: commit.message
    }));

    const edges = [];
    for (const commit of commits) {
        for (const parent of commit.parents) {
            edges.push({ from: parent, to: commit.hash });
        }
    }

    return { nodes, edges };
}

function getCommitDetail(commits, hash) {
    const commit = commits.find(c => c.hash === hash);
    if (!commit) throw new Error(`Commit not found: ${hash}`);
    return commit;
}

module.exports = { buildGraph, getCommitDetail };