# Checking Your Input Before Processing

**File**: `flowchart-validation-pipeline.eraser`
**Type**: Flowchart
**Purpose**: Understanding how ThermaFlow checks that files and locations are valid before starting work

## Overview

Imagine ordering food at a restaurant and the server immediately running to the kitchen with your order, only to return 10 minutes later saying "Sorry, we don't have that dish." Frustrating, right? ThermaFlow avoids this problem by checking everything upfront before doing any work. If your file is the wrong type or your location name is missing, you find out immediately - not after waiting 4 seconds for processing. This document explains how that quality control system works.

## The Big Picture

Before ThermaFlow processes anything, it runs your input through a series of checks - like security screening at an airport. Files get checked for type, size, and format. Location names get checked for completeness and accuracy. If something's wrong, you get a clear error message explaining exactly what needs to be fixed. If everything's good, processing begins. This "fail fast" approach saves time and prevents frustration.

## Real-World Analogy: The Restaurant Order System

Imagine a well-run restaurant with a smart server:

### Bad System (No Validation)
1. Customer: "I'd like the lobster thermidor"
2. Server: "Sure!" (writes it down, sends to kitchen)
3. Kitchen: (10 minutes of cooking)
4. Kitchen: "We don't have lobster!"
5. Server: "Sorry, we're out. What else would you like?"
6. **Result**: 10 wasted minutes, frustrated customer

### Good System (Upfront Validation)
1. Customer: "I'd like the lobster thermidor"
2. Server: (checks menu, checks inventory)
3. Server: "I'm sorry, we're out of lobster. May I suggest the salmon instead?"
4. Customer: "Yes, salmon sounds great"
5. Server: (sends order to kitchen)
6. Kitchen: (10 minutes of cooking)
7. **Result**: No wasted time, satisfied customer

ThermaFlow uses the good system - checking everything before starting work.

## File Validation: Is This File Acceptable?

When you upload a file, ThermaFlow performs several checks in a specific order (cheapest checks first).

### Check 1: Did You Actually Select a File?

**The Question**: Is there a file at all?

**What Gets Checked**: Whether you clicked "Select File" or dragged something onto the upload area

**Pass**: You provided a file

**Fail**: Nothing was selected

**Error Message**: "Please select a CSV file"

**Why This Matters**: No point checking file properties if there's no file!

**Time**: Instant (< 0.001 seconds)

### Check 2: Is It a CSV File?

**The Question**: Does the filename end with ".csv"?

**What Gets Checked**: The file extension

**Examples**:
- "data.csv" → Pass
- "report.CSV" → Pass (not case-sensitive)
- "document.xlsx" → Fail
- "image.jpg" → Fail
- "file.txt" → Fail

**Pass**: File extension is .csv

**Fail**: Any other extension

**Error Message**: "File must be a CSV (.csv extension)"

**Why This Matters**: ThermaFlow is designed specifically for CSV files. Other formats won't work and will cause errors.

**What You Should Do**: If your data is in Excel, export it as CSV first.

**Time**: Instant (< 0.001 seconds)

### Check 3: Does the File Type Look Right?

**The Question**: Does the computer think this is a text/spreadsheet file?

**What Gets Checked**: The file's MIME type (a technical label your computer assigns to files)

**Acceptable Types**:
- "text/csv" (perfect)
- "application/csv" (good)
- "text/plain" (acceptable)

**What If It Doesn't Match?**

Here's the interesting part: This check results in a WARNING, not an error. Why?

**Reason**: Sometimes operating systems mislabel perfectly valid CSV files. We don't want to reject good files because of a labeling issue.

**Warning Message**: "File type is unusual - please verify it's a valid CSV"

**What You Should Do**: If you're confident your file is CSV, proceed anyway. If unsure, double-check the file.

**Time**: Instant (< 0.001 seconds)

### Check 4: Is the File Under 500MB?

**The Question**: Is the file size within the limit?

**What Gets Checked**: The file size in bytes

**The Limit**: 500MB (524,288,000 bytes exactly)

**Pass**: File is 500MB or smaller

**Fail**: File exceeds 500MB

**Error Message**: "File exceeds 500MB limit (current size: 612 MB)"

**Why 500MB?**: This is a technical limit based on browser memory capabilities. Larger files risk crashing your browser.

**What You Should Do**:
- Split large files into smaller ones
- Filter your data export to include less data
- Use server-side tools for massive files

**Time**: Instant (< 0.001 seconds)

### Check 5: Is the File Large (Over 100MB)?

**The Question**: Should we warn about processing time?

**What Gets Checked**: File size compared to 100MB threshold

**Pass (Small File)**: Under 100MB, no warning

