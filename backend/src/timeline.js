function buildTimeline(commits) {
    const sorted = [...commits].sort((a, b) => new Date(a.date) - new Date(b.date));

    return sorted.map((commit, index) => ({
        index,
        hash: commit.hash,
        date: commit.date,
        author: commit.author,
        message: commit.message,
        filesChanged: (commit.files || []).length,
        cumulativeCommits: index + 1
    }));
}

function getFrame(frames, index) {
    const frame = frames[index];
    if (!frame) throw new Error(`Frame not found at index: ${index}`);
    return frame;
}

module.exports = { buildTimeline, getFrame };