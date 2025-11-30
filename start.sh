#!/bin/bash
echo "Starting ML Agent Platform Frontend..."
cd "$(dirname "$0")"

if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
fi

echo "Starting development server..."
npm run dev

