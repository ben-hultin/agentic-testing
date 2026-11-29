#!/bin/bash
# harness-loop.sh - The Evaluation Loop Stop Condition

echo "Running Harness Verification..."

# 1. Check Code Organization & Complexity
echo "Validating Structure..."
npm run lint || { echo "❌ Linting failed. Break down large functions or fix package boundaries."; exit 1; }

# 2. Security Check
echo "Validating Security..."
npm audit --audit-level=high || { echo "❌ Security vulnerabilities detected."; exit 1; }

# 3. Integration Tests & Coverage
echo "Running Tests (Target: >80% Coverage)..."
npm run test:coverage || { echo "❌ Tests failed or coverage is below 80%. Write additional tests."; exit 1; }

# 4. Live Compile / Build Test
echo "Validating Build..."
npm run typecheck && npm run build || { echo "❌ Build or typecheck failed."; exit 1; }

echo "✅ All constraints satisfied. Terminal state reached."
exit 0
