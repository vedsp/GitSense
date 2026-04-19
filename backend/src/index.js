const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const portfinder = require('portfinder');
const { buildRepoJSON, saveRepoJSON, loadRepoJSON, clearRepoJSON } = require('./parser');
const { buildGraph } = require('./graph');
const { computeInsights } = require('./insights');
const { generateSummary } = require('./summary');
const { buildTimeline } = require('./timeline');
const { clearRepoClone, resolveInput, validateRepo } = require('./input');

const app = express();
app.use(cors());
app.use(express.json());

// Serve static frontend files (when compiled with pkg, the files are in public)
app.use(express.static(path.join(__dirname, '..', 'public')));

function getParam(req, key) {
    return req.query[key] || req.body?.[key];
}

app.post('/api/repo/clear', async (req, res) => {
    try {
        const input = getParam(req, 'path');
        const name = getParam(req, 'name');
        if (!name) throw new Error('name is required');

        // 1. Delete JSON cache
        clearRepoJSON(name);

        // 2. If it was a cloned repo, delete the folder
        if (input) {
            const repoPath = resolveInput(input);
            clearRepoClone(repoPath);
        }

        res.json({ success: true });
    } catch (err) {
        res.status(400).json({ error: err.message });
    }
});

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

// Download endpoints
app.get('/api/download/desktop', (req, res) => {
    // If packaged, process.execPath is the executable itself.
    // In dev, we look for GitSense.exe in the root.
    const exePath = process.pkg ? process.execPath : path.join(__dirname, '..', '..', 'GitSense.exe');
    
    if (fs.existsSync(exePath)) {
        res.download(exePath, 'GitSense.exe');
    } else {
        res.status(404).json({ error: "GitSense.exe not found. Please run the build script first." });
    }
});

app.get('/api/download/mobile', (req, res) => {
    // Placeholder for React Native app
    // In a real scenario, this might serve an .apk or redirect to a store
    res.status(404).json({ 
        error: "Mobile app download not yet available.",
        message: "We are currently finalizing the React Native version of GitSense."
    });
});

// Shutdown endpoint for graceful local exit
app.post('/api/shutdown', (req, res) => {
    console.log("Shutting down GitSense local server...");
    res.json({ success: true });
    setTimeout(() => process.exit(0), 1000);
});

// Start Server with dynamic port
if (!process.env.VERCEL) {
    portfinder.basePort = parseInt(process.env.PORT) || 3001;
    portfinder.getPort((err, port) => {
        if (err) {
            console.error("Could not find an open port:", err);
            process.exit(1);
        }
        
        app.listen(port, async () => {
            const url = `http://localhost:${port}`;
            console.log(`\n\n✅ GitSense is ready at: ${url}\n`);
            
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
}

module.exports = app;