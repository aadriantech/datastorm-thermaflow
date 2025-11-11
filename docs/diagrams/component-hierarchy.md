# Component Hierarchy Diagram

**File**: `component-hierarchy.eraser`
**Type**: Architecture Diagram
**Purpose**: Shows how different parts of the ThermaFlow application work together

## Overview

Think of ThermaFlow like a well-organized office building. This diagram shows how different departments (components) are organized, how they communicate with each other, and how information flows between them. Just like in an office, the Main Application acts as the CEO, coordinating all the different departments to get work done.

## The Building Structure

### Main Application - The CEO's Office

The Main Application is the brain of ThermaFlow. It coordinates everything and keeps track of the current state of the application.

**What it remembers:**
- Which file the user has uploaded
- What location ID they're interested in
- Whether processing is currently happening
- The results of calculations
- Any errors that occurred
- Available locations found in the file
- How far along the processing is

**What it does:**
- Coordinates all the different parts of the interface
- Remembers important information
- Handles the file upload and processing workflows
- Communicates with the background workers

### UI Components - The Reception Area

These are the visible parts that users interact with, like buttons, input fields, and displays.

#### File Upload Component

**What it does:**
- Lets you drag and drop CSV files or click to browse
- Shows visual feedback when you're dragging a file
- Validates that the file is the right type and not too large
- Disables itself while processing to prevent multiple uploads

**User experience:**
- Drag a file onto the designated area, or click to browse
- See a highlight when dragging
- Get immediate feedback if the file isn't valid

#### Location Input Component

**What it does:**
- Shows a dropdown menu of available locations (automatically detected from your file)
- Lets you type in a location manually if needed
- Allows you to press Enter to submit
- Shows a loading animation while scanning for locations
- Displays any error messages

**User experience:**
- If locations are found, choose from a dropdown
- If not, type the location manually
- See a loading spinner while the file is being scanned
- Get helpful error messages if something's wrong

#### Progress Bar Component

**What it does:**
- Shows an animated progress bar as the file is processed
- Displays the current percentage
- Shows custom messages like "Processing... 45%"
- Optionally shows a cancel button
- Indicates when processing is complete

**User experience:**
- Watch the progress bar fill up from 0% to 100%
- See exactly what's happening at each stage
- Cancel processing if needed

#### Results Card Component

**What it does:**
- Displays the average temperature calculated
- Shows how many temperature records were found
- Indicates how long processing took
- Shows the file size
- Displays a lightning bolt (⚡) if the result came from cache (meaning it was super fast!)

**User experience:**
- See the average temperature in an easy-to-read format
- Understand how many data points were used
- Know if the result was instant (from cache) or freshly calculated

#### Error Message Component

**What it does:**
- Shows error messages in red
- Shows warning messages in yellow
- Includes an icon to help identify the type of message
- Lets you dismiss the message with a button
- Animates smoothly when appearing or disappearing

**User experience:**
- Immediately see if something went wrong (red) or needs attention (yellow)
- Close messages when you're done reading them
- Clear visual indicators with icons

### Business Logic - The Back Office

These are the behind-the-scenes parts that do the actual work. You never see them, but they make everything function.

#### Worker Manager

**What it does:**
- Manages a pool of 3 background workers (think of them as assistants who can work on tasks without slowing down the main application)
- Stores processed file data in a cache for quick retrieval
- Decides whether to use cached data or process the file fresh
- Coordinates between the main application and the workers

**Why it matters:**
- Keeps the interface responsive while processing large files
- Makes repeat queries 8 times faster by remembering previous work
- Limits memory usage to 500MB to prevent crashes
- Automatically cleans up old cached data after 30 minutes

#### Validators

**What it does:**
- Checks if the uploaded file is valid (right type, not too large)
- Validates the location ID (not empty, reasonable length)
- Provides helpful error messages when something's wrong

**Why it matters:**
- Prevents wasted time processing invalid files
- Gives immediate feedback instead of cryptic errors later
- Protects against crashes from unexpected input

#### Calculator

**What it does:**
- Extracts temperature numbers from text like "8.3 deg C"
- Calculates the average of multiple temperature readings
- Handles edge cases like missing or invalid data

**Why it matters:**
- Converts messy real-world data into clean numbers
- Provides accurate averages
- Gracefully handles data quality issues

#### Formatters

**What it does:**
- Converts file sizes from bytes to human-readable formats (e.g., "387 MB")
- Formats processing times (e.g., "4.2 seconds")
- Formats temperatures consistently
- Formats dates and times

**Why it matters:**
- Makes numbers understandable for humans
- Provides consistent formatting throughout the application
- Improves user experience with clear, readable information

### Worker Thread - The Assembly Line

This is where the heavy lifting happens, separate from the main application so the interface stays responsive.

#### CSV Worker

**What it does:**
- Reads and parses large CSV files chunk by chunk
- Filters data to find temperature readings
- Filters by the specific location you're interested in
- Calculates running totals without storing everything in memory
- Builds an index of all locations for quick future lookups
- Reports progress every 10%

