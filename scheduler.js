// Optimizing Task Scheduling System
// A lightweight task scheduler for a to-do app: sorting, grouping by
// priority, overlap detection, and a rough memory estimate.

// 1. Task list ---------------------------------------------------------
// Times are stored as minutes since midnight so comparisons are O(1).
const toMinutes = (hhmm) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

const createTask = (name, start, end, priority) => ({
  name,
  start: toMinutes(start),
  end: toMinutes(end),
  priority, // "High" | "Medium" | "Low"
});

const tasks = [
  createTask("Team standup", "09:00", "09:30", "High"),
  createTask("Write report", "09:15", "11:00", "Medium"),
  createTask("Email clients", "11:00", "11:30", "Low"),
  createTask("Code review", "10:30", "12:00", "High"),
  createTask("Lunch", "12:00", "13:00", "Low"),
  createTask("Client call", "12:45", "13:30", "High"),
  createTask("Plan sprint", "14:00", "15:00", "Medium"),
];

// 2a. Sort by start time ------------------------------------------------
// Array.prototype.sort (TimSort in V8): O(n log n) time, O(n) space.
// We copy first so the original list is not mutated.
function sortByStartTime(list) {
  return [...list].sort((a, b) => a.start - b.start || a.end - b.end);
}

// 2b. Group by priority -------------------------------------------------
// One pass with a hash map (plain object): O(n) time, O(n) space.
// Lookup of a group afterwards is O(1).
function groupByPriority(list) {
  const groups = { High: [], Medium: [], Low: [] };
  for (const task of list) {
    if (!groups[task.priority]) groups[task.priority] = [];
    groups[task.priority].push(task);
  }
  return groups;
}

// 2c. Detect overlapping tasks -----------------------------------------
// Naive version compares every pair: O(n^2) time, O(1) extra space.
function findOverlapsNaive(list) {
  const pairs = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const a = list[i];
      const b = list[j];
      if (a.start < b.end && b.start < a.end) pairs.push([a.name, b.name]);
    }
  }
  return pairs;
}

// Optimized version (interval-scheduling pattern):
// sort by start, then sweep, keeping only tasks that are still "running".
// Sorting is O(n log n); the sweep is O(n + k) where k is the number of
// overlapping pairs reported. Space O(n).
function findOverlaps(list) {
  const sorted = sortByStartTime(list);
  const active = []; // tasks whose end time is after the current start
  const pairs = [];
  for (const task of sorted) {
    // drop tasks that finished before this one starts
    for (let i = active.length - 1; i >= 0; i--) {
      if (active[i].end <= task.start) active.splice(i, 1);
    }
    for (const running of active) pairs.push([running.name, task.name]);
    active.push(task);
  }
  return pairs;
}

// 4. (Optional) Memory estimate ----------------------------------------
// Rough estimate: each task object ~ object header + 3 numbers/refs +
// the characters of its name (2 bytes each in JS strings).
// O(n) time to sum name lengths, O(1) extra space.
function estimateMemory(list) {
  const OBJECT_OVERHEAD = 32; // bytes, approximate
  const NUMBER_SIZE = 8;
  const POINTER_SIZE = 8;
  let bytes = 0;
  for (const t of list) {
    bytes += OBJECT_OVERHEAD;
    bytes += NUMBER_SIZE * 2; // start, end
    bytes += POINTER_SIZE * 2; // name, priority references
    bytes += t.name.length * 2; // UTF-16 characters
  }
  return { tasks: list.length, approxBytes: bytes, approxKB: +(bytes / 1024).toFixed(2) };
}

// ---------------------------------------------------------------------
const fmt = (m) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

if (require.main === module) {
  console.log("Tasks sorted by start time:");
  for (const t of sortByStartTime(tasks)) {
    console.log(`  ${fmt(t.start)}-${fmt(t.end)}  [${t.priority}]  ${t.name}`);
  }

  console.log("\nTasks grouped by priority:");
  const groups = groupByPriority(tasks);
  for (const [priority, list] of Object.entries(groups)) {
    console.log(`  ${priority}: ${list.map((t) => t.name).join(", ")}`);
  }

  console.log("\nOverlapping tasks:");
  for (const [a, b] of findOverlaps(tasks)) console.log(`  ${a} <-> ${b}`);

  console.log("\nMemory estimate:", estimateMemory(tasks));

  // Compare naive vs optimized overlap detection on a larger input
  const big = Array.from({ length: 5000 }, (_, i) => {
    const start = Math.floor(Math.random() * 1400);
    return { name: `T${i}`, start, end: start + 1 + Math.floor(Math.random() * 20), priority: "Low" };
  });
  let t0 = process.hrtime.bigint();
  const naive = findOverlapsNaive(big).length;
  let t1 = process.hrtime.bigint();
  const fast = findOverlaps(big).length;
  let t2 = process.hrtime.bigint();
  console.log(`\n5000 random tasks: naive found ${naive} overlaps in ${Number(t1 - t0) / 1e6} ms,`);
  console.log(`                   optimized found ${fast} overlaps in ${Number(t2 - t1) / 1e6} ms`);
}

module.exports = { sortByStartTime, groupByPriority, findOverlaps, findOverlapsNaive, estimateMemory, createTask };
