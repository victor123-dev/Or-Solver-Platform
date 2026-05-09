#!/bin/bash

# Installation script for OR Solver Platform with DeerFlow integration

echo "=========================================="
echo "OR Solver Platform - Dependency Installation"
echo "=========================================="

# Check Python version
python_version=$(python3 --version 2>&1 | awk '{print $2}')
echo "Python version: $python_version"

# Install backend dependencies
echo ""
echo "Installing backend dependencies..."
cd backend
pip install -r requirements.txt

# Check if installation was successful
if [ $? -eq 0 ]; then
    echo "✓ Backend dependencies installed successfully"
else
    echo "✗ Failed to install backend dependencies"
    exit 1
fi

# Install frontend dependencies
echo ""
echo "Installing frontend dependencies..."
cd ../client
npm install

if [ $? -eq 0 ]; then
    echo "✓ Frontend dependencies installed successfully"
else
    echo "✗ Failed to install frontend dependencies"
    exit 1
fi

cd ..

echo ""
echo "=========================================="
echo "Installation completed!"
echo "=========================================="
echo ""
echo "Next steps:"
echo "1. Configure environment variables in .env file"
echo "2. Set ANTHROPIC_API_KEY for AI features"
echo "3. Run 'python backend/main.py' to start backend"
echo "4. Run 'npm run dev' in client/ to start frontend"
echo ""
