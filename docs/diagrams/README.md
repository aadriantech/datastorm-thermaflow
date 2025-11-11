# ThermaFlow System Diagrams

This directory contains comprehensive system diagrams created using [Eraser.io](https://docs.eraser.io/docs/what-is-eraser) syntax.

## 📁 Diagram Files

### System Architecture

- **`system-overview.eraser`** - High-level system architecture showing main components and data flow
- **`component-hierarchy.eraser`** - Svelte component structure with state management and props
- **`data-model.eraser`** - Complete TypeScript type definitions and relationships

### Sequence Diagrams

- **`sequence-file-upload.eraser`** - File upload and location scanning flow
- **`sequence-single-calculation.eraser`** - Single location temperature calculation process
- **`sequence-batch-processing.eraser`** - Batch processing (all locations) with cache optimization

### Flowcharts

- **`flowchart-worker-pool.eraser`** - Worker pool management and lifecycle
- **`flowchart-lru-cache.eraser`** - LRU cache operations and eviction strategy
- **`flowchart-csv-processing.eraser`** - CSV processing algorithm with accumulator pattern
- **`flowchart-validation-pipeline.eraser`** - Input validation stages and error handling

### Performance

- **`performance-optimization.eraser`** - Performance optimization strategies and impact

## 🚀 How to View

### Option 1: Eraser.io Web App (Recommended)

1. Visit [app.eraser.io](https://app.eraser.io)
2. Create a free account (if needed)
3. Click "Import" or "New Diagram"
4. Copy and paste the contents of any `.eraser` file
5. The diagram will render automatically

### Option 2: Eraser.io VS Code Extension

1. Install the [Eraser extension](https://marketplace.visualstudio.com/items?itemName=eraser.eraser-vscode) in VS Code
2. Open any `.eraser` file in this directory
3. The extension will render the diagram in the editor

### Option 3: Raw Text

All diagrams are plain text and can be read directly in any text editor, though they're designed to be rendered visually.

## 📊 Diagram Types Used

### Sequence Diagrams
Show the flow of interactions between components over time. Perfect for understanding:
- User interactions
- Asynchronous operations
- Worker communication
- Cache lookups

### Flowcharts
Show decision logic and process flows. Great for understanding:
- Algorithms
- Validation logic
- Control flow
- State transitions

### Architecture Diagrams
Show system structure and relationships. Ideal for:
- Component hierarchy
- Data flow
- System boundaries
- Dependencies

### Entity Relationship Diagrams (ERD)
Show data models and relationships. Useful for:
- Type definitions
- Data structures
- Object relationships
- Schema understanding

## 🎯 Quick Reference

### Understanding the Main Flow

1. Start with **`system-overview.eraser`** to get the big picture
2. Follow with **`sequence-file-upload.eraser`** to see the initial user flow
3. Read **`sequence-single-calculation.eraser`** to understand the core algorithm
4. Review **`flowchart-csv-processing.eraser`** for implementation details

### Understanding Performance

1. Start with **`performance-optimization.eraser`** for the strategy overview
2. Deep dive into **`flowchart-worker-pool.eraser`** for worker management
3. Review **`flowchart-lru-cache.eraser`** for caching strategy
4. Check **`sequence-batch-processing.eraser`** to see optimizations in action

### Understanding the Codebase

1. Begin with **`component-hierarchy.eraser`** for UI structure
2. Review **`data-model.eraser`** for type definitions
3. Study **`flowchart-validation-pipeline.eraser`** for input handling
4. Read **`sequence-single-calculation.eraser`** for business logic

## 🔗 Related Documentation

- [Architecture Overview](../ARCHITECTURE.md) - Written documentation of system architecture
- [API Reference](../API.md) - Detailed API documentation
- [Performance Guide](../PERFORMANCE.md) - Performance testing and optimization
- [Integration Guide](../INTEGRATION.md) - How to integrate with other systems

## 💡 Diagram Conventions

### Icons
- `[icon: user]` - End user
- `[icon: browser]` - Browser/client
- `[icon: server]` - Worker/background process
- `[icon: database]` - Cache/storage
- `[icon: file]` - File input
- `[icon: package]` - External library

### Colors & States
- **Green boxes** - Success paths
- **Red boxes** - Error paths
- **Yellow boxes** - Warning states
- **Blue boxes** - Processing states
- **Gray boxes** - Inactive/disabled

### Annotations
- `note right of X` - Additional context
- `alt` blocks - Alternative paths
- `loop` blocks - Iterative processes
- `opt` blocks - Optional flows

## 🛠️ Editing Diagrams

To modify these diagrams:

1. Copy the content of the `.eraser` file
2. Paste into [Eraser.io editor](https://app.eraser.io)
3. Make your changes visually
4. Export the updated syntax
5. Save back to the `.eraser` file

Alternatively, edit the text directly - the syntax is human-readable and follows these patterns:

```
// Comments start with //
A --> B: Description           // Connection with label
A --> B                        // Connection without label
note right of A: Text          // Add contextual note
```

## 📝 Contributing

When adding new diagrams:

1. Use the `.eraser` extension
2. Follow existing naming conventions
3. Include comprehensive notes
4. Update this README with the new diagram
5. Reference related code files with paths

## ❓ Questions?

For questions about:
- **Eraser.io syntax**: See [Eraser.io documentation](https://docs.eraser.io/docs/what-is-eraser)
- **ThermaFlow architecture**: See [ARCHITECTURE.md](../ARCHITECTURE.md)
- **Specific implementations**: Check the code files referenced in diagram notes
