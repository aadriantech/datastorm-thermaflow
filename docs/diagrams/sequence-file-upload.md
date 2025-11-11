# File Upload Process: From Selection to Ready

**File**: `sequence-file-upload.eraser`
**Type**: Sequence Diagram
**Purpose**: Step-by-step guide to what happens when you upload a file

## Overview

When you upload a CSV file to ThermaFlow, several things happen automatically behind the scenes to prepare your data for analysis. This document walks through each step of the journey from file selection to a ready-to-use dropdown menu of locations. Think of it as following a package through a sorting facility - each station has a specific job to ensure everything ends up in the right place.

## The Upload Journey

### Step 1: You Select a File
You drag a CSV file onto the upload area or click to browse for one. The system receives your file and begins its journey through the processing pipeline.

**What You See**: A highlighted drop zone or file browser dialog

**What's Happening**: Your file information (name, size, type) is captured but the file itself isn't read yet

### Step 2: Quick Validation Check
Before investing time in processing, the system performs a quick health check on your file.

**Checks Performed**:
- Is this a CSV file? (looks at the file extension)
- Is it under 500MB? (checks the file size)
- Does it appear legitimate? (verifies it's not corrupted)

**Two Possible Outcomes**:

**If Problems Found**:
- Red error message appears
- Explains exactly what's wrong
- You can select a different file
- No time wasted on invalid files

**If Everything Looks Good**:
- File is accepted
- Processing begins automatically
- Progress bar appears

**Why This Matters**: Catching problems early saves everyone time. Instead of waiting 30 seconds to discover your file is invalid, you know immediately.

### Step 3: Checking the Filing Cabinet
Here's where ThermaFlow gets smart. Before doing any work, it checks: "Have I seen this file before?"

**Filing Cabinet (Cache) Check**:
The system creates a unique identifier for your file based on:
- File name
- File size
- Last modified date

If all three match a file in the cabinet, ThermaFlow knows this exact file has been analyzed before.

**Two Paths Forward**:

**Path A: File Found in Cabinet** (Fast path - takes < 1 second):
- Retrieves pre-scanned location list
- Instantly populates dropdown menu
- Shows locations immediately
- You can start analyzing right away

**Path B: New File** (Standard path - takes 3-4 seconds):
- Proceeds to full scanning
- Reads through entire file
- Discovers all locations
- Stores results for next time

**Real-World Analogy**: Like checking if you've already organized a filing drawer before starting work. If yes, just open it. If no, organize it now so it's ready for later.

### Step 4: Full File Scanning (If Needed)
For new files, one of ThermaFlow's three background assistants begins reading through your data.

**The Scanning Process**:
Think of this like flipping through a phone book to create an index of everyone whose last name starts with each letter. The assistant:

1. Opens the file
2. Reads it section by section (not all at once)
3. Extracts every unique monitoring location ID found
4. Removes duplicates automatically
5. Sorts them alphabetically
6. Creates a clean list

**What You See**:
- Progress bar filling from 0% to 100%
- Percentage updates (0%, 10%, 20%, etc.)
- Message: "Scanning for locations..."

**Why Section-by-Section**: Even if your file is larger than your computer's available memory, this approach works because we only process small pieces at a time, never loading the whole file at once.

### Step 5: Progress Updates
Every time 10% more of the file is scanned, you get an update. This prevents the "frozen screen" problem - you always know something is happening.

**Update Frequency**: Every 10% of the file
**Updates for 387MB file**: About 10 updates over 4 seconds
**Why Not More Frequent**: Too many updates can actually slow things down. Every 10% is the sweet spot.

### Step 6: Scan Complete
Once the entire file has been read, the assistant packages up the results.

**What's Included**:
- Complete list of unique locations (e.g., ["CRL", "Indian Bay D-IBS", "OL", "WL"])
- Count of locations found (e.g., "4 locations")
- How long scanning took (e.g., "3.8 seconds")
- File size for reference

**What's NOT Included**:
The actual temperature data isn't stored yet - just the location names. This keeps memory usage low. Temperature data will be indexed when you request your first calculation.

### Step 7: Store in Filing Cabinet
The system stores this location list in its filing cabinet so if you upload the same file again tomorrow (or later today), it can skip straight to showing you the locations.

**Storage Details**:
- Kept for 30 minutes
- Automatically removed after that
- Takes up minimal space (just location names, not temperature data)

**Why 30 Minutes**: Long enough for a typical work session, short enough that you don't waste memory on files you're done with.

### Step 8: Populate Dropdown Menu
The location list appears in a dropdown menu, alphabetically sorted, ready for you to select from.

**What You See**:
- Dropdown menu becomes active
- All discovered locations listed in alphabetical order
- Clean, easy-to-read format
- Option to type manually if you prefer

**User Experience**:
- No typing required (unless you want to)
- No worrying about spelling
- No guessing what locations exist
- Visual confirmation of what's in your file

### Step 9: Ready for Analysis
With locations discovered and displayed, you're ready to select one and get temperature analysis. The hard work is done - from here, calculations are fast.

## Timeline Breakdown

Let's look at the timing for a typical large file (387MB):

**New File (Cache Miss)**:
- Step 1 (File Selection): Instant
- Step 2 (Validation): < 0.1 seconds
- Step 3 (Cache Check): < 0.01 seconds
- Step 4-7 (Full Scan & Store): 3-4 seconds
- Step 8 (Display Locations): Instant
- **Total**: About 4 seconds

**Previously Scanned File (Cache Hit)**:
- Step 1 (File Selection): Instant
- Step 2 (Validation): < 0.1 seconds
- Step 3 (Cache Retrieval): < 0.01 seconds
- Step 4-7 (Skipped): 0 seconds
- Step 8 (Display Locations): Instant
- **Total**: About 0.1 seconds

**Speedup**: 40 times faster when using cached data

## What Makes This Efficient

### Smart Memory Management
The file is read in sections, not all at once. This means:
- Can handle files larger than your computer's memory
- Consistent performance regardless of file size
- No risk of browser crashes

### Background Processing
Scanning happens in the background, which means:
- Your browser stays responsive
- You can do other things while waiting
- Progress bar updates smoothly
- Can cancel if needed

### Intelligent Caching
By storing location lists for 30 minutes:
- Re-uploading the same file is instant
- No redundant work
- Better user experience
- Minimal memory cost

## Common Scenarios

### Scenario 1: First Time Analyzing a File
**What Happens**: Full scan (4 seconds)
**User Experience**: Brief wait with progress bar
**Benefit**: Location list discovered and cached for future use

### Scenario 2: Re-analyzing Later That Day
**What Happens**: Instant retrieval (0.1 seconds)
**User Experience**: Feels immediate
**Benefit**: No waiting, instant dropdown population

### Scenario 3: Modified File
**What Happens**: Full scan (4 seconds) - system detects the file changed
**User Experience**: Same as first time
**Benefit**: Always working with current data

### Scenario 4: Large File (500MB)
**What Happens**: Full scan (5-6 seconds)
**User Experience**: Slightly longer wait, clear progress
**Benefit**: Still handles it without issues

### Scenario 5: Multiple Files
**What Happens**: Each scanned separately, up to 3 at once
**User Experience**: Can work on multiple analyses
**Benefit**: Parallel processing when possible

## Error Handling

Things can go wrong. Here's how ThermaFlow handles common issues:

### File Too Large
**Problem**: File exceeds 500MB
**Message**: "File exceeds 500MB limit (current size: 612 MB)"
**Solution**: Use a smaller file or split your data
**Why the Limit**: Browser memory constraints

### Wrong File Type
**Problem**: Not a CSV file
**Message**: "File must be a CSV (.csv extension)"
**Solution**: Export your data as CSV first
**Why**: System specifically designed for CSV format

### Corrupted File
**Problem**: File can't be read
**Message**: "Failed to parse CSV: Invalid format"
**Solution**: Check if file is corrupted, try re-exporting
**Why**: File may be damaged or not actually CSV

### No Locations Found
**Problem**: File has no temperature data
**Message**: "No locations found in file"
**Solution**: Verify file contains environmental data
**Why**: File may be empty or have wrong data structure

## Real-World Analogy

Think of the file upload process like checking in at a hotel:

1. **You Arrive** (File Selection): You present yourself at reception
2. **ID Check** (Validation): Reception verifies your booking exists
3. **Guest History** (Cache Check): They check if you've stayed before
4. **Registration** (Scanning): If new, they collect your information and preferences
5. **Records Updated** (Store in Cabinet): Your preferences saved for next visit
6. **Room Options** (Dropdown Population): They show you available rooms
7. **Ready to Go** (Analysis Ready): You have your key and room number

Just as a returning guest checks in faster than a new one, previously scanned files populate instantly while new files take a few seconds.

## What This Means For You

### Speed
- First upload: 4 seconds to scan
- Repeat uploads: 0.1 seconds (instant)
- 40x faster for files you've worked with before

### Reliability
- Files validated before processing
- Clear error messages if problems occur
- No crashes from oversized files
- Graceful handling of edge cases

### Convenience
- Automatic location discovery
- No manual entry needed (unless preferred)
- Dropdown makes selection easy
- Alphabetical sorting for quick finding

### Transparency
- Always know what's happening
- Progress bar for longer operations
- Clear timing information
- No mysterious delays

## Related Documentation

- **System Overview**: How file upload fits into the bigger picture (`system-overview.md`)
- **Single Calculation**: What happens after you select a location (`sequence-single-calculation.md`)
- **Data Model**: What information is tracked during upload (`data-model.md`)

## Summary

File upload in ThermaFlow is designed to be fast, reliable, and user-friendly. The process validates files early, uses smart caching to avoid redundant work, and provides clear progress feedback throughout.

Key features:
- **Fast validation**: Know immediately if a file is acceptable
- **Smart caching**: Previously scanned files are instant
- **Background processing**: Browser stays responsive during scanning
- **Automatic location discovery**: No manual entry required
- **Clear feedback**: Always know what's happening and why

The combination of validation, caching, and background processing means you spend less time waiting and more time analyzing your environmental monitoring data.
