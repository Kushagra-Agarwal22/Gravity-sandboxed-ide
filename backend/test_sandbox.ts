import axios from 'axios';
import { io } from 'socket.io-client';

const BACKEND_URL = 'http://localhost:4001';
const email = `tester_${Date.now()}@example.com`;
const password = 'Password123!';

async function runTest() {
  console.log('🧪 Starting End-to-End Sandbox Integration Test...');
  console.log(`👤 Registering test user: ${email}...`);
  
  let token = '';

  try {
    const registerResponse = await axios.post(`${BACKEND_URL}/api/auth/register`, {
      email,
      password,
      username: `tester_${Date.now()}`
    });
    console.log('✓ User registration successful!');
    token = registerResponse.data.token;
  } catch (err: any) {
    if (err.response?.data?.error?.includes('already exists')) {
      console.log('ℹ User already exists, proceeding to login...');
    } else {
      console.error('✗ User registration failed:', err.response?.data || err.message);
      process.exit(1);
    }
  }

  // If token is empty, execute login
  if (!token) {
    try {
      console.log('🔑 Logging in test user...');
      const loginResponse = await axios.post(`${BACKEND_URL}/api/auth/login`, {
        email,
        password
      });
      console.log('✓ User login successful!');
      token = loginResponse.data.token;
    } catch (err: any) {
      console.error('✗ User login failed:', err.response?.data || err.message);
      process.exit(1);
    }
  }

  console.log('🔌 Connecting to real-time WebSockets...');
  const socket = io(BACKEND_URL);

  socket.on('connect', async () => {
    console.log(`✓ WebSocket connected! Socket ID: ${socket.id}`);

    const code = `
import sys
import platform

print("====================================================")
print("  🚀 HELLO FROM THE ISOLATED DOCKER SANDBOX!  ")
print("====================================================")
print(f"Python version: {platform.python_version()}")
print(f"Platform system: {platform.system()}")
print(f"Process architecture: {platform.machine()}")
print("Running execution tests inside CPU/Memory isolated boundaries...")
print("Complete success!")
print("====================================================")
`;

    console.log('📡 Submitting Python execution request to API...');
    try {
      const execResponse = await axios.post(
        `${BACKEND_URL}/api/exec/run`,
        {
          language: 'python',
          code: code.trim(),
          fileName: 'test_script.py',
          socketId: socket.id
        },
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      console.log('✓ API execution response:', execResponse.data.message);
    } catch (err: any) {
      console.error('✗ Code execution request failed:', err.response?.data || err.message);
      socket.disconnect();
      process.exit(1);
    }
  });

  socket.on('exec-output', (payload: { data: string }) => {
    // Print streamed stdout/stderr chunks from the Docker sandbox container
    process.stdout.write(payload.data);

    // Detect execution completion
    if (payload.data.includes('Process finished with exit code')) {
      console.log('\n🟢 End-to-End Sandbox execution completed successfully!');
      socket.disconnect();
      process.exit(0);
    }
  });

  socket.on('connect_error', (error) => {
    console.error('✗ WebSocket connection error:', error.message);
    process.exit(1);
  });

  // Fallback timeout in case of sandbox execution hang
  setTimeout(() => {
    console.log('\n⏱️ Test timed out after 30 seconds.');
    socket.disconnect();
    process.exit(1);
  }, 30000);
}

runTest();
