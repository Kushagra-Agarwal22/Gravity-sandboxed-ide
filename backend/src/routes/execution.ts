import { Router, Response } from 'express';
import { verifyJwt, AuthRequest } from './auth';
import { runCodeInSandbox } from '../services/dockerService';
import prisma from '../config/prisma';

const router = Router();

router.post('/run', verifyJwt, async (req: AuthRequest, res: Response) => {
  try {
    const { language, code, fileName, workspaceId, socketId } = req.body;
    
    if (!language || !code || !fileName || !socketId) {
      return res.status(400).json({ error: 'language, code, fileName, and socketId are required.' });
    }

    const userId = req.userId!;

    // Find or create workspace
    let wId = workspaceId;
    if (!wId) {
      // Find default workspace or create one
      let defaultWorkspace = await prisma.workspace.findFirst({
        where: { ownerId: userId, name: 'Default Sandbox' },
      });
      if (!defaultWorkspace) {
        defaultWorkspace = await prisma.workspace.create({
          data: {
            name: 'Default Sandbox',
            ownerId: userId,
          },
        });
      }
      wId = defaultWorkspace.id;
    }

    // Upsert the file in the database so the code is saved
    const file = await prisma.file.upsert({
      where: {
        workspaceId_name: {
          workspaceId: wId,
          name: fileName,
        },
      },
      update: {
        content: code,
      },
      create: {
        workspaceId: wId,
        name: fileName,
        content: code,
      },
    });

    const socketServer = req.app.get('socketio');

    // Run in isolated sandbox container asynchronously (client listens to live socket stream)
    runCodeInSandbox({
      language,
      code,
      fileName,
      socketId,
      socketServer,
    });

    res.json({
      success: true,
      message: 'Execution started in container.',
      file: { id: file.id, name: file.name, workspaceId: file.workspaceId },
    });
  } catch (error: any) {
    console.error('Error running code:', error);
    res.status(500).json({ error: 'Failed to initiate sandboxed execution.' });
  }
});

/* ---------- Get Workspaces and Files ---------- */
router.get('/workspaces', verifyJwt, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.userId!;
    const workspaces = await prisma.workspace.findMany({
      where: { ownerId: userId },
      include: { files: true },
    });
    res.json(workspaces);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch workspaces.' });
  }
});

/* ---------- Save Workspace File ---------- */
router.post('/save', verifyJwt, async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId, fileName, content } = req.body;
    if (!workspaceId || !fileName) {
      return res.status(400).json({ error: 'workspaceId and fileName are required.' });
    }

    const file = await prisma.file.upsert({
      where: {
        workspaceId_name: {
          workspaceId: Number(workspaceId),
          name: fileName,
        },
      },
      update: { content },
      create: {
        workspaceId: Number(workspaceId),
        name: fileName,
        content,
      },
    });

    res.json({ success: true, file });
  } catch (error) {
    res.status(500).json({ error: 'Failed to save file.' });
  }
});

/* ---------- Create Workspace ---------- */
router.post('/workspace/create', verifyJwt, async (req: AuthRequest, res: Response) => {
  try {
    const { name } = req.body;
    if (!name) {
      return res.status(400).json({ error: 'Workspace name is required.' });
    }
    const workspace = await prisma.workspace.create({
      data: {
        name,
        ownerId: req.userId!,
      },
    });
    res.status(201).json(workspace);
  } catch (error) {
    res.status(500).json({ error: 'Failed to create workspace.' });
  }
});

export default router;
