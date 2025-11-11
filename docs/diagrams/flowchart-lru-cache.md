# The Smart Filing Cabinet System

**File**: `flowchart-lru-cache.eraser`
**Type**: Flowchart
**Purpose**: Understanding how ThermaFlow's memory system stores and retrieves organized data

## Overview

Imagine processing a large file that takes 4 seconds to read and organize. Now imagine needing information from that same file again - would you want to spend another 4 seconds re-reading and re-organizing it? Of course not! ThermaFlow uses a smart filing cabinet system that remembers recently processed files for 30 minutes, making repeat queries nearly instant. This document explains how that filing cabinet works and why it's so effective.

## The Big Picture

ThermaFlow's filing cabinet (technically called an LRU cache, but filing cabinet is more intuitive) stores organized versions of your data files in memory. When you upload and process a file, ThermaFlow doesn't just give you the answer and forget everything - it keeps a highly organized version stored away. If you ask about another location from that same file, ThermaFlow can answer instantly without re-reading the file.

The "LRU" part means "Least Recently Used" - if the filing cabinet gets full, ThermaFlow automatically removes the oldest, least-used files to make room for new ones.

## Real-World Analogy: The Research Librarian

Imagine a research library where people frequently ask questions from the same encyclopedia set.

### Without a Smart System (Inefficient)
**Every time someone asks a question**:
1. Walk to the archive room (2 minutes)
2. Find the encyclopedia on the shelf (1 minute)
3. Carry it to your desk (1 minute)
4. Look up the answer (10 seconds)
5. Walk back to archive and return it (2 minutes)
6. Repeat for every single question

**Time per question**: 6+ minutes

**Problem**: Most of the time is spent walking and retrieving, not answering

### With a Smart Filing System (Efficient)
**First time someone asks from Encyclopedia A**:
1. Walk to archive and get it (4 minutes)
2. Keep it on your desk for the rest of the day
3. Answer the question (10 seconds)

**When someone asks another question from Encyclopedia A**:
1. It's right there on your desk!
2. Answer immediately (10 seconds)

**Time**: 4 minutes once, then 10 seconds for all other questions

**Benefit**: 40x faster for repeat queries

That's exactly what ThermaFlow's filing cabinet does with your data files.

## How the Filing Cabinet Works

### The Cabinet Structure

**Storage Capacity**: 500MB of memory

**Why 500MB?**: This is a careful balance:
- Large enough to store most files with room to spare
- Small enough to avoid crashing your browser
- Typical modern computer has 8-16GB memory, so 500MB is only 3-6% of total

**Retention Time**: 30 minutes per file

**Organization**: Newest and most-used files kept at the front, older ones towards the back

### When You Look Something Up (Reading from the Cabinet)

Let's follow what happens when you request temperature data for a location.

#### Step 1: Check If File Is in the Cabinet

The system thinks: "Have I seen this file before?"

To answer this, it creates a unique identifier for your file based on:
- File name: "environmental_data.csv"
- File size: 387MB
- Last modified date: October 15, 2023

If all three match a file already in the cabinet, it's the same file you processed before.

**Example Identifiers**:
- "data.csv|405954048|1699564800000" (unique fingerprint)
- "export.csv|653257|1699478400000" (different fingerprint)

#### Step 2: Found It or Not?

**Scenario A: File Is in the Cabinet (Hit!)**

Great news! The system found your file in the cabinet. But before using it, one more check...

**Is It Fresh?**: The system checks when this file was last accessed. If it's been less than 30 minutes, the data is still good to use.

**What Happens Next**:
1. Pull the organized file data from the cabinet (instant)
2. Find the specific location you asked about (instant)
3. Calculate the average temperature (instant)
4. Show you the result with a lightning bolt symbol (⚡)

**Time**: About 0.1 seconds

**Why So Fast?**: No file reading needed! The data is already organized and ready.

**Scenario B: File Not in Cabinet (Miss)**

The system doesn't have this file stored. This happens when:
- First time processing this file
- File was in the cabinet but got removed (to make room for others)
- More than 30 minutes passed since last use

**What Happens Next**: The system needs to read and process the file the slow way, which takes about 4 seconds. But here's the clever part - while doing that work, it also stores the result in the filing cabinet for future use!

#### Step 3: If Found - Moving to the Front

