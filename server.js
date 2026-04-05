/**
 * Memory Allocation Strategy Simulator - Backend Server
 * SDG 12: Responsible Consumption and Production
 * 
 * This server handles all memory allocation logic:
 * - First Fit, Best Fit, Worst Fit algorithms
 * - REST API for frontend communication
 * - Fragmentation and efficiency calculations
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// ========== IN-MEMORY STATE ==========
// Each simulator instance stores its own state
let simulatorState = {
  totalMemory: 0,
  blocks: [],       // { id, start, size, free, processId, processName }
  processes: [],    // { id, name, size, allocatedBlock }
  history: [],      // allocation log
  nextProcessId: 1,
  nextBlockId: 1
};

// Reset state
function resetState(totalMemory) {
  simulatorState = {
    totalMemory: totalMemory,
    blocks: [
      {
        id: 1,
        start: 0,
        size: totalMemory,
        free: true,
        processId: null,
        processName: null
      }
    ],
    processes: [],
    history: [],
    nextProcessId: 1,
    nextBlockId: 2
  };
}

// ========== ALGORITHM IMPLEMENTATIONS ==========

/**
 * First Fit: Allocate to the FIRST block that is large enough
 */
function firstFit(blocks, processSize) {
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].free && blocks[i].size >= processSize) {
      return i; // Return index of chosen block
    }
  }
  return -1; // No suitable block found
}

/**
 * Best Fit: Allocate to the SMALLEST block that is large enough
 */
function bestFit(blocks, processSize) {
  let bestIdx = -1;
  let bestSize = Infinity;
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].free && blocks[i].size >= processSize) {
      if (blocks[i].size < bestSize) {
        bestSize = blocks[i].size;
        bestIdx = i;
      }
    }
  }
  return bestIdx;
}

/**
 * Worst Fit: Allocate to the LARGEST available block
 */
function worstFit(blocks, processSize) {
  let worstIdx = -1;
  let worstSize = -1;
  for (let i = 0; i < blocks.length; i++) {
    if (blocks[i].free && blocks[i].size >= processSize) {
      if (blocks[i].size > worstSize) {
        worstSize = blocks[i].size;
        worstIdx = i;
      }
    }
  }
  return worstIdx;
}

/**
 * Perform the actual allocation: split block if needed
 */
function allocateBlock(blocks, blockIdx, process, nextBlockId) {
  const block = blocks[blockIdx];
  const remainder = block.size - process.size;

  // Mark this block as used
  block.free = false;
  block.processId = process.id;
  block.processName = process.name;
  const allocatedSize = block.size; // original full size
  block.size = process.size;        // shrink to process size

  // If there's leftover space, create a new free block
  if (remainder > 0) {
    const newBlock = {
      id: nextBlockId,
      start: block.start + process.size,
      size: remainder,
      free: true,
      processId: null,
      processName: null
    };
    blocks.splice(blockIdx + 1, 0, newBlock);
    return nextBlockId + 1;
  }
  return nextBlockId;
}

/**
 * Merge adjacent free blocks (defragmentation helper)
 */
function mergeAdjacentFreeBlocks(blocks) {
  let i = 0;
  while (i < blocks.length - 1) {
    if (blocks[i].free && blocks[i + 1].free) {
      blocks[i].size += blocks[i + 1].size;
      blocks.splice(i + 1, 1);
      // Don't increment i, check again
    } else {
      i++;
    }
  }
}

/**
 * Calculate memory metrics
 */
function calculateMetrics(blocks, totalMemory) {
  let usedMemory = 0;
  let freeMemory = 0;
  let internalFrag = 0;
  let externalFrag = 0;
  let freeBlocks = 0;
  let usedBlocks = 0;
  let largestFreeBlock = 0;

  for (const block of blocks) {
    if (block.free) {
      freeMemory += block.size;
      freeBlocks++;
      if (block.size > largestFreeBlock) largestFreeBlock = block.size;
    } else {
      usedMemory += block.size;
      usedBlocks++;
    }
  }

  // External fragmentation = free memory that can't be used due to non-contiguous holes
  // If there are multiple free blocks, some requests might fail even if total free > request
  externalFrag = freeBlocks > 1 ? (freeMemory - largestFreeBlock) : 0;

  const utilization = totalMemory > 0 ? ((usedMemory / totalMemory) * 100).toFixed(1) : 0;
  const fragPercent = totalMemory > 0 ? ((externalFrag / totalMemory) * 100).toFixed(1) : 0;

  // Sustainability Score: Higher utilization + lower fragmentation = better score
  // Scale 0-100
  const sustainScore = Math.max(0, Math.min(100,
    parseFloat(utilization) * 0.6 + (100 - parseFloat(fragPercent)) * 0.4
  )).toFixed(0);

  return {
    totalMemory,
    usedMemory,
    freeMemory,
    utilization: parseFloat(utilization),
    externalFragmentation: externalFrag,
    externalFragPercent: parseFloat(fragPercent),
    freeBlocks,
    usedBlocks,
    sustainabilityScore: parseInt(sustainScore)
  };
}

