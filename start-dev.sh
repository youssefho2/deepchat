#!/bin/bash
# Start the socket server in the background
node server/socket.js &
SOCKET_PID=$!

# Start the Next.js dev server
npm run dev

# When Next.js stops, kill the socket server
kill $SOCKET_PID
