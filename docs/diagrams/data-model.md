# Data Model: What Information ThermaFlow Tracks

**File**: `data-model.eraser`
**Type**: Entity Relationship Diagram
**Purpose**: Understanding the different types of information ThermaFlow manages

## Overview

Think of ThermaFlow's data model like a series of organized filing systems. Just as an office uses different types of forms and folders for different purposes, ThermaFlow uses different information structures to handle data at various stages of processing. This document explains what information is tracked and why, using everyday analogies instead of technical jargon.

## The Information Journey

When you upload a file and request temperature analysis, the data goes through several transformations - like raw ingredients becoming a finished meal. Let's follow this journey.

## Raw Data: What Comes In

### Your CSV File
This is the starting point - the environmental monitoring data you upload. Think of it as a spreadsheet with rows and columns.

**What's in Each Row**:
- **Characteristic Name**: What's being measured (temperature, pH, oxygen, etc.)
- **Result Value**: The measurement (like "8.3 deg C")
- **Monitoring Location**: Where it was measured ("Indian Bay D-IBS")
- **Date and Time**: When it was measured
- Plus other details about the sample

**Real-World Example**:
Imagine each row is like a scientist's notebook entry recording one measurement at one location at one time.

## Filtered Data: What Gets Extracted

### Temperature Readings
From all the rows in your file, ThermaFlow extracts only the temperature measurements for the location you're interested in.

**What's Kept**:
- The temperature value (converted from "8.3 deg C" to just the number 8.3)
- The location ID

**What's Discarded**:
- pH measurements, oxygen levels, and other characteristics
- Temperature readings from other locations
- Rows with missing or invalid data

**Why This Matters**: By focusing only on what you need, the system works faster and uses less memory.

**Analogy**: It's like sorting through a mixed filing cabinet and pulling out only the temperature reports for your specific monitoring station.

## Analysis Results: What You Get

### Processing Result
This is what you see on screen after analysis - the final answer to your question.

**What It Includes**:
- **Average Temperature**: The mean of all temperature readings (e.g., "8.43°C")
- **Record Count**: How many temperature measurements were found (e.g., "4 readings")
- **Processing Time**: How long the calculation took (e.g., "4.2 seconds")
- **File Size**: Size of the file analyzed (e.g., "387 MB")
- **Location ID**: Which monitoring station this is for
- **Source Indicator**: Whether this came from the filing cabinet (instant) or was freshly calculated

**Why This Matters**: These details help you understand not just the result, but also the confidence level (more readings = more reliable) and whether the analysis was quick because it used cached data.

**Real-World Example**: Like a lab report that shows not only the test result but also how many samples were tested and when the analysis was performed.

## Location Discovery: Finding What's Available

### Scan Result
When you first upload a file, ThermaFlow scans it to find all monitoring locations present.

**What It Includes**:
- **Location List**: All unique location IDs found (e.g., ["CRL", "OL", "WL"])
- **Location Count**: How many unique locations (e.g., 3)
- **Scan Time**: How long the scan took
- **File Size**: Size of the scanned file

**Why This Matters**: This populates the dropdown menu, making it easy for you to select locations without typing or guessing names.

**Analogy**: Like creating an index at the front of a book so you can quickly find chapters without reading through everything.

## The Filing Cabinet: Stored For Quick Retrieval

### Indexed File Data
When ThermaFlow processes a file for the first time, it creates a complete index and stores it in the filing cabinet (cache). This is the "secret sauce" that makes subsequent queries so fast.

**What's Stored**:
A complete breakdown of temperature data organized by location - imagine separate folders for each monitoring station, each containing all its temperature readings.

**Structure**:
- One master folder containing all locations
- Each location has its own subfolder
- Each subfolder contains all temperature readings for that location
- Plus summary information (total readings, how long indexing took, etc.)

**Memory Usage**: About 470MB for a 387MB file
**Retention**: Kept for 30 minutes, then automatically removed
**Benefit**: Makes additional queries 40 times faster

**Why This Matters**: By spending 4 seconds to build a complete index once, all subsequent location queries take only 0.1 seconds. If you're analyzing 10 locations, this saves you 36 seconds.

**Analogy**: Like organizing a library once (time-consuming) so you can find any book instantly later (very fast).

## Validation Information: Keeping Data Clean

### File Validation Results
Before accepting a file, ThermaFlow checks if it's valid.

**What's Checked**:
- Is it a CSV file?
- Is it under 500MB?
- Does it look legitimate?

**Three Possible Outcomes**:
1. **Valid**: File is accepted, processing can begin
2. **Valid with Warnings**: File is accepted but you get helpful notices (e.g., "This is a large file")
3. **Invalid**: File is rejected with a clear explanation of what's wrong

**Why This Matters**: Prevents wasted time processing invalid files and gives you immediate, helpful feedback.

### Location Validation Results
Before processing a location ID, ThermaFlow checks if it's valid.

**What's Checked**:
- Is something actually entered?
- Is it a reasonable length?
- If locations were scanned, is this one in the list?

**Three Possible Outcomes**:
1. **Valid**: Location is accepted, calculation proceeds
2. **Valid with Warnings**: Accepted but you get a notice (e.g., "Not in scan results - verify spelling")
3. **Invalid**: Rejected with explanation (e.g., "Location ID is required")

## Error Information: When Things Go Wrong

### Error Details
If something goes wrong, you get specific information to help fix the problem.

**What an Error Includes**:
- **Message**: Clear explanation in plain English
- **Field**: Which input had the problem (file or location)
- **Code**: A standardized error identifier (for technical staff if needed)

**Common Examples**:
- "File exceeds 500MB limit" - Your file is too large
- "Location ID is required" - You need to enter or select a location
- "File must be a CSV" - You uploaded the wrong file type

