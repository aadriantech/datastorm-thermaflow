# Single Location Temperature Calculation

**File**: `sequence-single-calculation.eraser`
**Type**: Sequence Diagram
**Purpose**: Step-by-step walkthrough of calculating temperature for one location

## Overview

After uploading a file and seeing available locations, you select one and click "Calculate." This document explains what happens next - how ThermaFlow quickly delivers your temperature average. The magic is in the smart caching system that makes repeat queries nearly instant.

## The Two Paths

Every calculation request follows one of two dramatically different paths:

**Fast Path** (If file was already processed): 0.1 seconds
**Standard Path** (First time processing): 4 seconds

Let's walk through both.

## Step-by-Step: Your First Calculation

### Step 1: You Select a Location and Click Calculate
From the dropdown menu, you choose a monitoring station (like "Indian Bay D-IBS") and click the Calculate button.

**What You See**: Button click, loading indicator appears

### Step 2: Quick Validation
The system double-checks your input:
- Is a location actually selected?
- Is the location name valid?
- Is everything ready to proceed?

**Result**: Either proceeds immediately or shows a helpful error message

### Step 3: Check the Filing Cabinet
Here's the critical decision point. The system asks: "Have I already processed this file?"

**How It Knows**:
- Looks at file name, size, and modification date
- Creates a unique identifier (like a fingerprint)
- Checks if that fingerprint is in the filing cabinet

**Two Outcomes**:

#### Outcome A: Found in Filing Cabinet (Fast Path)
The system thinks: "I already read this entire file and organized all the temperature data by location. Let me just look up this specific location."

**What Happens**:
1. Retrieves the organized data (instant)
2. Finds the section for your location (instant)
3. Calculates the average (instant)
4. Returns result with a lightning bolt symbol

**Total Time**: About 0.1 seconds
**Why So Fast**: No file reading needed, just simple math on pre-organized data

#### Outcome B: New File (Standard Path)
The system thinks: "I haven't seen this file before. I need to read it and organize all the temperature data."

**What Happens**: Continues to full processing (explained below)

## The Standard Path: First-Time Processing

### Step 4: Get a Background Assistant
ThermaFlow maintains a team of three background assistants (called "workers"). It assigns one to handle your request.

**Assistant Assignment**:
- If an assistant is available: Assigned immediately
- If all busy: Your request waits in line (rare)
- Usually: Instant assignment

**Why Three Assistants**: Optimal balance between performance and memory usage for most computers.

### Step 5: Read the File Section by Section
The assigned assistant begins reading through your CSV file, but here's the key: it never loads the entire file at once.

**The Reading Process**:
Think of reading a thick book chapter by chapter rather than memorizing the whole thing. The assistant:

1. Reads a section (about 1000 rows)
2. Processes that section
3. Discards it from memory
4. Moves to the next section
5. Repeats until the file is complete

**Why This Matters**: Can handle files larger than your computer's memory

### Step 6: Extract and Filter Data
As each section is read, the assistant looks for two things:
1. Is this a temperature measurement?
2. If yes, what location is it from?

**The Filtering**:
- Keeps: Temperature readings (discards pH, oxygen, etc.)
- Keeps: All locations, not just yours
- Organizes: By location in a smart filing system
- Accumulates: Sum and count for your specific location

**Why Keep All Locations**: This is the clever part! By organizing data for ALL locations now, future queries for other locations will be instant.

**Real-World Analogy**: Imagine sorting a mixed pile of receipts. Instead of finding just your department's receipts, you sort ALL receipts by department. Takes the same time now, but makes everyone else's searches instant later.

### Step 7: Progress Updates
Every 10% of the file processed, you get an update.

**What You See**:
- Progress bar: 0% → 10% → 20% → ... → 100%
- Message: "Processing... 45%"
- Consistent movement (not stuck)

**For a 387MB File**: About 10 updates over 4 seconds

### Step 8: Calculate the Average
Once all sections are read, simple math:
- Average = Sum of all temperatures / Number of readings
- Example: 33.5°C total ÷ 4 readings = 8.375°C average

### Step 9: Package the Complete Index
The assistant has now organized temperature data for EVERY location in your file, not just the one you asked about. This organized data gets packaged up.

**What's Included**:
- Temperature readings for all locations (organized by location)
- List of all locations found
- Total number of temperature readings
- Timing information

**Memory Size**: About 470MB for a 387MB file
**Why Larger**: Organized data takes more space than raw text, but enables fast lookups

### Step 10: Store in Filing Cabinet
This complete organized data gets stored in the filing cabinet for 30 minutes.

**Storage Benefits**:
- Next query for ANY location from this file: 0.1 seconds (instant)
- Multiple location analysis: 40x faster overall
- No redundant file reading

**Memory Limit**: 500MB maximum
**What Happens If Full**: Oldest data automatically removed to make room

### Step 11: Return Your Result
Finally, your result is displayed on screen.

**What You See**:
- Average temperature (e.g., "8.43°C")
- Number of readings used (e.g., "4 readings")
- Processing time (e.g., "4.2 seconds")
- File size (e.g., "387 MB")
- Source: "Freshly calculated" (not from cache)

## The Fast Path: Repeat Calculations

Now let's say you want to check another location from the same file. This is where the magic happens.

