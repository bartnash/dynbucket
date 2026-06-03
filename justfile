# Dynamic-Bucket Retirement Manager — task runner
# Install `just` from https://github.com/casey/just

set positional-arguments

# List available commands
_default:
    @just --list

# Start the Vite dev server
dev:
    npm run dev

# Production build (typecheck + vite build)
build:
    npm run build

# TypeScript typecheck only
typecheck:
    npm run typecheck

# Run all tests (single run)
test:
    npm test

# Run tests in watch mode
test-watch:
    npm run test:watch

# Run linter
lint:
    npm run lint

# Fix auto-fixable lint issues
lint-fix:
    npm run lint -- --fix

# Serve production build locally (test PWA behavior)
preview:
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
