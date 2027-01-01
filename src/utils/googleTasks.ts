const TASKS_API_BASE = 'https://tasks.googleapis.com/tasks/v1';

export class GoogleTasksAuthError extends Error {
  status: number;
  constructor(message: string, status = 401) {
    super(message);
    this.name = 'GoogleTasksAuthError';
    this.status = status;
  }
}

export interface GoogleTaskList {
  id: string;
  title: string;
  updated?: string;
}

export interface GoogleTask {
  id: string;
  title: string;
  notes?: string;
  status: 'needsAction' | 'completed';
  due?: string;
  completed?: string;
  updated?: string;
  position?: string;
  parent?: string;
}

export interface CreateTaskInput {
  title: string;
  notes?: string;
  dueDate?: string; // YYYY-MM-DD from <input type="date">
}

export interface UpdateTaskPatch {
  title?: string;
  notes?: string;
  dueDate?: string | null; // YYYY-MM-DD or null to clear
  status?: 'needsAction' | 'completed';
}

function toRfc3339Due(dateStr: string): string | undefined {
  const trimmed = dateStr.trim();
  if (!trimmed) return undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return `${trimmed}T00:00:00.000Z`;
  }
  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return parsed.toISOString();
}

export function formatDueDateInput(rfc3339?: string): string {
  if (!rfc3339) return '';
  const match = rfc3339.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : '';
}

export function formatDueDateLabel(rfc3339?: string): string | null {
  const iso = formatDueDateInput(rfc3339);
  if (!iso) return null;
  const [year, month, day] = iso.split('-').map(Number);
  const dt = new Date(year, month - 1, day);
  if (Number.isNaN(dt.getTime())) return null;
  return dt.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function isDueOverdue(rfc3339?: string): boolean {
  const iso = formatDueDateInput(rfc3339);
  if (!iso) return false;
  const now = new Date();
  const todayIso = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  return iso < todayIso;
}

async function tasksRequest<T>(
  accessToken: string,
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const response = await fetch(`${TASKS_API_BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  if (response.status === 401 || response.status === 403) {
    let message =
      response.status === 401
        ? 'Your Google Tasks session expired. Please reconnect with Google.'
        : 'Google Tasks access was denied. Reconnect and grant Google Tasks permission.';
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignore body parse failure
    }
    throw new GoogleTasksAuthError(message, response.status);
  }

  if (!response.ok) {
    let message = `Google Tasks request failed (${response.status}).`;
    try {
      const errJson = (await response.json()) as { error?: { message?: string } };
      if (errJson.error?.message) {
        message = errJson.error.message;
      }
    } catch {
      // ignore body parse failure
    }
    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

export async function fetchTaskLists(accessToken: string): Promise<GoogleTaskList[]> {
  const data = await tasksRequest<{ items?: GoogleTaskList[] }>(
    accessToken,
    '/users/@me/lists?maxResults=50'
  );
  return Array.isArray(data.items) ? data.items : [];
}

export async function createTaskList(
  accessToken: string,
  title: string
): Promise<GoogleTaskList> {
  return tasksRequest<GoogleTaskList>(accessToken, '/users/@me/lists', {
    method: 'POST',
    body: JSON.stringify({ title: title.trim() }),
  });
}

export async function fetchTasks(
  accessToken: string,
  taskListId: string,
  showCompleted: boolean
): Promise<GoogleTask[]> {
  const params = new URLSearchParams({
    maxResults: '100',
    showCompleted: showCompleted ? 'true' : 'false',
    showHidden: showCompleted ? 'true' : 'false',
  });
  const data = await tasksRequest<{ items?: GoogleTask[] }>(
    accessToken,
    `/lists/${encodeURIComponent(taskListId)}/tasks?${params.toString()}`
  );
  return Array.isArray(data.items) ? data.items : [];
}

export async function createTask(
  accessToken: string,
  taskListId: string,
  input: CreateTaskInput
): Promise<GoogleTask> {
  const body: Record<string, unknown> = {
    title: input.title.trim(),
  };
  if (input.notes && input.notes.trim()) {
    body.notes = input.notes.trim();
  }
  if (input.dueDate) {
    const due = toRfc3339Due(input.dueDate);
    if (due) body.due = due;
  }
  return tasksRequest<GoogleTask>(
    accessToken,
    `/lists/${encodeURIComponent(taskListId)}/tasks`,
    {
      method: 'POST',
      body: JSON.stringify(body),
    }
  );
}

export async function updateTask(
  accessToken: string,
  taskListId: string,
  taskId: string,
  patch: UpdateTaskPatch
): Promise<GoogleTask> {
  const body: Record<string, unknown> = {};
  if (patch.title !== undefined) {
    body.title = patch.title.trim();
  }
  if (patch.notes !== undefined) {
    body.notes = patch.notes;
  }
  if (patch.dueDate !== undefined) {
    body.due = patch.dueDate ? toRfc3339Due(patch.dueDate) ?? null : null;
  }
  if (patch.status !== undefined) {
    body.status = patch.status;
    if (patch.status === 'needsAction') {
      body.completed = null;
    }
  }
  return tasksRequest<GoogleTask>(
    accessToken,
    `/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'PATCH',
      body: JSON.stringify(body),
    }
  );
}

export async function deleteTask(
  accessToken: string,
  taskListId: string,
  taskId: string
): Promise<void> {
  await tasksRequest<void>(
    accessToken,
    `/lists/${encodeURIComponent(taskListId)}/tasks/${encodeURIComponent(taskId)}`,
    {
      method: 'DELETE',
    }
  );
}
