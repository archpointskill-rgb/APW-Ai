import { ensureWorkspaceAccessToken } from './workspaceAuth.ts';

async function googleFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const token = await ensureWorkspaceAccessToken();
  const headers = new Headers(init.headers || {});
  headers.set('Authorization', `Bearer ${token}`);
  const res = await fetch(url, { ...init, headers });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Google Workspace API (${res.status}): ${text.slice(0, 220)}`);
  }
  return res;
}

function toBase64Url(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export async function sendGmailReportSummary(params: {
  to: string;
  subject: string;
  bodyText: string;
}): Promise<{ id: string }> {
  const mime = [
    `To: ${params.to}`,
    `Subject: =?UTF-8?B?${btoa(unescape(encodeURIComponent(params.subject)))}?=`,
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset="UTF-8"',
    'Content-Transfer-Encoding: 8bit',
    '',
    params.bodyText,
  ].join('\r\n');

  const raw = toBase64Url(mime);
  const res = await googleFetch('https://gmail.googleapis.com/gmail/v1/users/me/messages/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw }),
  });
  return res.json();
}

export async function listRecentGmailThreads(query = 'EKASA'): Promise<Array<{ id: string; snippet: string }>> {
  const q = encodeURIComponent(query);
  const res = await googleFetch(`https://gmail.googleapis.com/gmail/v1/users/me/messages?maxResults=5&q=${q}`);
  const data = (await res.json()) as { messages?: Array<{ id: string }> };
  if (!data.messages?.length) return [];
  const items: Array<{ id: string; snippet: string }> = [];
  for (const m of data.messages.slice(0, 5)) {
    const detail = await googleFetch(
      `https://gmail.googleapis.com/gmail/v1/users/me/messages/${m.id}?format=metadata`
    );
    const d = (await detail.json()) as { id: string; snippet?: string };
    items.push({ id: d.id, snippet: d.snippet || '' });
  }
  return items;
}

export async function createGoogleCalendarFollowUp(params: {
  summary: string;
  description: string;
  dateIso: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  durationMinutes?: number;
  attendeeEmail?: string;
}): Promise<{ id: string; htmlLink?: string }> {
  const startClock = params.startTime || '11:00';
  const duration = params.durationMinutes || 45;
  const startDate = new Date(`${params.dateIso}T${startClock}:00+05:30`);
  const endDate = new Date(startDate.getTime() + duration * 60000);

  const eventBody: Record<string, unknown> = {
    summary: params.summary,
    description: params.description,
    location: 'EKASA · Arch Point Wellness, 92/64 Patel Marg, Mansarovar, Jaipur',
    start: { dateTime: startDate.toISOString(), timeZone: 'Asia/Kolkata' },
    end: { dateTime: endDate.toISOString(), timeZone: 'Asia/Kolkata' },
  };
  if (params.attendeeEmail && params.attendeeEmail.includes('@')) {
    eventBody.attendees = [{ email: params.attendeeEmail }];
  }

  const res = await googleFetch('https://www.googleapis.com/calendar/v3/calendars/primary/events', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(eventBody),
  });
  return res.json();
}

export async function createGoogleMeetCalendarEvent(params: {
  summary: string;
  description: string;
  dateIso: string; // YYYY-MM-DD
  startTime?: string; // HH:MM
  durationMinutes?: number;
  attendeeEmails?: string[];
}): Promise<{
  id: string;
  htmlLink?: string;
  meetUrl: string;
  meetingCode?: string;
}> {
  const startClock = params.startTime || '11:00';
  const duration = params.durationMinutes || 45;
  const startDate = new Date(`${params.dateIso}T${startClock}:00+05:30`);
  const endDate = new Date(startDate.getTime() + duration * 60000);
  const requestId = `ekasa-meet-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const validEmails = (params.attendeeEmails || [])
    .map((e) => e.trim())
    .filter((e) => e.includes('@'));

  const eventBody: Record<string, unknown> = {
    summary: params.summary,
    description: params.description,
    location: 'Google Meet (EKASA Online Counselling)',
    start: { dateTime: startDate.toISOString(), timeZone: 'Asia/Kolkata' },
    end: { dateTime: endDate.toISOString(), timeZone: 'Asia/Kolkata' },
    conferenceData: {
      createRequest: {
        requestId,
        conferenceSolutionKey: { type: 'hangoutsMeet' },
      },
    },
  };
  if (validEmails.length > 0) {
    eventBody.attendees = validEmails.map((email) => ({ email }));
  }

  const res = await googleFetch(
    'https://www.googleapis.com/calendar/v3/calendars/primary/events?conferenceDataVersion=1&sendUpdates=all',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(eventBody),
    }
  );
  const data = (await res.json()) as {
    id: string;
    htmlLink?: string;
    hangoutLink?: string;
    conferenceData?: {
      conferenceId?: string;
      entryPoints?: Array<{ entryPointType?: string; uri?: string }>;
    };
  };
  const videoEntry = data.conferenceData?.entryPoints?.find(
    (ep) => ep.entryPointType === 'video' && ep.uri
  );
  const meetUrl = data.hangoutLink || videoEntry?.uri || '';
  if (!meetUrl) {
    throw new Error('Calendar event created, but Google Meet conference link was not returned.');
  }
  return {
    id: data.id,
    htmlLink: data.htmlLink,
    meetUrl,
    meetingCode: data.conferenceData?.conferenceId,
  };
}

export async function createInstantGoogleMeetSpace(): Promise<{
  name: string;
  meetingUri: string;
  meetingCode: string;
}> {
  const res = await googleFetch('https://meet.googleapis.com/v2/spaces', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  const data = (await res.json()) as {
    name: string;
    meetingUri?: string;
    meetingCode?: string;
  };
  if (!data.meetingUri) {
    throw new Error('Google Meet API did not return a meeting URL.');
  }
  return {
    name: data.name,
    meetingUri: data.meetingUri,
    meetingCode: data.meetingCode || '',
  };
}

async function ensureClaudeFilesFolder(): Promise<string> {
  const q = encodeURIComponent(
    "name = 'Claude Files' and mimeType = 'application/vnd.google-apps.folder' and trashed = false"
  );
  const searchRes = await googleFetch(
    `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name)`
  );
  const searchData = (await searchRes.json()) as { files?: Array<{ id: string; name: string }> };
  if (searchData.files && searchData.files.length > 0) {
    return searchData.files[0].id;
  }

  const createRes = await googleFetch('https://www.googleapis.com/drive/v3/files', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Claude Files',
      mimeType: 'application/vnd.google-apps.folder',
    }),
  });
  const created = (await createRes.json()) as { id: string };
  return created.id;
}

export async function uploadToClaudeFilesDrive(params: {
  fileName: string;
  mimeType: string;
  content: string;
}): Promise<{ id: string; name: string; webViewLink?: string }> {
  const folderId = await ensureClaudeFilesFolder();
  const boundary = 'ekasa_drive_boundary_2026';
  const metadata = JSON.stringify({
    name: params.fileName,
    mimeType: params.mimeType,
    parents: [folderId],
  });

  const multipartBody = [
    `--${boundary}`,
    'Content-Type: application/json; charset=UTF-8',
    '',
    metadata,
    `--${boundary}`,
    `Content-Type: ${params.mimeType}`,
    '',
    params.content,
    `--${boundary}--`,
  ].join('\r\n');

  const res = await googleFetch(
    'https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,name,webViewLink',
    {
      method: 'POST',
      headers: {
        'Content-Type': `multipart/related; boundary=${boundary}`,
      },
      body: multipartBody,
    }
  );
  return res.json();
}