### Steps 1-3: Same as Before
You select a different location, click Calculate, validation passes, system checks filing cabinet.

### Step 4: Filing Cabinet Hit
This time: "Yes! I have this file organized already."

### Step 5: Instant Lookup
The system:
1. Opens the organized data
2. Finds the section for your new location
3. Reads the temperature readings (already filtered and ready)
4. Calculates average (simple math)

**No File Reading**: The file stays closed
**No Processing**: Data is already organized
**No Waiting**: Everything is in memory

### Step 6: Return Result
**What You See**:
- Average temperature (e.g., "7.15°C")
- Number of readings (e.g., "45 readings")
- Processing time (e.g., "0.08 seconds")
- Lightning bolt symbol indicating cache hit

**The Difference**: 4 seconds became 0.1 seconds. That's 40 times faster!

## Comparison: First vs. Repeat Query

**First Query for Any Location**:
- Read entire file: 3.5 seconds
- Organize all data: 0.5 seconds
- Calculate your location: < 0.1 seconds
- Store for later: < 0.1 seconds
- **Total**: 4 seconds

**Any Subsequent Query (Same File)**:
- Read file: 0 seconds (skipped)
- Organize data: 0 seconds (already done)
- Calculate your location: < 0.1 seconds
- **Total**: 0.1 seconds

**10 Locations from One File**:
- Without caching: 10 × 4s = 40 seconds
- With caching: 4s + (9 × 0.1s) = 4.9 seconds
- **Savings**: 35 seconds (8x faster)

## What Makes This Efficient

### The Index-Once Strategy
Process the file completely once, store the results, reuse for all future queries. Like creating a book index - takes time upfront, but makes all future lookups instant.

### Smart Memory Trade-Off
Uses more memory (470MB) to save time (35+ seconds on multi-location analysis). For modern computers with 8-16GB RAM, this is a worthwhile trade.

### Background Processing
Your browser never freezes. You can scroll, click, and navigate while calculations happen in the background.

### Predictable Performance
- First query: Always ~4 seconds for 387MB file
- Cached queries: Always ~0.1 seconds
- Linear scaling: 200MB file = ~2 seconds, 400MB file = ~4 seconds

## Common Scenarios

### Analyzing One Location
**Time**: 4 seconds
**Memory**: ~50MB during, ~470MB after (stored for future)
**Experience**: Quick enough for interactive use

### Comparing Two Locations
**Time**: 4 seconds + 0.1 seconds = 4.1 seconds
**Memory**: ~470MB
**Experience**: Second query feels instant

### Analyzing All Locations (Batch)
**Time**: 4 seconds + (N × 0.1 seconds) where N = locations
**Memory**: ~470MB
**Experience**: Dramatically faster than reprocessing each time

## Error Scenarios

### No Data Found
**Situation**: Location exists but has no temperature readings
**Result**: "Average: N/A, Count: 0 readings"
**Message**: "No temperature data found for this location"

### Location Not in File
**Situation**: You typed a location that doesn't exist
**Result**: Same as above
**Helpful Hint**: System suggests checking spelling if location wasn't in the scanned list

### Processing Interrupted
**Situation**: You cancel or close browser during processing
**Result**: Calculation stops, no result displayed, no problem
**Next Time**: Start fresh, no corruption or issues

## Real-World Analogy

Think of ThermaFlow like a research library:

**First Query (Standard Path)**:
Imagine asking the librarian for all books about penguins. There's no existing index, so they:
1. Go through every shelf in the library
2. Note down EVERY book and what it's about (not just penguins)
3. Create a complete card catalog system
4. Give you the penguin books
5. Keep the catalog for future researchers

Takes 4 seconds, but the catalog helps everyone afterward.

**Subsequent Query (Fast Path)**:
Next person asks for books about dolphins. The librarian:
1. Opens the card catalog (already created)
2. Looks under "dolphins"
3. Hands over the books immediately

Takes 0.1 seconds because the hard work was already done.

## What This Means For You

### Time Savings
One location: Same speed either way (4s)
Multiple locations: 8x faster with caching (5s vs 40s for 10 locations)

### Predictable Performance
Always know what to expect. First query takes time to build index, all others are instant.

### Transparent Operation
Lightning bolt symbol shows when results came from cache. Processing time confirms performance.

### No Manual Optimization
System handles everything automatically. You don't need to do anything special to get these benefits.

## Related Documentation

- **File Upload**: How location scanning works (`sequence-file-upload.md`)
- **Batch Processing**: Analyzing multiple locations efficiently (`sequence-batch-processing.md`)
- **Data Model**: What information is stored and why (`data-model.md`)

## Summary

Single location temperature calculation in ThermaFlow is optimized for both first-time and repeat queries. The system invests 4 seconds upfront to organize data for ALL locations, making every subsequent query from that file nearly instant.

Key benefits:
- **First query**: 4 seconds with complete file indexing
- **Repeat queries**: 0.1 seconds from intelligent caching
- **Multi-location analysis**: 8x faster through data reuse
- **Transparent**: Clear indicators show cached vs. fresh results
- **Automatic**: No user configuration needed

The filing cabinet system (cache) transforms multi-location analysis from impractical (40+ seconds) to practical (5 seconds), making ThermaFlow suitable for real environmental monitoring workflows.
