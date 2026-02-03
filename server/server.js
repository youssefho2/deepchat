const { createServer } = require('http');
const { parse } = require('url');
const next = require('next');
const { Server } = require("socket.io");
const os = require("os");
const pty = require("node-pty");
const fs = require("fs");
const path = require("path");

const dev = process.env.NODE_ENV !== 'production';
const hostname = '0.0.0.0';
const port = process.env.PORT || 3000;

// Initialize Next.js
const app = next({ dev, hostname, port });
const handle = app.getRequestHandler();

const WORKSPACE_DIR = path.join(__dirname, "../workspace");

if (!fs.existsSync(WORKSPACE_DIR)) {
    fs.mkdirSync(WORKSPACE_DIR, { recursive: true });
}

app.prepare().then(() => {
    const server = createServer(async (req, res) => {
        try {
            const parsedUrl = parse(req.url, true);
            await handle(req, res, parsedUrl);
        } catch (err) {
            console.error('Error occurred handling', req.url, err);
            res.statusCode = 500;
            res.end('internal server error');
        }
    });

    const io = new Server(server, {
        // Default path is /socket.io, which works fine alongside Next.js
    });

    io.on("connection", (socket) => {
        console.log("New terminal connection:", socket.id);

        const shell = os.platform() === "win32" ? "powershell.exe" : "bash";

        // Environment variables for the shell
        const env = Object.assign({}, process.env);
        env['COLORTERM'] = 'truecolor';

        const ptyProcess = pty.spawn(shell, [], {
            name: "xterm-color",
            cols: 80,
            rows: 30,
            cwd: WORKSPACE_DIR,
            env: env
        });

        // Pipe actual terminal output to the socket
        ptyProcess.onData((data) => {
            socket.emit("data", data);
        });

        // Receive input from the frontend terminal
        socket.on("data", (data) => {
            ptyProcess.write(data);
        });

        socket.on("resize", ({ cols, rows }) => {
            try {
                ptyProcess.resize(cols, rows);
            } catch (e) {
                // Resize can fail if pty is dead
            }
        });

        // Special event to save files before running
        socket.on("saveFile", ({ filename, content }) => {
            try {
                const filePath = path.join(WORKSPACE_DIR, filename);
                fs.writeFileSync(filePath, content);
                console.log(`Saved file: ${filename}`);
            } catch (e) {
                console.error("Error saving file:", e);
            }
        });

        // Special event to run a file based on its extension
        socket.on("runFile", ({ filename, command }) => {
            if (command) {
                ptyProcess.write(`${command}\r`);
            } else {
                // Fallback auto-detection if no explicit command
                const ext = path.extname(filename);
                let runCmd = "";

                switch (ext) {
                    case ".py":
                        runCmd = `python3 ${filename}`;
                        break;
                    case ".js":
                        runCmd = `node ${filename}`;
                        break;
                    case ".ts":
                        runCmd = `npx ts-node ${filename}`;
                        break;
                    case ".cpp":
                    case ".cc":
                        // Compile and run
                        const bin = filename.split('.')[0];
                        runCmd = `g++ ${filename} -o ${bin} && ./${bin}`;
                        break;
                    case ".c":
                        const binC = filename.split('.')[0];
                        runCmd = `gcc ${filename} -o ${binC} && ./${binC}`;
                        break;
                    case ".cs":
                        runCmd = `echo "Running C# requires dotnet or mono. Trying dotnet..." && dotnet run ${filename}`;
                        break;
                    case ".html":
                        runCmd = `echo "HTML files cannot be run in terminal. Use Live Preview."`;
                        break;
                    default:
                        runCmd = `echo "No runner configured for ${ext}"`;
                }

                if (runCmd) {
                    ptyProcess.write(`${runCmd}\r`);
                }
            }
        });

        socket.on("disconnect", () => {
            // console.log("Terminal disconnected");
            try {
                ptyProcess.kill();
            } catch (e) { }
        });
    });

    server.listen(port, () => {
        console.log(`> Ready on http://${hostname}:${port}`);
    });
});
