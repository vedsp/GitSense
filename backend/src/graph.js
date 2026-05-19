const { detectIntent } = require('./insights');

function buildGraph(commits) {
    const allLanguages = new Set();
    const intents = new Set();
    
    const LANG_MAP = {
        'js': 'javascript', 'jsx': 'javascript', 'ts': 'typescript', 'tsx': 'typescript',
        'py': 'python', 'go': 'go', 'rs': 'rust', 'java': 'java', 'cpp': 'c++', 'cc': 'c++', 'c': 'c',
        'rb': 'ruby', 'php': 'php', 'cs': 'c#', 'sh': 'shell', 'bat': 'batch', 'ps1': 'powershell',
        'html': 'html', 'css': 'css', 'scss': 'css', 'less': 'css', 'json': 'json', 'yml': 'yaml', 'yaml': 'yaml',
        'md': 'markdown', 'sql': 'sql', 'dockerfile': 'docker', 'docker': 'docker'
    };

    const nodes = commits.map(commit => {
        const languages = new Set();
        for (const file of commit.files || []) {
            const ext = file.path.includes('.') ? file.path.split('.').pop().toLowerCase() : null;
            if (ext) {
                const lang = LANG_MAP[ext] || ext;
                languages.add(lang);
                allLanguages.add(lang);
            }
        }
        
        const intent = detectIntent(commit.message);
        intents.add(intent);

        return {
            id: commit.hash,
            label: commit.hash.slice(0, 7),
            author: commit.author,
            date: commit.date,
            message: commit.message,
            languages: Array.from(languages),
            intent
        };
    });

    const edges = [];
    for (const commit of commits) {
        for (const parent of commit.parents) {
            edges.push({ from: parent, to: commit.hash });
        }
    }

    return { 
        nodes, 
        edges, 
        allLanguages: Array.from(allLanguages).sort(),
        allIntents: Array.from(intents).sort()
    };
}


function getCommitDetail(commits, hash) {
    const commit = commits.find(c => c.hash === hash);
    if (!commit) throw new Error(`Commit not found: ${hash}`);
    return commit;
}

module.exports = { buildGraph, getCommitDetail };