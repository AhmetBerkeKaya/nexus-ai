import { google } from 'googleapis';
import { OAuth2Client } from 'google-auth-library';
import { saveTokens, loadTokens } from './token.store';

function getOAuthClient(): OAuth2Client {
  return new OAuth2Client(
    process.env.GOOGLE_CLIENT_ID!,
    process.env.GOOGLE_CLIENT_SECRET!,
    process.env.GOOGLE_REDIRECT_URI!,
  );
}

let _client: OAuth2Client | null = null;

export function getClient(): OAuth2Client {
  if (!_client) {
    _client = getOAuthClient();
    // Kaydedilmiş token varsa yükle
    const saved = loadTokens();
    if (saved) {
      _client.setCredentials(saved);
    }
  }
  return _client;
}

export function isAuthenticated(): boolean {
  const tokens = loadTokens();
  return !!tokens?.access_token;
}

export async function setTokens(code: string) {
  const { tokens } = await getClient().getToken(code);
  getClient().setCredentials(tokens);
  
  // Kalıcı kaydet
  saveTokens({
    access_token: tokens.access_token!,
    refresh_token: tokens.refresh_token!,
    expiry_date: tokens.expiry_date!,
  });
  
  return tokens;
}

export function getAuthUrl(): string {
  return getClient().generateAuthUrl({
    access_type: 'offline',
    scope: [
      'https://www.googleapis.com/auth/drive.readonly',
      'https://www.googleapis.com/auth/drive.file',
      'https://www.googleapis.com/auth/userinfo.email',
      'https://www.googleapis.com/auth/userinfo.profile',
    ],
    prompt: 'consent',
  });
}


export async function listFiles(folderId?: string) {
  const drive = google.drive({ version: 'v3', auth: getClient() });

  const query = folderId
    ? `'${folderId}' in parents and trashed=false`
    : `'root' in parents and trashed=false`;

  const response = await drive.files.list({
    q: query,
    fields: 'files(id, name, mimeType, modifiedTime, size, webViewLink)',
    orderBy: 'modifiedTime desc',
    pageSize: 50,
  });

  return response.data.files || [];
}

export async function readFile(fileId: string): Promise<string> {
  const drive = google.drive({ version: 'v3', auth: getClient() });

  const meta = await drive.files.get({ fileId, fields: 'mimeType, name' });
  const mimeType = meta.data.mimeType || '';

  if (mimeType.includes('google-apps.document')) {
    const res = await drive.files.export({ fileId, mimeType: 'text/plain' });
    return res.data as string;
  }

  const res = await drive.files.get(
    { fileId, alt: 'media' },
    { responseType: 'text' }
  );
  return res.data as string;
}

export async function createFile(name: string, content: string, folderId?: string) {
  const drive = google.drive({ version: 'v3', auth: getClient() });

  const response = await drive.files.create({
    requestBody: {
      name,
      parents: folderId ? [folderId] : undefined,
    },
    media: {
      mimeType: 'text/plain',
      body: content,
    },
    fields: 'id, name, webViewLink',
  });

  return response.data;
}