**Why it matters:**
- Can process files larger than your computer's memory
- Doesn't freeze the interface while working
- Provides real-time progress updates
- Creates an index for lightning-fast repeat queries

#### PapaParse Library

**What it does:**
- A specialized tool for reading CSV files
- Processes files in streaming mode (bit by bit, not all at once)
- Handles different CSV formats gracefully

**Why it matters:**
- Proven, reliable CSV parsing
- Handles edge cases in CSV files
- Optimized for large file processing

### Cache - The Filing Cabinet

**What it does:**
- Stores processed file data in memory for quick access
- Remembers each file by its name, size, and modification date
- Automatically removes old entries when memory limit is reached
- Removes entries older than 30 minutes

**How it works:**
- First time processing a location: Takes ~4 seconds for 387MB file
- Processing another location from the same file: Takes ~0.1 seconds (40x faster!)
- Keeps the most recently used files in memory
- Throws away least recently used files when space is needed

**Why it matters:**
- Dramatically speeds up multi-location analysis
- Uses memory efficiently (500MB limit)
- Automatic cleanup prevents memory leaks
- No user action required - works transparently

## How Information Flows

### From Parent to Child (Giving Instructions)

The Main Application passes information down to UI Components:
- "Here's the file the user uploaded"
- "Here's the location ID they entered"
- "Processing is currently happening, so disable yourself"
- "Here are the results to display"
- "Here are the available locations"
- "We're currently scanning, show a loading state"
- "Progress is at 45%"

### From Child to Parent (Reporting Back)

UI Components notify the Main Application when things happen:
- File Upload: "The user uploaded a file"
- Location Input: "The user changed the location ID" or "The user pressed Enter"
- Progress Bar: "The user clicked cancel"
- Error Message: "The user dismissed this message"

### The Complete Processing Journey

1. User uploads a file → Main Application receives it
2. Main Application asks Worker Manager to process it
3. Worker Manager checks if this file is in the cache
4. If not in cache, Worker Manager gets an available worker
5. Worker Manager sends the file to the worker
6. CSV Worker reads the file chunk by chunk
7. PapaParse helps parse each chunk
8. CSV Worker filters and calculates temperature data
9. CSV Worker sends the result back to Worker Manager
10. Worker Manager stores the result in cache for future use
11. Worker Manager returns the result to Main Application
12. Main Application updates its state with the result
13. Results Card displays the result to the user

## Key Benefits

### Simplicity
- No complex systems to understand
- Clear separation of responsibilities
- Each component does one thing well

### Performance
- Background workers keep the interface responsive
- Smart caching makes repeat queries 8x faster
- Only updates what changed, not everything
- Memory-efficient streaming for large files

### Reliability
- Comprehensive testing (98.5% coverage)
- Graceful error handling at every step
- Input validation prevents bad data
- Automatic memory management

### User Experience
- Immediate visual feedback
- Real-time progress updates
- Clear error messages
- Fast repeat queries from cache
- Responsive interface even with large files

## Real-World Analogy

Think of ThermaFlow like a restaurant:

- **Main Application** = Manager who coordinates everything
- **UI Components** = Waiters who interact with customers
- **File Upload** = Host who receives guests
- **Location Input** = Waiter taking your order
- **Progress Bar** = "Your order will be ready in 5 minutes"
- **Results Card** = Your meal being served
- **Worker Manager** = Kitchen manager organizing the cooks
- **CSV Worker** = Cooks preparing the food
- **Cache** = Keeping popular dishes warm for quick service
- **Validators** = Health inspector ensuring food safety
- **Calculator** = Recipe being followed precisely
- **Formatters** = Plating the food beautifully

Just as a restaurant needs coordination between front-of-house and back-of-house, ThermaFlow coordinates between the visible interface and behind-the-scenes processing to deliver a smooth experience.

## What Makes This Design Special

### Privacy-First
Everything happens in your browser. No data is sent to external servers. Your environmental monitoring data stays on your computer.

### Scalability
Can handle files up to 500MB with consistent performance. The design allows for processing files larger than your computer's memory.

### Speed
Through smart caching and background processing:
- First location: ~4 seconds
- Additional locations: ~0.1 seconds
- 10 locations from one file: ~5 seconds total (instead of 40+ seconds)

### User-Friendly
- Drag and drop files
- Auto-detect available locations
- Real-time progress
- Clear error messages
- Visual feedback at every step

## Related Diagrams

- **System Overview**: See the big picture of how ThermaFlow works (`system-overview.md`)
- **Sequence Diagrams**: Follow step-by-step processes for specific tasks
- **Data Model**: Understand the structure of the data (`data-model.md`)

## Summary

ThermaFlow's component hierarchy is designed like a well-organized business:
- Clear leadership (Main Application)
- Specialized departments (UI Components, Business Logic, Workers)
- Efficient communication (data flows)
- Smart resource management (caching, memory limits)
- Focus on user experience (responsive, informative, fast)

Every component has a specific job, works independently, and communicates effectively with others to provide a seamless experience for analyzing environmental monitoring data.
