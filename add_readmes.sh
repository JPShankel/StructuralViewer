#!/bin/bash

# Add README files to all major directories
declare -A readmes

readmes["src/components/README.md"]="# Components
React UI components for the Hedral Viewer"

readmes["src/core/README.md"]="# Core
Engine-agnostic logic layer"

readmes["src/runtime/README.md"]="# Runtime
Three.js runtime implementation"

readmes["src/visualizers/README.md"]="# Visualizers
ECS to Three.js object generators"

readmes["src/hooks/README.md"]="# Hooks
React hooks for viewer state"

readmes["src/contexts/README.md"]="# Contexts
React contexts for global state"

readmes["src/types/README.md"]="# Types
TypeScript type definitions"

readmes["docs/README.md"]="# Documentation
See project-layout.md for complete architecture"

readmes["examples/standalone/README.md"]="# Standalone Example
Simple standalone viewer usage"

readmes["examples/embedded/README.md"]="# Embedded Examples
.NET integration examples"

readmes["tests/README.md"]="# Tests
Test suite for Hedral Viewer v2"

for file in "${!readmes[@]}"; do
  echo "${readmes[$file]}" > "$file"
done

echo "README files created"
