import { Router, Response } from 'express';
import { verifyJwt, AuthRequest } from './auth';
import prisma from '../config/prisma';
import { createGitHubRepo, pushWorkspaceToGitHub, getGitHubUser } from '../services/githubService';

const router = Router();

/* ---------- Create Repository ---------- */
router.post('/repo/create', verifyJwt, async (req: AuthRequest, res: Response) => {
  try {
    const { repoName, isPrivate } = req.body;
    if (!repoName) {
      return res.status(400).json({ error: 'repoName is required.' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || !user.githubToken) {
      return res.status(400).json({ error: 'GitHub is not connected or Personal Access Token is missing.' });
    }

    const repo = await createGitHubRepo(user.githubToken, repoName, isPrivate !== false);
    res.json({
      success: true,
      message: 'GitHub repository created successfully.',
      repo: {
        name: repo.name,
        fullName: repo.full_name,
        htmlUrl: repo.html_url,
      },
    });
  } catch (error: any) {
    console.error('Error creating GitHub repository:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to create GitHub repository.',
      details: error.response?.data?.message || error.message,
    });
  }
});

/* ---------- Push Workspace Files to Repo ---------- */
router.post('/workspace/push', verifyJwt, async (req: AuthRequest, res: Response) => {
  try {
    const { workspaceId, repoName } = req.body;
    if (!workspaceId || !repoName) {
      return res.status(400).json({ error: 'workspaceId and repoName are required.' });
    }

    const user = await prisma.user.findUnique({ where: { id: req.userId } });
    if (!user || !user.githubToken) {
      return res.status(400).json({ error: 'GitHub is not linked. Please provide your token first.' });
    }

    // Get workspace files
    const workspace = await prisma.workspace.findFirst({
      where: { id: Number(workspaceId), ownerId: req.userId },
      include: { files: true },
    });

    if (!workspace) {
      return res.status(404).json({ error: 'Workspace not found or unauthorized.' });
    }

    if (workspace.files.length === 0) {
      return res.status(400).json({ error: 'No files to push in this workspace.' });
    }

    // Fetch GitHub username
    const githubUser = await getGitHubUser(user.githubToken);
    const owner = githubUser.login;

    // Push workspace files
    await pushWorkspaceToGitHub(user.githubToken, owner, repoName, workspace.files);

    res.json({
      success: true,
      message: `Successfully pushed files to ${owner}/${repoName}`,
    });
  } catch (error: any) {
    console.error('Error pushing to GitHub:', error.response?.data || error.message);
    res.status(500).json({
      error: 'Failed to push workspace files to GitHub.',
      details: error.response?.data?.message || error.message,
    });
  }
});

export default router;
