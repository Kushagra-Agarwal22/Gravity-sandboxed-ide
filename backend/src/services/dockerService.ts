import Docker from 'dockerode';
import path from 'path';
import fs from 'fs';
import { Server as SocketIOServer } from 'socket.io';
import prisma from '../config/prisma';

const docker = new Docker();

// Set up base images for each language
const LANGUAGE_IMAGES: Record<string, string> = {
  python: 'python:3.12-slim',
  javascript: 'node:20-alpine',
  cpp: 'gcc:13.2',
  java: 'openjdk:21-slim',
  sql: 'keinos/sqlite3:latest',
};

/**
 * Pulls base images if they do not exist locally
 */
export async function initDocker() {
  console.log('🐳 Checking Docker sandbox images...');
  const images = Object.values(LANGUAGE_IMAGES);
  
  for (const img of images) {
    try {
      await docker.getImage(img).inspect();
      console.log(`✓ Image already present: ${img}`);
    } catch (err) {
      console.log(`↓ Pulling sandbox image: ${img} (this may take a minute)`);
      try {
        await new Promise<void>((resolve, reject) => {
          docker.pull(img, {}, (err, stream) => {
            if (err) return reject(err);
            docker.modem.followProgress(
              stream,
              (finishErr) => {
                if (finishErr) return reject(finishErr);
                resolve();
              },
              (event) => {
                // Log progress occasionally or just let it run
              }
            );
          });
        });
        console.log(`✓ Pull complete for ${img}`);
      } catch (pullErr) {
        console.error(`✗ Failed to pull ${img}:`, pullErr);
      }
    }
  }
}

interface SandboxOptions {
  language: string;
  code: string;
  fileName: string;
  socketId: string;
  socketServer: SocketIOServer;
}

/**
 * Runs user code inside an isolated container with resource constraints
 */
export async function runCodeInSandbox({
  language,
  code,
  fileName,
  socketId,
  socketServer,
}: SandboxOptions): Promise<void> {
  const image = LANGUAGE_IMAGES[language];
  if (!image) {
    socketServer.to(socketId).emit('exec-output', { data: `\r\n[Error] Unsupported language: ${language}\r\n` });
    return;
  }

  // Define host temporary storage directory
  const runId = `run_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  // Ensure host path is in devops project workspace
  const hostDir = path.join(__dirname, '../../tmp', runId);
  const hostBindPath = process.env.HOST_BACKEND_PATH
    ? path.join(process.env.HOST_BACKEND_PATH, 'tmp', runId).replace(/\\/g, '/')
    : hostDir;
  fs.mkdirSync(hostDir, { recursive: true });
  
  // Write the user's code to the temporary file
  const hostFilePath = path.join(hostDir, fileName);
  fs.writeFileSync(hostFilePath, code, 'utf8');

  let entrypoint = '';
  let cmdArgs: string[] = [];

  switch (language) {
    case 'python':
      entrypoint = 'python';
      cmdArgs = [`/workspace/${fileName}`];
      break;
    case 'javascript':
      entrypoint = 'node';
      cmdArgs = [`/workspace/${fileName}`];
      break;
    case 'cpp':
      // Compile first, then run
      entrypoint = 'sh';
      cmdArgs = [
        '-c',
        `g++ -O3 /workspace/${fileName} -o /workspace/program && /workspace/program`
      ];
      break;
    case 'java':
      // Compile first, then run
      // Extracts class name assuming standard naming
      const className = fileName.replace('.java', '');
      entrypoint = 'sh';
      cmdArgs = [
        '-c',
        `javac /workspace/${fileName} && java -cp /workspace ${className}`
      ];
      break;
    case 'sql':
      entrypoint = 'sqlite3';
      cmdArgs = [':memory:', `.read /workspace/${fileName}`];
      break;
}

  const socketEmit = (data: string) => {
    socketServer.to(socketId).emit('exec-output', { data });
  };

  try {
    socketEmit(`\r\n⚡ Creating sandboxed environment using ${image}...\r\n`);

    // Prepare container configuration with resource limits
    const cpuShares = Math.floor(parseFloat(process.env.SANDBOX_CPU || '0.5') * 1024);
    const memoryBytes = parseInt(process.env.SANDBOX_MEMORY || '512') * 1024 * 1024; // in MB
    const timeoutSeconds = parseInt(process.env.SANDBOX_TIMEOUT || '15', 10);

    const containerOptions: Docker.ContainerCreateOptions = {
      Image: image,
      Entrypoint: [entrypoint],
      Cmd: cmdArgs,
      AttachStdout: true,
      AttachStderr: true,
      Tty: true, // Use a Tty so that output from the docker stream doesn't require multi-plex header parsing
      NetworkDisabled: true, // Complete network isolation!
      HostConfig: {
        AutoRemove: true, // Auto clean up containers
        Binds: [
          `${hostBindPath}:/workspace` // Bind mount directory containing the user file
        ],
        CpuShares: cpuShares,
        Memory: memoryBytes,
      },
      WorkingDir: '/workspace',
    };

    const container = await docker.createContainer(containerOptions);
    const stream = await container.attach({ stream: true, stdout: true, stderr: true });

    // Stream logs to the client terminal
    stream.on('data', (chunk: Buffer) => {
      socketEmit(chunk.toString('utf8'));
    });

    socketEmit(`🚀 Running program...\r\n`);
    await container.start();

    // Setup sandbox execution timeout
    const timeoutTimer = setTimeout(async () => {
      try {
        socketEmit(`\r\n\x1b[31m⏱️ Execution timed out after ${timeoutSeconds}s. Killing container...\x1b[0m\r\n`);
        await container.stop();
      } catch (e) {
        // Container might already be stopped/removed
      }
    }, timeoutSeconds * 1000);

    // Wait for the container process to exit
    const waitResult = await container.wait();
    clearTimeout(timeoutTimer);

    socketEmit(`\r\n\x1b[32m✓ Process finished with exit code ${waitResult.StatusCode}\x1b[0m\r\n`);

    // Log the successful execution history to DB in background
    prisma.executionLog.create({
      data: {
        language,
        code,
        output: `Exit Code: ${waitResult.StatusCode}`,
        status: waitResult.StatusCode === 0 ? 'success' : 'error',
      }
    }).catch(err => console.error('Error logging execution:', err));

  } catch (error: any) {
    console.error('Docker sandbox run error:', error);
    socketEmit(`\r\n\x1b[31m[Execution Error] ${error.message || error}\x1b[0m\r\n`);
  } finally {
    // Delete the host directory containing user files after container is gone
    setTimeout(() => {
      try {
        if (fs.existsSync(hostDir)) {
          fs.rmSync(hostDir, { recursive: true, force: true });
        }
      } catch (err) {
        console.error(`Failed to clean up host directory ${hostDir}:`, err);
      }
    }, 1000);
  }
}