// ========== REST API ROUTES ==========

// GET: Current state
app.get('/api/state', (req, res) => {
  const metrics = calculateMetrics(simulatorState.blocks, simulatorState.totalMemory);
  res.json({ ...simulatorState, metrics });
});

// POST: Initialize memory
app.post('/api/init', (req, res) => {
  const { totalMemory } = req.body;
  if (!totalMemory || totalMemory <= 0 || totalMemory > 10000) {
    return res.status(400).json({ error: 'Total memory must be between 1 and 10000 KB' });
  }
  resetState(parseInt(totalMemory));
  const metrics = calculateMetrics(simulatorState.blocks, simulatorState.totalMemory);
  res.json({
    success: true,
    message: `Memory initialized: ${totalMemory} KB`,
    state: { ...simulatorState, metrics }
  });
});

// POST: Allocate a process
app.post('/api/allocate', (req, res) => {
  const { processName, processSize, algorithm } = req.body;

  // Validate inputs
  if (!processName || processName.trim() === '') {
    return res.status(400).json({ error: 'Process name is required' });
  }
  if (!processSize || processSize <= 0) {
    return res.status(400).json({ error: 'Process size must be a positive number' });
  }
  if (simulatorState.totalMemory === 0) {
    return res.status(400).json({ error: 'Please initialize memory first' });
  }
  if (processSize > simulatorState.totalMemory) {
    return res.status(400).json({ error: 'Process size exceeds total memory' });
  }

  const validAlgorithms = ['firstFit', 'bestFit', 'worstFit'];
  if (!validAlgorithms.includes(algorithm)) {
    return res.status(400).json({ error: 'Invalid algorithm. Choose: firstFit, bestFit, worstFit' });
  }

  // Deep copy blocks to avoid mutation issues
  const blocks = JSON.parse(JSON.stringify(simulatorState.blocks));

  // Run selected algorithm
  let blockIdx = -1;
  if (algorithm === 'firstFit') blockIdx = firstFit(blocks, parseInt(processSize));
  else if (algorithm === 'bestFit') blockIdx = bestFit(blocks, parseInt(processSize));
  else if (algorithm === 'worstFit') blockIdx = worstFit(blocks, parseInt(processSize));

  if (blockIdx === -1) {
    // Log failed attempt
    simulatorState.history.unshift({
      timestamp: new Date().toLocaleTimeString(),
      action: 'FAILED',
      details: `Cannot allocate P${simulatorState.nextProcessId} (${processName}, ${processSize}KB) - Insufficient memory`,
      algorithm
    });
    return res.status(400).json({
      error: `No suitable block found for ${processSize} KB using ${algorithm}`,
      state: { ...simulatorState, metrics: calculateMetrics(simulatorState.blocks, simulatorState.totalMemory) }
    });
  }

  // Create process
  const process = {
    id: simulatorState.nextProcessId,
    name: processName.trim(),
    size: parseInt(processSize),
    algorithm
  };

  // Allocate
  simulatorState.nextBlockId = allocateBlock(blocks, blockIdx, process, simulatorState.nextBlockId);
  simulatorState.blocks = blocks;
  simulatorState.processes.push({ ...process, allocatedBlock: blocks[blockIdx].id });
  simulatorState.nextProcessId++;

  // Log success
  simulatorState.history.unshift({
    timestamp: new Date().toLocaleTimeString(),
    action: 'ALLOCATED',
    details: `${process.name} (${process.size}KB) → Block at ${blocks[blockIdx].start}KB [${algorithm}]`,
    algorithm,
    processId: process.id
  });

  const metrics = calculateMetrics(simulatorState.blocks, simulatorState.totalMemory);
  res.json({
    success: true,
    message: `${processName} allocated successfully`,
    process,
    state: { ...simulatorState, metrics }
  });
});

// POST: Deallocate a process
app.post('/api/deallocate', (req, res) => {
  const { processId } = req.body;

  const procIdx = simulatorState.processes.findIndex(p => p.id === parseInt(processId));
  if (procIdx === -1) {
    return res.status(400).json({ error: 'Process not found' });
  }

  const process = simulatorState.processes[procIdx];

  // Find the block with this processId and free it
  const block = simulatorState.blocks.find(b => b.processId === process.id);
  if (block) {
    block.free = true;
    block.processId = null;
    block.processName = null;
  }

  // Remove from processes list
  simulatorState.processes.splice(procIdx, 1);

  // Merge adjacent free blocks
  mergeAdjacentFreeBlocks(simulatorState.blocks);

  // Log
  simulatorState.history.unshift({
    timestamp: new Date().toLocaleTimeString(),
    action: 'DEALLOCATED',
    details: `${process.name} (${process.size}KB) freed`,
    processId: process.id
  });

  const metrics = calculateMetrics(simulatorState.blocks, simulatorState.totalMemory);
  res.json({
    success: true,
    message: `${process.name} deallocated`,
    state: { ...simulatorState, metrics }
  });
});

