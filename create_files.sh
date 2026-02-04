#!/bin/bash

# Create all README and placeholder files
cat > package.json << 'PACKAGEJSON'
{
  "name": "@hedral/viewer-v2",
  "version": "2.0.0",
  "description": "Hedral Viewer v2 - React + Three.js 3D building model viewer with ECS architecture",
  "main": "./dist/hedral-viewer.esm.js",
  "types": "./dist/hedral-viewer.d.ts",
  "files": ["dist"],
  "scripts": {
    "dev": "vite",
    "build": "vite build && tsc --emitDeclarationOnly",
    "build:nuget": "npm run build && nuget pack nuget/HedralViewer.nuspec",
    "test": "vitest",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "three": "^0.160.0",
    "@react-three/fiber": "^8.15.0",
    "@react-three/drei": "^9.92.0",
    "zustand": "^4.4.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.0",
    "@types/react-dom": "^18.2.0",
    "@types/three": "^0.160.0",
    "@typescript-eslint/eslint-plugin": "^6.0.0",
    "@typescript-eslint/parser": "^6.0.0",
    "@vitejs/plugin-react": "^4.2.0",
    "typescript": "^5.3.0",
    "vite": "^5.0.0",
    "vite-plugin-dts": "^3.7.0",
    "vitest": "^1.1.0"
  },
  "keywords": ["hedral", "viewer", "3d", "threejs", "react", "ecs", "bim"],
  "author": "Hedral",
  "license": "PROPRIETARY"
}
PACKAGEJSON

cat > tsconfig.json << 'TSCONFIG'
{
  "compilerOptions": {
    "target": "ES2020",
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "baseUrl": ".",
    "paths": {
      "@/*": ["src/*"]
    },
    "declaration": true,
    "outDir": "./dist"
  },
  "include": ["src"]
}
TSCONFIG

cat > .gitignore << 'GITIGNORE'
node_modules/
dist/
*.nupkg
.env
*.log
.DS_Store
.vscode/
.idea/
GITIGNORE

cat > README.md << 'READMEMD'
# Hedral Viewer v2

High-performance React + Three.js 3D building model viewer with ECS architecture.

## Quick Start

\`\`\`bash
npm install
npm run dev
\`\`\`

## Documentation

See `/docs/architecture/project-layout.md` for complete project structure.
READMEMD

echo "Root files created"
