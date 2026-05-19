const express = require('express');
const cors = require('cors');
const path = require('path');
const portfinder = require('portfinder');
const { resolveInput, validateRepo } = require('./input');
const { buildRepoJSON, saveRepoJSON, loadRepoJSON } = require('./parser');
const { buildGraph } = require('./graph');
const { computeInsights } = require('./insights');
const { generateSummary } = require('./summary');
const { buildTimeline } = require('./timeline');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static frontend files (when compiled with pkg, the files are in public)
app.use(express.static(path.join(__dirname, '..', 'public')));

function getParam(req, key) {
    return req.query[key] || req.body?.[key];
}

app.post('/api/repo/load', async (req, res) => {
    try {
        const input = getParam(req, 'path');
        if (!input) throw new Error('path is required');
        const repoPath = resolveInput(input);
        validateRepo(repoPath);
        res.json({ success: true, path: repoPath });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.post('/api/repo/parse', async (req, res) => {
    try {
        const input = getParam(req, 'path');
        if (!input) throw new Error('path is required');
        const repoPath = resolveInput(input);
        validateRepo(repoPath);
        const data = buildRepoJSON(repoPath);
        const saved = saveRepoJSON(data);
        res.json({ success: true, repoName: data.repoName, cachedAt: saved });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/repo/graph', async (req, res) => {
    try {
        const name = getParam(req, 'name');
        if (!name) throw new Error('name is required');
        const data = loadRepoJSON(name);
        const graph = buildGraph(data.commits);
        res.json(graph);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/repo/insights', async (req, res) => {
    try {
        const name = getParam(req, 'name');
        if (!name) throw new Error('name is required');
        const data = loadRepoJSON(name);
        const insights = computeInsights(data.commits);
        res.json(insights);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/repo/summary', async (req, res) => {
    try {
        const name = getParam(req, 'name');
        if (!name) throw new Error('name is required');
        const data = loadRepoJSON(name);
        const summary = generateSummary(data.commits, data.repoName);
        res.json(summary);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

app.get('/api/repo/timeline', async (req, res) => {
    try {
        const name = getParam(req, 'name');
        if (!name) throw new Error('name is required');
        const data = loadRepoJSON(name);
        const timeline = buildTimeline(data.commits);
        res.json(timeline);
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

// Shutdown endpoint for graceful local exit
app.post('/api/shutdown', (req, res) => {
    console.log("Shutting down CodeTrail local server...");
    res.json({ success: true });
    setTimeout(() => process.exit(0), 1000);
});

// Start Server with dynamic port
portfinder.basePort = parseInt(process.env.PORT) || 3001;
portfinder.getPort((err, port) => {
    if (err) {
        console.error("Could not find an open port:", err);
        process.exit(1);
    }

    app.listen(port, async () => {
        const url = `http://localhost:${port}`;
        console.log(`\n\n✅ CodeTrail is ready at: ${url}\n`);

        // Auto-open browser via open module, mainly when running as packaged executable
        if (process.pkg || process.env.AUTO_OPEN) {
            try {
                const open = (await import('open')).default;
                console.log(`🌐 Opening browser automatically...`);
                await open(url);
            } catch (e) {
                console.log(`💡 Please manually open ${url} in your browser.`);
            }
        } else {
            console.log(`💡 Please manually open ${url} in your browser.`);
        }
    });
});