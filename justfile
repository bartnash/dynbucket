# Dynamic-Bucket Retirement Manager — task runner
# Install `just` from https://github.com/casey/just

set positional-arguments

# List available commands
_default:
    @just --list

# Ensure dependencies are installed
_deps:
    if [ ! -d node_modules ]; then npm install; fi

# Start the Vite dev server
dev: _deps
    npm run dev

# Production build (typecheck + vite build)
build: _deps
    npm run build

# TypeScript typecheck only
typecheck: _deps
    npm run typecheck

# Run all tests (single run)
test: _deps
    npm test

# Run tests in watch mode
test-watch: _deps
    npm run test:watch

# Run linter
lint: _deps
    npm run lint

# Fix auto-fixable lint issues
lint-fix: _deps
    npm run lint -- --fix

# Serve production build locally (test PWA behavior)
preview: _deps
    npm run preview

# Run full CI check suite: lint + typecheck + test
check: lint typecheck test

# Remove build output and node_modules
clean:
    rm -rf dist node_modules

# Fresh install (deep clean)
reset: clean
    npm install

# Print project metadata
info:
    @echo "Dynamic-Bucket Retirement Manager"
    @echo "Node $(node --version)  npm $(npm --version)"
    @echo ""
    @echo "Commands: just dev | build | test | check | lint | preview"