// POST: Compare all three algorithms
app.post('/api/compare', (req, res) => {
  const { totalMemory, processList } = req.body;

  if (!totalMemory || !processList || processList.length === 0) {
    return res.status(400).json({ error: 'Total memory and process list are required' });
  }

  const algorithms = ['firstFit', 'bestFit', 'worstFit'];
  const results = {};

  for (const algo of algorithms) {
    // Fresh state for each algorithm
    let blocks = [{ id: 1, start: 0, size: parseInt(totalMemory), free: true, processId: null, processName: null }];
    let nextBlockId = 2;
    let allocated = 0;
    let failed = 0;

    for (const proc of processList) {
      const size = parseInt(proc.size);
      let blockIdx = -1;
      if (algo === 'firstFit') blockIdx = firstFit(blocks, size);
      else if (algo === 'bestFit') blockIdx = bestFit(blocks, size);
      else if (algo === 'worstFit') blockIdx = worstFit(blocks, size);

      if (blockIdx !== -1) {
        nextBlockId = allocateBlock(blocks, blockIdx, { id: allocated + 1, name: proc.name, size }, nextBlockId);
        allocated++;
      } else {
        failed++;
      }
    }

    const metrics = calculateMetrics(blocks, parseInt(totalMemory));
    results[algo] = {
      blocks: JSON.parse(JSON.stringify(blocks)),
      metrics,
      allocated,
      failed
    };
  }

  // Determine best algorithm
  const scores = Object.entries(results).map(([algo, data]) => ({
    algo,
    score: data.metrics.sustainabilityScore
  }));
  scores.sort((a, b) => b.score - a.score);
  const winner = scores[0].algo;

  res.json({ results, winner, comparison: scores });
});

// POST: Reset everything
app.post('/api/reset', (req, res) => {
  const totalMemory = simulatorState.totalMemory;
  resetState(totalMemory);
  res.json({ success: true, message: 'Simulator reset', state: simulatorState });
});

// GET: Export history as text
app.get('/api/export', (req, res) => {
  const metrics = calculateMetrics(simulatorState.blocks, simulatorState.totalMemory);
  let report = `MEMORY ALLOCATION SIMULATOR - REPORT\n`;
  report += `Generated: ${new Date().toLocaleString()}\n`;
  report += `========================================\n\n`;
  report += `MEMORY CONFIGURATION:\n`;
  report += `  Total Memory: ${simulatorState.totalMemory} KB\n`;
  report += `  Used Memory: ${metrics.usedMemory} KB\n`;
  report += `  Free Memory: ${metrics.freeMemory} KB\n`;
  report += `  Utilization: ${metrics.utilization}%\n`;
  report += `  External Fragmentation: ${metrics.externalFragPercent}%\n`;
  report += `  Sustainability Score: ${metrics.sustainabilityScore}/100\n\n`;
  report += `CURRENT PROCESSES:\n`;
  if (simulatorState.processes.length === 0) {
    report += `  No processes allocated\n`;
  } else {
    simulatorState.processes.forEach(p => {
      report += `  P${p.id}: ${p.name} - ${p.size}KB [${p.algorithm}]\n`;
    });
  }
  report += `\nALLOCATION HISTORY:\n`;
  simulatorState.history.forEach(h => {
    report += `  [${h.timestamp}] ${h.action}: ${h.details}\n`;
  });
  report += `\nSDG 12 INSIGHT:\n`;
  if (metrics.sustainabilityScore >= 80) {
    report += `  Excellent resource utilization! Memory is being used responsibly.\n`;
  } else if (metrics.sustainabilityScore >= 50) {
    report += `  Moderate efficiency. Consider Best Fit to reduce fragmentation.\n`;
  } else {
    report += `  High fragmentation detected. Switch to Best Fit for better resource use.\n`;
  }

  res.setHeader('Content-Type', 'text/plain');
  res.setHeader('Content-Disposition', 'attachment; filename=memory-report.txt');
  res.send(report);
});

// Serve index.html
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`\n🚀 Memory Allocation Simulator running at http://localhost:${PORT}`);
  console.log(`📊 SDG 12: Responsible Consumption & Production`);
  console.log(`\nPress Ctrl+C to stop the server\n`);
});