When you use a file from the cabinet, something important happens: that file gets moved to the front.

**Why?**: This keeps frequently-used files easily accessible. If you're working with a specific data file all morning, it stays at the front of the cabinet where it's quickest to grab.

**The Movement**:
- File was at position 3 → moves to position 1
- Files at positions 1 and 2 → shift back to positions 2 and 3

**Time**: Less than 1 millisecond (instant)

**Benefit**: Your most-used files are always the quickest to access

### When You Store Something (Writing to the Cabinet)

Now let's see what happens when ThermaFlow needs to store newly organized data in the filing cabinet.

#### Step 1: Check If File Already Exists

"Is this file already in the cabinet?"

**If Yes**: Update the existing entry with new data, move it to the front, and done.

**If No**: Need to add a new entry, but first...

#### Step 2: Check Available Space

The cabinet has a 500MB limit. Before adding something new, the system checks: "Will this fit?"

**Typical File**: A 387MB CSV file becomes about 470MB of organized data when stored

**The Space Calculation**:
- Currently used: 50MB
- New file needs: 470MB
- Total would be: 520MB
- Limit is: 500MB
- Result: Need to make room!

#### Step 3: Making Room (If Needed)

When the cabinet is full (or will be after adding this file), ThermaFlow automatically cleans house.

**The Strategy**: Remove files from the back of the cabinet (the ones used least recently) until there's enough space.