**Why This Matters**: Instead of generic "Error" messages, you get specific guidance on how to fix the issue.

## How Information Transforms

Let's follow the complete journey of data through ThermaFlow:

### Stage 1: Upload
**Form**: Raw CSV file on your computer
**Content**: Thousands of mixed environmental readings
**Action**: You drag and drop or select the file

### Stage 2: Validation
**Form**: Validation result
**Content**: Confirmation that file is acceptable (or explanation if not)
**Action**: System checks file automatically

### Stage 3: Scanning
**Form**: Scan result with location list
**Content**: All unique location IDs found in the file
**Action**: System reads through file to discover locations

### Stage 4: Location Selection
**Form**: Location ID (text)
**Content**: The monitoring station you want to analyze
**Action**: You select from dropdown or type manually

### Stage 5: Processing Check
**Form**: Cache lookup
**Content**: Has this file been analyzed before?
**Action**: System checks the filing cabinet

### Stage 6A: If Already Processed (Cache Hit)
**Form**: Indexed file data from filing cabinet
**Content**: Pre-organized temperature data by location
**Action**: System retrieves stored data
**Speed**: 0.1 seconds

### Stage 6B: If New File (Cache Miss)
**Form**: Fresh processing
**Content**: System reads through entire file
**Action**: Extract temperatures, build complete index
**Speed**: 4 seconds
**Bonus**: Complete index stored in filing cabinet for future use

### Stage 7: Calculation
**Form**: Processing result
**Content**: Average temperature with supporting details
**Action**: Mathematical calculation from temperature readings

### Stage 8: Display
**Form**: Visual results on screen
**Content**: Formatted, easy-to-read summary
**Action**: You see and can act on the results

## Memory Estimates

Understanding what uses memory helps explain why ThermaFlow is efficient:

**During Processing** (Without Filing Cabinet):
- Raw file being read: 0 MB (streamed, not stored)
- Temporary calculations: < 1 MB
- System overhead: ~50 MB
- **Total**: About 50 MB

**With Filing Cabinet Active** (After First Query):
- Indexed data for 387MB file: ~470 MB
- System overhead: ~50 MB
- **Total**: About 520 MB

**Why The Difference**: The filing cabinet trades memory for speed. It's an optional optimization - if you only need one location, you use minimal memory. If you need multiple locations, you trade some memory for much faster results.

## Real-World Analogies

### The Raw CSV File
Like a library's acquisition department receiving a box of mixed books and papers - everything is there, but nothing is organized yet.

### Temperature Readings
Like pulling out just the science books from that mixed box - you've filtered to only what you need.

### Processing Result
Like the librarian's summary report: "We found 4 books on this topic, average publication year 2020, cataloging took 4 seconds."

### Indexed File Data
Like the library's complete card catalog - takes time to create, but makes finding specific books instant afterward.

### Validation Results
Like a bouncer checking IDs at the door - catches problems before they waste everyone's time.

### Error Information
Like a helpful security guard who doesn't just say "No entry," but rather explains "You need to show your ID to enter."

## Why This Structure Matters

### For Users
- **Fast Results**: Smart caching means repeat queries are nearly instant
- **Clear Feedback**: Know exactly what's happening and why
- **Helpful Errors**: Problems explained in plain language
- **Confidence**: See how many readings were used for each average

### For Your Organization
- **Efficient Processing**: Only extracts and stores what's needed
- **Scalable**: Handles large files without proportional memory growth
- **Transparent**: Complete visibility into what's being tracked
- **Reliable**: Well-defined data structures prevent errors

### For Data Integrity
- **Validation**: Bad data caught before processing
- **Traceability**: Every result includes source information
- **Consistency**: Same data structure throughout the system
- **Safety**: Limits prevent memory issues

## Common Questions

**Q: Why does ThermaFlow store an index if I only need one location?**
A: Because analyzing multiple locations is common. By investing 4 seconds to build a complete index once, all subsequent queries are 40 times faster. If you're analyzing 10 locations, you save 36 seconds.

**Q: What happens to the data when I close the browser?**
A: All data is cleared - both the indexed data and your results. This is intentional for privacy. Each session starts fresh.

**Q: Can I see the raw data that was processed?**
A: The raw data isn't stored (to save memory), but you can see key details: the file name, size, how many readings were found, and what the average was. If you need the raw data, you still have your original CSV file.

**Q: Why show the processing time?**
A: Transparency. You can see whether a result came from the filing cabinet (0.1 seconds = cached) or was freshly calculated (4 seconds = new). This helps you understand system performance.

**Q: What's the difference between an error and a warning?**
A: Errors block processing - you must fix them before continuing. Warnings inform you of potential issues but let you proceed anyway. For example, "File is large" is a warning, while "File exceeds 500MB" is an error.

## Related Documentation

- **System Overview**: See how these data structures flow through the system (`system-overview.md`)
- **Component Hierarchy**: How the UI displays this information (`component-hierarchy.md`)
- **Processing Sequences**: Step-by-step flows showing data transformations

## Summary

ThermaFlow's data model is designed around a simple principle: track only what's needed, organize it efficiently, and present it clearly.

The journey from raw CSV file to final results involves several transformations:
1. Raw file → Validated file
2. Mixed data → Filtered temperature readings
3. Readings → Organized index (stored for reuse)
4. Index → Calculated averages
5. Calculations → Formatted results

Each transformation serves a purpose: validation ensures quality, filtering reduces noise, indexing enables speed, calculation provides answers, and formatting aids understanding.

The filing cabinet system (cache) is the key optimization: spend a little time once to build a complete index, then enjoy dramatically faster queries for all subsequent locations from the same file. This makes ThermaFlow practical for real-world environmental monitoring workflows where analyzing multiple locations is common.
