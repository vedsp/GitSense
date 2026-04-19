const express = require('express');
const cors = require('cors');
const { resolveInput, validateRepo } = require('./input');
const { buildRepoJSON, saveRepoJSON, loadRepoJSON } = require('./parser');
const { buildGraph } = require('./graph');
const { computeInsights } = require('./insights');
const { generateSummary } = require('./summary');
const { buildTimeline } = require('./timeline');

const app = express();
app.use(cors());
app.use(express.json());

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

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => console.log(`GitSense backend running on port ${PORT}`));