**Real-World Example**:
1. Cabinet has File A (front, used yesterday), File B (back, used last week)
2. New File C needs to be stored (470MB)
3. Not enough room with File B still there
4. System removes File B (makes 470MB of space)
5. Stores File C at the front
6. File A stays (it's still relevant)

**Fairness**: Files you haven't used recently get removed first

**Automatic**: You never have to think about this

#### Step 4: Adding the New File

Once there's space, the new file data goes into the cabinet:

**What Gets Stored**:
- Temperature readings organized by location
- List of all locations found in the file
- File information (size, when processed)
- Timestamp (for the 30-minute expiration)

**Position**: At the front (most recently used)

**Memory Used**: Calculated precisely (about 470MB for a 387MB file)

#### Step 5: Setting the Timer

The file comes with a 30-minute expiration timer. After 30 minutes of not being used, the next time someone checks the cabinet, they'll see "this file is too old" and it gets removed automatically.

**Why 30 Minutes?**:
- Long enough for a typical work session
- Short enough to not waste memory on abandoned files
- Perfect for someone analyzing data from one file multiple times

## The Expiration System

### How Expiration Works

Every file in the cabinet has a timestamp showing when it was last used. When you access a file from the cabinet:

1. Check the timestamp
2. Calculate: How many minutes ago was this file last used?
3. If less than 30 minutes: Use the file and update the timestamp
4. If more than 30 minutes: Remove the file (it's stale)

**Lazy Cleanup**: ThermaFlow doesn't actively scan for expired files. It checks expiration only when you try to access a file. This saves processing power.

### Real-World Example

**9:00 AM**: Process "morning_data.csv", stored in cabinet
**9:15 AM**: Query another location from "morning_data.csv" (still fresh, instant result)
**9:45 AM**: Take a coffee break
**10:00 AM**: Try to query "morning_data.csv" again
- Last accessed: 9:15 AM
- Current time: 10:00 AM
- Elapsed: 45 minutes
- Result: File expired, gets removed
- Action: Need to process the file again (4 seconds)

**Benefit**: If you had kept working with the file every 15 minutes, it would have stayed in the cabinet all day.

## Performance in Action

Let's see the filing cabinet system in real scenarios.

### Scenario 1: Single Location Query

**Actions**:
1. Upload "data.csv"
2. Request temperature for "Station A"

**What Happens**:
- File not in cabinet (first time)
- Process file and calculate (4 seconds)
- Store organized data in cabinet for future use

**Result**: One query, 4 seconds (normal)

**Cabinet State**: File stored for next time

### Scenario 2: Multiple Locations from Same File

**Actions**:
1. Upload "data.csv"
2. Request temperature for "Station A"
3. Request temperature for "Station B"
4. Request temperature for "Station C"

**What Happens**:
- Station A: Process file (4 seconds) + store in cabinet
- Station B: Found in cabinet! (0.1 seconds) ⚡
- Station C: Found in cabinet! (0.1 seconds) ⚡

**Result**: Three queries, 4.2 seconds total

**Without Cabinet**: Would take 12 seconds (4 seconds × 3)

**Time Saved**: 7.8 seconds

### Scenario 3: Working All Morning

**Actions**:
1. 9:00 AM: Process file, analyze 3 locations (4.2 seconds)
2. 9:15 AM: Analyze 2 more locations (0.2 seconds, from cabinet)
3. 9:30 AM: Analyze 3 more locations (0.3 seconds, from cabinet)
4. 9:45 AM: Analyze 2 more locations (0.2 seconds, from cabinet)

**Total Queries**: 10 locations
**Total Time**: 4.9 seconds

**Without Cabinet**: 40 seconds

**Time Saved**: 35 seconds across your morning work

### Scenario 4: Multiple Files

**Actions**:
1. Upload "site_a_data.csv", analyze 3 locations (4.2s)
2. Upload "site_b_data.csv", analyze 3 locations (4.2s)
3. Go back to "site_a_data.csv", analyze 2 more (0.2s, still in cabinet!)

**Cabinet Contents**:
- "site_a_data.csv" (470MB, at front)
- "site_b_data.csv" (470MB, also at front)

**Total in Cabinet**: Both files stored (under 500MB limit)

**Benefit**: Can work with multiple files and all stay accessible

## Why This System Is Brilliant

### The 8x Speed Improvement

For multi-location analysis:
- **Without cabinet**: Each location = 4 seconds
- **With cabinet**: First location = 4 seconds, rest = 0.1 seconds each

For 10 locations:
- Without: 40 seconds
- With: 5 seconds
- **Improvement**: 8 times faster!

### Smart Memory Management

**Conservative Limit**: 500MB prevents browser crashes while providing ample space

**Automatic Eviction**: Removes old files without user intervention

**Efficient Storage**: Keeps exactly what's needed, nothing more

### The LRU (Least Recently Used) Advantage

Files you use frequently stay accessible. Files you haven't touched in a while get removed to make room. This naturally optimizes for your actual work patterns.

**Example**:
- Working on Project A data all morning: Stays in cabinet
- Looked at Project B data once last week: Gets removed when space is needed
- Fair and efficient!

### Transparent Operation

**You See It Working**:
- Lightning bolt (⚡) shows when results came from the cabinet
- Processing time (0.1s vs 4s) confirms the speedup
- No configuration needed - just works

## What This Means For You

### Faster Workflows

Analyzing multiple locations from one file becomes practical instead of tedious. What would take minutes now takes seconds.

### Predictable Performance

- First query from a file: 4 seconds (expected)
- Repeat queries within 30 minutes: 0.1 seconds (nearly instant)
- After 30 minutes: Back to 4 seconds (file expired)

Consistent, understandable behavior.

### No Manual Management

You never think about the filing cabinet. It:
- Stores files automatically when processed
- Retrieves them automatically when needed
- Removes old ones automatically when space is needed
- Expires them automatically after 30 minutes

Zero effort required.

### Memory Safety

The 500MB limit ensures ThermaFlow never causes browser crashes from excessive memory use, even with very large files.

## Related Documentation

To see the filing cabinet in context:
- **Single Calculation**: How the cabinet speeds up calculations (`sequence-single-calculation.md`)
- **Batch Processing**: Cabinet's role in multi-location analysis (`sequence-batch-processing.md`)
- **System Overview**: How the cabinet fits in the architecture (`system-overview.md`)

## Summary

ThermaFlow's filing cabinet system is a smart memory that makes repeat queries 40 times faster by storing organized versions of recently processed files. With a 500MB capacity, 30-minute retention, and automatic management of what to keep and what to remove, it delivers dramatic performance improvements without requiring any user configuration.

Key benefits:
- **8x faster**: Multi-location analysis happens in seconds, not minutes
- **Automatic**: Stores, retrieves, and cleans up without user intervention
- **Smart eviction**: Keeps your most-used files accessible
- **Safe limits**: 500MB cap prevents memory issues
- **Transparent**: Lightning bolts show when you're benefiting

Whether you're analyzing one location or comparing temperatures across an entire monitoring network, the filing cabinet system ensures your second, third, and tenth queries are as fast as possible.