**Pass (Large File)**: Over 100MB, but under 500MB

**Warning Message**: "Large file (387 MB) - processing may take 10-30 seconds"

**Why This Warning?**: Setting expectations. A 387MB file takes about 4 seconds to process - you should know this before clicking Calculate.

**Can You Proceed?**: Yes! This is just a heads-up, not a blocker.

**Typical Times**:
- 100MB: ~1 second
- 200MB: ~2 seconds
- 300MB: ~3 seconds
- 400MB: ~5 seconds
- 500MB: ~6 seconds

**Time**: Instant (< 0.001 seconds)

### File Validation Complete

**Three Possible Outcomes**:

1. **All Clear**: File is perfect, no errors, no warnings → Calculate button enabled
2. **Warnings Only**: File is acceptable but you should know about potential issues → Calculate button enabled with warning shown
3. **Errors**: File has problems that must be fixed → Calculate button disabled, clear error message shown

## Location Validation: Is This Location ID Valid?

After uploading a valid file, you need to enter or select a location ID. This also gets validated.

### Check 1: Did You Enter Anything?

**The Question**: Is the location field empty?

**What Gets Checked**: Whether there's any text in the location input field (after removing spaces)

**Examples**:
- "CRL" → Pass
- "Indian Bay D-IBS" → Pass
- "" (empty) → Fail
- "   " (just spaces) → Fail

**Fail**: Empty or whitespace only

**Error Message**: "Please enter or select a location ID"

**Why This Matters**: Can't search for nothing!

**Time**: Instant (< 0.001 seconds)

### Check 2: Removing Extra Spaces

**Not Actually a Check**: This is cleanup

**What Happens**: Any spaces at the beginning or end get removed

**Examples**:
- " CRL " → "CRL"
- "  Indian Bay D-IBS  " → "Indian Bay D-IBS"
- "OL" → "OL" (no change needed)

**Why**: Users often accidentally add spaces. This forgives that mistake.

**Time**: Instant (< 0.001 seconds)

### Check 3: Is It Reasonable Length?

**The Question**: Is the location ID under 200 characters?

**What Gets Checked**: Length of the cleaned-up location name

**The Limit**: 200 characters

**Why 200?**: Most location IDs are 5-30 characters. 200 is generous enough for any legitimate location while preventing accidentally pasting in entire paragraphs.

**Pass**: 200 characters or less

**Fail**: Over 200 characters

**Error Message**: "Location ID too long (max 200 characters, current: 347)"

**What You Should Do**: Check that you didn't accidentally paste something else into the field

**Time**: Instant (< 0.001 seconds)

### Check 4: Is It In the Scanned List? (Optional)

**The Question**: If we scanned the file for locations, is this one in the list?

**When This Check Runs**: Only if the file was scanned and locations were discovered

**What Gets Checked**: Exact match against scanned location IDs

**Example Scanned List**: ["CRL", "Indian Bay D-IBS", "OL", "WL"]

**Scenarios**:

**Exact Match**: You entered "CRL" and it's in the list → Pass silently

**No Match**: You entered "indian bay d-ibs" (lowercase) but list has "Indian Bay D-IBS" → Warning

**Why Warning, Not Error?**: You might know the location exists even though the scan didn't find it (perhaps it has no temperature data). Manual entry should be allowed.

**Warning Message**: "Location ID not found in scan results - please verify spelling"

**What You Should Do**:
- Double-check your spelling
- Make sure capitalization matches
- Or proceed anyway if you're confident

**Can You Proceed?**: Yes! This is a helpful hint, not a blocker.

**Time**: Instant (< 0.001 seconds)

### Location Validation Complete

**Three Possible Outcomes**:

1. **All Clear**: Location is valid and found in scan (if scanned) → Calculate button enabled
2. **Warnings Only**: Location is valid but not in scan list → Calculate button enabled with warning
3. **Errors**: Location is empty or too long → Calculate button disabled, error shown

## Combined Validation: Can We Process?

Before the Calculate button becomes clickable, ThermaFlow checks:

1. ✓ Valid file uploaded
2. ✓ Valid location entered
3. ✓ Not currently processing something else

**All Three True**: Calculate button enabled, ready to go!

**Any False**: Calculate button disabled (grayed out)

## Real-Time Validation

Here's what makes ThermaFlow's validation nice: it happens in real-time as you type or select files.

### As You Upload
1. Drop a file on the upload area
2. Validation runs immediately (within milliseconds)
3. See result instantly:
   - Green checkmark: File is good
   - Red error: File has issues
   - Yellow warning: File is acceptable but noteworthy

