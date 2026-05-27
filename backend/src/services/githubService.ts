import axios from 'axios';

interface GitHubFile {
  name: string;
  content: string;
}

/**
 * Fetches authenticated user info from GitHub
 */
export async function getGitHubUser(token: string) {
  const response = await axios.get('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github.v3+json',
      'User-Agent': 'Antigravity-Web-IDE',
    },
  });
  return response.data;
}

/**
 * Creates a new GitHub repository
 */
export async function createGitHubRepo(token: string, name: string, isPrivate: boolean = true) {
  const response = await axios.post(
    'https://api.github.com/user/repos',
    {
      name,
      private: isPrivate,
      auto_init: true, // Auto-initializes with a README, creating the default branch
    },
    {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github.v3+json',
        'User-Agent': 'Antigravity-Web-IDE',
      },
    }
  );
  return response.data;
}

/**
 * Commits and pushes workspace files to a GitHub repository
 */
export async function pushWorkspaceToGitHub(
  token: string,
  owner: string,
  repo: string,
  files: GitHubFile[]
) {
  // Push each file using the GitHub Contents API
  for (const file of files) {
    const base64Content = Buffer.from(file.content).toString('base64');
    
    // Check if the file already exists to get its SHA (needed for updates)
    let sha: string | undefined = undefined;
    try {
      const getFileResponse = await axios.get(
        `https://api.github.com/repos/${owner}/${repo}/contents/${file.name}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github.v3+json',
            'User-Agent': 'Antigravity-Web-IDE',
          },
        }
      );
      sha = getFileResponse.data.sha;
    } catch (err) {
      // File does not exist yet; safe to create without SHA
    }

    await axios.put(
      `https://api.github.com/repos/${owner}/${repo}/contents/${file.name}`,
      {
        message: `Sync ${file.name} from Antigravity Web IDE`,
        content: base64Content,
        sha, // If defined, it updates; if undefined, it creates
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github.v3+json',
          'User-Agent': 'Antigravity-Web-IDE',
        },
      }
    );
  }
}
