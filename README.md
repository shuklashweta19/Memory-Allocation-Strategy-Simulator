# 🧠 Memory Allocation Strategy Simulator
### SDG 12: Responsible Consumption and Production

A full-stack interactive simulator for teaching OS memory allocation algorithms — First Fit, Best Fit, and Worst Fit — with real-time visualization and SDG 12 sustainability scoring.

---

## 📁 Folder Structure

```
memory-simulator/
│
├── server.js              ← Node.js Express backend (all algorithms + REST API)
├── package.json           ← Project dependencies
│
└── public/                ← Frontend (served statically)
    ├── index.html         ← Main dashboard UI
    ├── css/
    │   └── style.css      ← Full responsive stylesheet (dark/light themes)
    └── js/
        └── app.js         ← Frontend logic, API calls, visualizations
```

---

## ⚙️ Setup & Run on Windows

### Prerequisites
- **Node.js** (v16 or higher): Download from https://nodejs.org
- A modern browser (Chrome, Edge, Firefox)

### Step 1 — Open Terminal
Press `Win + R`, type `cmd`, press Enter.
Or use **Windows Terminal** / **PowerShell**.

### Step 2 — Navigate to project folder
```cmd
cd path\to\memory-simulator
```
Example:
```cmd
cd C:\Users\YourName\Desktop\memory-simulator
```

### Step 3 — Install dependencies
```cmd
npm install
```
This installs Express and CORS (from package.json).

### Step 4 — Start the server
```cmd
npm start
```
You should see:
```
🚀 Memory Allocation Simulator running at http://localhost:3000
📊 SDG 12: Responsible Consumption & Production
```

### Step 5 — Open in browser
Open your browser and go to:
```
http://localhost:3000
```

### Step 6 — Stop the server
Press `Ctrl + C` in the terminal.

---

## 🎮 How to Use

### Basic Simulation
1. **Set Total Memory** → Enter KB value (e.g., 512) and click "Initialize Memory"
2. **Select Algorithm** → Choose First Fit, Best Fit, or Worst Fit
3. **Add Process** → Enter name and size, click "Allocate Memory"
4. **Watch the visualization** → See colored blocks fill the memory map
5. **Deallocate** → Click "Free ✕" next to any process in the table

### Quick Presets
Click `256KB`, `512KB`, or `1024KB` to instantly initialize memory.

### Demo Mode
Click **🎮 Run Demo Scenario** to:
- Open the step-by-step OS tutorial
- Auto-run a preloaded scenario (Web Server, Desktop OS, Embedded System)

### Compare Algorithms
1. Initialize memory and allocate some processes
2. Click **⚖️ Compare Algorithms**
3. Click "Run Comparison" to see all 3 algorithms side-by-side

### Export Report
Click **📄 Export Report** to download a `.txt` file with:
- Memory stats, process list, allocation history
- SDG 12 insights and recommendations

---

## 🌍 SDG 12 Integration

| Feature | Description |
|---------|-------------|
| **Sustainability Score** | 0–100 score based on utilization and fragmentation |
| **Insight Banner** | Real-time SDG 12 recommendations |
| **Algorithm Comparison** | Shows which algorithm wastes least memory |
| **Export Report** | Includes SDG 12 efficiency analysis |

**Best Fit** typically achieves the highest sustainability score by minimizing wasted space, directly paralleling SDG 12 principles of responsible resource consumption.

---

## 📊 Algorithms Explained

| Algorithm | Strategy | Speed | Fragmentation |
|-----------|----------|-------|---------------|
| First Fit | First block large enough | Fast | Medium |
| Best Fit  | Smallest fitting block | Slow | Low (internal) |
| Worst Fit | Largest available block | Medium | High |

---

## 🔌 REST API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/state` | Get current simulator state |
| POST | `/api/init` | Initialize memory `{ totalMemory }` |
| POST | `/api/allocate` | Allocate process `{ processName, processSize, algorithm }` |
| POST | `/api/deallocate` | Free process `{ processId }` |
| POST | `/api/compare` | Compare all 3 algorithms `{ totalMemory, processList }` |
| POST | `/api/reset` | Reset simulator |
| GET | `/api/export` | Download text report |

---

## 💻 Tech Stack

- **Backend**: Node.js + Express.js
- **Frontend**: Vanilla HTML + CSS + JavaScript
- **API**: RESTful JSON
- **Platform**: Windows / macOS / Linux
- **No database required** — in-memory simulation

---

## 🎓 Academic Use

This project demonstrates:
- OS memory management concepts
- Algorithm trade-offs in resource allocation
- Real-world sustainability implications (SDG 12)
- REST API design
- Frontend-backend integration
- Responsive UI design

---

*Built for Operating Systems academic mini project — SDG 12: Responsible Consumption and Production*
