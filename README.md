# CodeTrail

CodeTrail is a full-stack developer tool that parses local or remote Git repository logs to compute, visualize, and analyze commit history networks, code churn metrics, and file-level logical coupling.

### Problem it Solves
Onboarding developers and repository maintainers often lack visual insight into how code changes branch, merge, and evolve, and which files undergo high-frequency churn. Manually running multiple fragmented Git commands to profile contributor distributions, logical dependencies, and file authors is slow and complex. CodeTrail resolves this by executing a single high-speed `git log` query that parses full repository history in seconds to produce structural timeline progressions and logical coupling metrics.

### Features
* **Topological Commit Graph Visualization**:
  * Renders Git commits as nodes and parent-child relationships as directed edges using a `vis-network` canvas.
  * Filters commits in real time by programming languages (e.g., JavaScript, Python, Go) and commit intents (e.g., `fix`, `feat`, `refactor`, `docs`, `chore`, `other`).
  * Features drag-to-pan, scroll-to-zoom, and mouse-hover details for nodes.
  * Shows complete metadata (author, date, parents, modified files, and lines added/deleted) in a sliding side offcanvas panel.
* **Hotspots & Recommendation Engine ("Where Should I Start?")**:
  * Identifies the top 3 high-priority files for onboarding developers by calculating:
    $$\text{Starting Score} = \left(\frac{\text{Churn}}{\text{Max Churn}} \times 0.4\right) + \left(\frac{\text{Centrality}}{\text{Max Centrality}} \times 0.4\right) + \left(\frac{\text{Diversity}}{\text{Max Diversity}} \times 0.2\right)$$
  * Identifies logical file coupling by tracking which files are repeatedly modified together in the same commits (excluding commits containing more than 20 files to eliminate noise).
  * Lists top 10 hotspot files sorted by the total number of historical changes.
* **Interactive Timeline Playback**:
  * Animates repository growth chronologically using play, pause, and reset controls.
  * Includes a range slider to jump directly to any point in the history.
  * Renders collapsible timeline cards listing cumulative commit counts, authors, dates, and file details.
* **File Explorer & Churn Heatmaps**:
  * Indexes files with relative churn progression bars styled according to activity levels (cool blue to hot red).
  * Shows the top contributors holding domain knowledge for each file (rendered as initials with commit counts).
  * Filters files instantly using path-based text search and language filters.
* **Local and Remote Git Integration**:
  * Parses local Git directory paths directly.
  * Automatically clones remote repositories to a temporary directory (`OS_TMP_DIR/CodeTrail/`) for analysis.
* **Portable Desktop Packaging**:
  * Compiles the Express backend and React frontend into a single standalone binary using the Node `pkg` compiler.

### Tech Stack
* **Frontend**: React, `vis-network`, `vis-data`, GreenSock Animation Platform (GSAP), Lenis (smooth scrolling), Bootstrap CSS.
* **Backend**: Node.js, Express, `simple-git`, `portfinder` (for dynamic open port allocation), `open` (for automated browser launches).
* **CLI**: Commander.js, Chalk (for console coloring).
* **Packaging**: PowerShell (`build-app.ps1`), npm.

### Installation & Setup

1. **Prerequisites**:
   * Node.js (v18 or higher recommended)
   * Git CLI installed and available in the system PATH

2. **Clone and Install Dependencies**:
   ```bash
   git clone https://github.com/vedsp/GitSense.git CodeTrail
   cd CodeTrail
   npm run install-all
   ```

### Usage

#### 1. Running the Full-Stack App in Development
Start both the Express backend API and the Vite-powered React dev server concurrently:
```bash
npm run dev
```

Expected terminal output:
```text
[0] ✅ CodeTrail is ready at: http://localhost:3001
[1]   VITE v5.0.8  ready in 450 ms
[1]   ➜  Local:   http://localhost:3000/
```
Open `http://localhost:3000` in your browser.

#### 2. Running in Production Mode
Start the production server:
```bash
npm start
```

#### 3. Analyzing a Repository (Web Flow)
1. **Submit Repository**: In the input field on the Landing view, type a local directory path (e.g., `D:\Projects\my-app`) or a GitHub repository URL (e.g., `https://github.com/facebook/react`) and click **Explore**.
2. **Analysis Pipeline**:
   * The backend validates the repository by running `git rev-parse`.
   * It runs a unified command: `git -C <repoPath> log --all --pretty=format:"COMMIT:%H|%P|%an|%ae|%ai|%s" --numstat` to extract structural commits and stats.
   * Compiles the results into a single JSON file and saves it in `OS_TMP_DIR/CodeTrail-cache/<repoName>.json`.
3. **Graph Exploration**: Transition to the **Graph** tab to view the visual commit tree, search for files, and click commit nodes to inspect files changed.
4. **Dashboard Auditing**: Transition to the **Dashboard** tab to check the "Where Should I Start?" recommendations, commit frequency, and top contributors.
5. **Timeline Animation**: Navigate to the **Timeline** tab, click the **Play** button, and watch the repository commits populate in real time.
6. **Graceful Exit**: Click the **Quit Local App** button in the topbar to send a POST request to `/api/shutdown` which terminates the backend server.

#### 4. Running the CLI Interface
Run command-line analyses directly from the terminal:
```bash
cd cli
npm install
node index.js analyze D:/Projects/my-app
```

Expected terminal output:
```text
Analyzing repository at: D:/Projects/my-app
```

#### 5. Compiling the Standalone Executable
Package both the backend server and frontend static assets into a single desktop application:
```powershell
.\build-app.ps1
```

Expected terminal output:
```text
====================================
   CodeTrail Standalone App Builder   
====================================

[1/3] Building React Frontend...
vite v5.x.x building for production...
✓ built in 1.20s

[2/3] Copying Frontend to Backend...

[3/3] Packaging Executable with pkg...
targets: node18-win-x64

====================================
✅ Build Complete!
Executable generated at: d:\GitSense\CodeTrail.exe
====================================
```

### Project Structure
```text
CodeTrail/
├── backend/          # Node.js Express server handling Git analysis and repository REST API endpoints.
│   └── src/          # Source code for data extraction, graph building, timeline parsing, and mathematical calculations.
├── cli/              # Command-line interface for local terminal-based repository analysis.
├── frontend/         # Vite-powered React single page application for rich UI visuals and metrics.
│   └── src/          # React components, tab-based views, network renderers, and custom CSS stylesheets.
│       └── components/ # Reusable navigation elements like Sidebar and Topbar.
└── api/              # Placeholder subdirectory for future integrations (currently empty).
```

Each directory's detailed role:
* **`backend/`**: Serves the REST API, executes local system git commands, compiles commits data, and caches results as JSON files.
* **`backend/src/`**: Houses utility modules for logical coupling math (`insights.js`), topological formatting (`graph.js`), numstat parsing (`parser.js`), and input validation (`input.js`).
* **`cli/`**: Contains the Commander.js commands to trigger repository audits directly inside terminal consoles.
* **`frontend/`**: Manages build configuration, HTML entry points, and dependency assets for the client-side UI.
* **`frontend/src/`**: Controls UI routing, global viewport state, network graph styling, and timeline play animation loops.
* **`frontend/src/components/`**: Manages the sidebar navigation links and topbar repo metrics display.
* **`api/`**: Reserved for external API integrations and endpoints.