### As You Type Location
1. Type "C"
2. Validation runs (too short, probably not done typing yet)
3. Type "R"
4. Validation runs (still not ready)
5. Type "L"
6. Validation runs: "CRL" looks good!
7. Calculate button becomes enabled

**No Submit Button Needed**: Validation happens automatically as you interact with the form.

## Error Messages: Clear and Actionable

When something's wrong, ThermaFlow tells you exactly what and how to fix it.

### Good Error Messages (What ThermaFlow Does)

**Bad**: "Error"
**Good**: "File exceeds 500MB limit (current size: 612 MB)"

**Bad**: "Invalid input"
**Good**: "Please enter or select a location ID"

**Bad**: "File type error"
**Good**: "File must be a CSV (.csv extension)"

### Error Message Components

Every error message includes:
1. **What's wrong**: "File exceeds 500MB limit"
2. **Specific details**: "current size: 612 MB"
3. **Implicit fix**: (obvious you need a smaller file)

Some also include the field name so you know exactly where the problem is.

## Warning vs. Error: What's the Difference?

### Errors (Red, Block Processing)
- File is too large (over 500MB)
- File is not CSV
- Location ID is missing
- Location ID is too long

**Action Required**: You must fix these before proceeding

**Button State**: Calculate button disabled

### Warnings (Yellow, Information Only)
- File is large (over 100MB)
- File MIME type is unusual
- Location not in scanned list

**Action Required**: None - you can proceed if you want

**Button State**: Calculate button enabled

**Purpose**: Keep you informed about potential issues

## Common Validation Scenarios

### Scenario 1: Perfect Upload
1. Select "data.csv" (150MB)
2. Validation: Pass (with large file warning)
3. Select location from dropdown: "CRL"
4. Validation: Pass
5. Calculate button: Enabled immediately
6. Click and go!

### Scenario 2: Wrong File Type
1. Select "report.xlsx"
2. Validation: **Error - "File must be a CSV"**
3. Calculate button: Disabled
4. Export Excel to CSV
5. Select "report.csv"
6. Validation: Pass
7. Calculate button: Enabled

### Scenario 3: Typo in Location
1. Upload file successfully
2. Type location: "indian bay d-ibs" (lowercase)
3. Validation: **Warning - "Not found in scan results"**
4. Calculate button: Still enabled
5. Check the dropdown - see it's "Indian Bay D-IBS" (capitalized)
6. Fix capitalization: "Indian Bay D-IBS"
7. Warning disappears

### Scenario 4: File Too Large
1. Select "massive_data.csv" (750MB)
2. Validation: **Error - "File exceeds 500MB limit (750 MB)"**
3. Calculate button: Disabled
4. Options:
   - Split file into two 375MB files
   - Filter data export to reduce size
   - Use different analysis tool
5. No way to proceed with this file in ThermaFlow

## Why Validation Matters

### Saves Time

**Without Validation**:
- Upload 600MB file
- Enter location
- Click Calculate
- Wait 6 seconds
- Get error: "File too large"
- Total wasted time: 6+ seconds plus your mental effort

**With Validation**:
- Upload 600MB file
- Instant error: "File too large"
- Fix before processing
- Total wasted time: 0 seconds

### Prevents Frustration

Clear, immediate feedback prevents the frustration of:
- Waiting for processing only to get an error
- Wondering why the Calculate button is disabled
- Not knowing how to fix a problem

### Provides Guidance

Good error messages are mini-tutorials:
- "File must be a CSV" → tells you exactly what format is needed
- "Location ID is required" → tells you what's missing
- "File exceeds 500MB limit (612 MB)" → tells you the limit and your current size

### Builds Confidence

When validation says "all clear," you know processing will work. When it shows an error, you know exactly what to fix. No guessing, no surprises.

## Related Documentation

To see validation in context:
- **File Upload**: How validation fits into uploading (`sequence-file-upload.md`)
- **Single Calculation**: Full workflow including validation (`sequence-single-calculation.md`)
- **System Overview**: Where validation lives in the architecture (`system-overview.md`)

## Summary

ThermaFlow's validation system checks your input before processing begins, providing immediate, clear feedback about any issues. Files are checked for type, size, and format. Locations are checked for completeness and accuracy. Errors block processing with clear messages, while warnings provide helpful information without stopping you.

Key benefits:
- **Immediate feedback**: Know about problems instantly, not after waiting
- **Clear messages**: Understand exactly what's wrong and how to fix it
- **Saves time**: Catch issues before wasting processing time
- **Real-time**: Validates as you type and select files
- **Smart distinctions**: Errors block you, warnings inform you

Whether you're uploading your first file or your hundredth, ThermaFlow's validation system ensures you always know exactly what's expected and where you stand.
