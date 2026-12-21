# Optimizing Task Scheduling System

A lightweight task scheduler for a to-do app, written in JavaScript (Node.js).

Run it with:

```
node scheduler.js
```

## Features

- **Task list**: each task has a name, a start and end time, and a priority (High, Medium or Low). Times are stored as minutes since midnight so they can be compared in O(1).
- **Sort by start time**: `sortByStartTime()`
- **Group by priority**: `groupByPriority()` uses a hash map.
- **Detect overlapping tasks**: `findOverlaps()` (optimized), with `findOverlapsNaive()` kept for comparison.
- **Memory estimate (optional)**: `estimateMemory()`

## Complexity analysis

| Function | Time | Space | Notes |
|---|---|---|---|
| `sortByStartTime` | O(n log n) | O(n) | `Array.prototype.sort` with a custom comparator; copies the list so the original isn't changed |
| `groupByPriority` | O(n) | O(n) | One pass with a hash map; each group is then found in O(1) |
| `findOverlapsNaive` | O(n²) | O(1) extra | Compares every pair of tasks |
| `findOverlaps` | O(n log n + k) | O(n) | Sorts, then sweeps while keeping only the tasks still running (k = number of overlapping pairs) |
| `estimateMemory` | O(n) | O(1) | Adds up object overhead, numbers, references and name length |

## Optimization

The first version of overlap detection compared every task with every other task, which is O(n²). The improved version follows the interval scheduling pattern. It sorts tasks by start time once, then walks through them while keeping a list of tasks that haven't ended yet. A task can only overlap with tasks in that list, so most pairs are never compared.

On 5,000 random tasks, both versions find the same overlaps, and the optimized one runs about 3× faster (31 ms vs 103 ms in my run). The gap grows as the list gets bigger.

## Sample output

```
Tasks sorted by start time:
  09:00-09:30  [High]  Team standup
  09:15-11:00  [Medium]  Write report
  10:30-12:00  [High]  Code review
  ...
Overlapping tasks:
  Team standup <-> Write report
  Write report <-> Code review
  Code review <-> Email clients
  Lunch <-> Client call
```
