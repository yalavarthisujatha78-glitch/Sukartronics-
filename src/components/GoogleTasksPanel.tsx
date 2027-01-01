import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  CheckCircle2,
  CheckSquare,
  ListPlus,
  Loader2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Square,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import type { User } from 'firebase/auth';
import {
  clearAccessToken,
  getAccessToken,
  signInWithGoogleForTasks,
  signOutGoogle,
  subscribeToAuth,
} from '../utils/googleAuth';
import {
  createTask,
  createTaskList,
  deleteTask,
  fetchTaskLists,
  fetchTasks,
  formatDueDateInput,
  formatDueDateLabel,
  GoogleTasksAuthError,
  isDueOverdue,
  updateTask,
  type GoogleTask,
  type GoogleTaskList,
} from '../utils/googleTasks';
import type {
  CompileResult,
  ErcReport,
  PlacedComponent,
  WireConnection,
} from '../types/circuit';

export interface TaskDraft {
  id: string;
  title: string;
  notes?: string;
  dueDate?: string;
}

interface SuggestedAiTask {
  id: string;
  title: string;
  notes: string;
  priority: 'high' | 'medium' | 'low';
  selected: boolean;
}

type PendingConfirmation =
  | {
      kind: 'delete';
      task: GoogleTask;
    }
  | {
      kind: 'toggle';
      task: GoogleTask;
      nextStatus: 'completed' | 'needsAction';
    }
  | {
      kind: 'edit';
      task: GoogleTask;
      title: string;
      notes: string;
      dueDate: string;
    };

interface GoogleTasksPanelProps {
  open: boolean;
  onClose: () => void;
  projectName: string;
  components: PlacedComponent[];
  wires: WireConnection[];
  ercReport: ErcReport;
  compileResult: CompileResult | null;
  code: string;
  incomingDraft: TaskDraft | null;
  onConsumeDraft: () => void;
  onNotify?: (message: string, kind: 'success' | 'error') => void;
  onAuthChange?: (signedIn: boolean) => void;
}

const GoogleMark: React.FC = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" className="shrink-0">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
    />
    <path
      fill="#34A853"
      d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96h-3.98v3.09C3.515 21.3 7.565 24 12.255 24z"
    />
    <path
      fill="#FBBC05"
      d="M5.525 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62h-3.98a11.86 11.86 0 000 10.76l3.98-3.09z"
    />
    <path
      fill="#EA4335"
      d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0c-4.69 0-8.74 2.7-10.71 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
    />
  </svg>
);

export const GoogleTasksPanel: React.FC<GoogleTasksPanelProps> = ({
  open,
  onClose,
  projectName,
  components,
  wires,
  ercReport,
  compileResult,
  code,
  incomingDraft,
  onConsumeDraft,
  onNotify,
  onAuthChange,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [needsReconnect, setNeedsReconnect] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const [lists, setLists] = useState<GoogleTaskList[]>([]);
  const [selectedListId, setSelectedListId] = useState<string>('');
  const [tasks, setTasks] = useState<GoogleTask[]>([]);
  const [showCompleted, setShowCompleted] = useState(true);
  const [loadingLists, setLoadingLists] = useState(false);
  const [loadingTasks, setLoadingTasks] = useState(false);
  const [mutating, setMutating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add Task Form
  const [newTitle, setNewTitle] = useState('');
  const [newNotes, setNewNotes] = useState('');
  const [newDue, setNewDue] = useState('');
  const [showNewOptions, setShowNewOptions] = useState(false);

  // Create New List Inline
  const [creatingList, setCreatingList] = useState(false);
  const [newListName, setNewListName] = useState('');

  // Inline Edit Form (submitted through confirmation dialog)
  const [editingTaskId, setEditingTaskId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editDue, setEditDue] = useState('');

  // AI Checklist Generator
  const [aiLoading, setAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<SuggestedAiTask[] | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  // Mandatory explicit confirmation modal before any update/toggle/delete
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);

  const titleInputRef = useRef<HTMLInputElement>(null);

  const isConnected = Boolean(user && getAccessToken() && !needsReconnect);

  useEffect(() => {
    const unsubscribe = subscribeToAuth((nextUser) => {
      setUser(nextUser);
      setCheckingAuth(false);
      if (!nextUser) {
        setLists([]);
        setTasks([]);
        setSelectedListId('');
        setNeedsReconnect(false);
        setAiSuggestions(null);
      } else if (!getAccessToken()) {
        // Firebase persisted session, but in-memory OAuth token requires sign-in again
        setNeedsReconnect(true);
      }
      onAuthChange?.(Boolean(nextUser && getAccessToken()));
    });
    return () => unsubscribe();
  }, [onAuthChange]);

  // Escape closes confirmation modal first, then drawer
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (pendingConfirm) {
          setPendingConfirm(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, pendingConfirm, onClose]);

  // Apply incoming draft (from Circuit Chat or ERC)
  useEffect(() => {
    if (!incomingDraft) return;
    setNewTitle(incomingDraft.title);
    setNewNotes(incomingDraft.notes || '');
    setNewDue(incomingDraft.dueDate || '');
    if (incomingDraft.notes || incomingDraft.dueDate) {
      setShowNewOptions(true);
    }
    onConsumeDraft();
    window.setTimeout(() => titleInputRef.current?.focus(), 80);
  }, [incomingDraft, onConsumeDraft]);

  const handleAuthError = useCallback((err: unknown) => {
    if (err instanceof GoogleTasksAuthError) {
      clearAccessToken();
      setNeedsReconnect(true);
      setErrorMsg(err.message);
      onAuthChange?.(false);
      return true;
    }
    return false;
  }, [onAuthChange]);

  const loadTaskLists = useCallback(async () => {
    const token = getAccessToken();
    if (!token) {
      setNeedsReconnect(true);
      return;
    }
    setLoadingLists(true);
    setErrorMsg(null);
    try {
      const fetchedLists = await fetchTaskLists(token);
      setLists(fetchedLists);
      setSelectedListId((prev) => {
        if (prev && fetchedLists.some((l) => l.id === prev)) return prev;
        return fetchedLists[0]?.id || '';
      });
    } catch (err) {
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to load Google Task lists.');
      }
    } finally {
      setLoadingLists(false);
    }
  }, [handleAuthError]);

  const loadTasks = useCallback(
    async (listId: string, includeCompleted: boolean) => {
      const token = getAccessToken();
      if (!token || !listId) return;
      setLoadingTasks(true);
      setErrorMsg(null);
      try {
        const fetched = await fetchTasks(token, listId, includeCompleted);
        setTasks(fetched);
      } catch (err) {
        if (!handleAuthError(err)) {
          setErrorMsg(err instanceof Error ? err.message : 'Unable to load tasks.');
        }
      } finally {
        setLoadingTasks(false);
      }
    },
    [handleAuthError]
  );

  // Load lists when drawer opens and connected
  useEffect(() => {
    if (open && isConnected && lists.length === 0 && !loadingLists) {
      void loadTaskLists();
    }
  }, [open, isConnected, lists.length, loadingLists, loadTaskLists]);

  // Load tasks when selected list or completed toggle changes
  useEffect(() => {
    if (open && isConnected && selectedListId) {
      void loadTasks(selectedListId, showCompleted);
    }
  }, [open, isConnected, selectedListId, showCompleted, loadTasks]);

  const handleSignIn = async () => {
    setSigningIn(true);
    setErrorMsg(null);
    try {
      const result = await signInWithGoogleForTasks();
      setUser(result.user);
      setNeedsReconnect(false);
      onAuthChange?.(true);
      onNotify?.('Connected to Google Tasks.', 'success');
      const fetchedLists = await fetchTaskLists(result.accessToken);
      setLists(fetchedLists);
      const nextListId = fetchedLists[0]?.id || '';
      setSelectedListId(nextListId);
      if (nextListId) {
        const fetchedTasks = await fetchTasks(result.accessToken, nextListId, showCompleted);
        setTasks(fetchedTasks);
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Could not sign in with Google.';
      if (/popup-closed-by-user/i.test(message)) {
        setErrorMsg('Sign-in was canceled before completion.');
      } else if (/popup-blocked/i.test(message)) {
        setErrorMsg('Your browser blocked the Google Sign-In popup. Please allow popups and retry.');
      } else {
        setErrorMsg(message);
      }
    } finally {
      setSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOutGoogle();
      setUser(null);
      setLists([]);
      setTasks([]);
      setSelectedListId('');
      setNeedsReconnect(false);
      setAiSuggestions(null);
      setErrorMsg(null);
      onAuthChange?.(false);
      onNotify?.('Disconnected from Google Tasks.', 'success');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Could not sign out.');
    }
  };

  const handleCreateList = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAccessToken();
    if (!token || !newListName.trim()) return;
    setMutating(true);
    setErrorMsg(null);
    try {
      const created = await createTaskList(token, newListName.trim());
      setLists((prev) => [...prev, created]);
      setSelectedListId(created.id);
      setTasks([]);
      setNewListName('');
      setCreatingList(false);
      onNotify?.(`Created list "${created.title}".`, 'success');
    } catch (err) {
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not create task list.');
      }
    } finally {
      setMutating(false);
    }
  };

  const handleAddTask = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = getAccessToken();
    if (!token || !selectedListId || !newTitle.trim()) return;
    setMutating(true);
    setErrorMsg(null);
    try {
      const created = await createTask(token, selectedListId, {
        title: newTitle.trim(),
        notes: newNotes.trim() || undefined,
        dueDate: newDue || undefined,
      });
      setTasks((prev) => [created, ...prev]);
      setNewTitle('');
      setNewNotes('');
      setNewDue('');
      setShowNewOptions(false);
      onNotify?.('Task added to Google Tasks.', 'success');
    } catch (err) {
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not add task.');
      }
    } finally {
      setMutating(false);
    }
  };

  const beginEditTask = (task: GoogleTask) => {
    setEditingTaskId(task.id);
    setEditTitle(task.title);
    setEditNotes(task.notes || '');
    setEditDue(formatDueDateInput(task.due));
  };

  const cancelEditTask = () => {
    setEditingTaskId(null);
    setEditTitle('');
    setEditNotes('');
    setEditDue('');
  };

  const executeConfirmedAction = async () => {
    if (!pendingConfirm) return;
    const token = getAccessToken();
    if (!token || !selectedListId) {
      setPendingConfirm(null);
      setNeedsReconnect(true);
      return;
    }

    const action = pendingConfirm;
    setPendingConfirm(null);
    setMutating(true);
    setErrorMsg(null);

    try {
      if (action.kind === 'delete') {
        await deleteTask(token, selectedListId, action.task.id);
        setTasks((prev) => prev.filter((t) => t.id !== action.task.id));
        onNotify?.('Deleted task from Google Tasks.', 'success');
      } else if (action.kind === 'toggle') {
        const updated = await updateTask(token, selectedListId, action.task.id, {
          status: action.nextStatus,
        });
        setTasks((prev) => {
          const next = prev.map((t) => (t.id === updated.id ? updated : t));
          return showCompleted ? next : next.filter((t) => t.status !== 'completed');
        });
        onNotify?.(
          action.nextStatus === 'completed'
            ? 'Task marked completed.'
            : 'Task reopened.',
          'success'
        );
      } else if (action.kind === 'edit') {
        const updated = await updateTask(token, selectedListId, action.task.id, {
          title: action.title.trim(),
          notes: action.notes.trim(),
          dueDate: action.dueDate || null,
        });
        setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
        cancelEditTask();
        onNotify?.('Updated task in Google Tasks.', 'success');
      }
    } catch (err) {
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to update Google Tasks.');
      }
    } finally {
      setMutating(false);
    }
  };

  const handleGenerateAiChecklist = async () => {
    setAiLoading(true);
    setAiError(null);
    try {
      const response = await fetch('/api/ai/suggest-tasks', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          circuitContext: {
            projectName,
            components: components.slice(0, 40).map((c) => ({
              id: c.id,
              type: c.type,
              props: c.props,
            })),
            wires: wires.slice(0, 60).map((w) => ({
              fromComponentId: w.fromComponentId,
              fromPinId: w.fromPinId,
              toComponentId: w.toComponentId,
              toPinId: w.toPinId,
            })),
            ercIssues: ercReport.issues.slice(0, 15).map((i) => ({
              severity: i.severity,
              ruleId: i.ruleId,
              componentId: i.componentId,
              title: i.title,
              explanation: i.explanation,
            })),
            compileSummary: compileResult
              ? {
                  success: compileResult.success,
                  targetChip: compileResult.targetChip,
                  diagnostics: compileResult.diagnostics.slice(0, 10).map((d) => ({
                    line: d.line,
                    severity: d.severity,
                    message: d.message,
                  })),
                }
              : undefined,
            code: code.slice(0, 2500),
          },
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        tasks?: Array<{ title?: string; notes?: string; priority?: string }>;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(data.error || `Failed to generate checklist (${response.status})`);
      }
      const proposed: SuggestedAiTask[] = (Array.isArray(data.tasks) ? data.tasks : [])
        .filter((t) => typeof t.title === 'string' && t.title.trim())
        .slice(0, 8)
        .map((t, idx) => ({
          id: `ai-${Date.now()}-${idx}`,
          title: t.title!.trim().slice(0, 160),
          notes: typeof t.notes === 'string' ? t.notes.trim().slice(0, 400) : '',
          priority:
            t.priority === 'high' || t.priority === 'low' ? t.priority : 'medium',
          selected: true,
        }));
      setAiSuggestions(proposed);
      if (proposed.length === 0) {
        setAiError('No checklist items were returned. Try adding components or running ERC first.');
      }
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to generate AI checklist.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveSelectedAiTasks = async () => {
    if (!aiSuggestions || !selectedListId) return;
    const token = getAccessToken();
    if (!token) {
      setNeedsReconnect(true);
      return;
    }
    const chosen = aiSuggestions.filter((t) => t.selected);
    if (chosen.length === 0) return;

    setMutating(true);
    setErrorMsg(null);
    const createdTasks: GoogleTask[] = [];
    try {
      for (const item of chosen) {
        const created = await createTask(token, selectedListId, {
          title: item.title,
          notes: item.notes || `Project: ${projectName}`,
        });
        createdTasks.push(created);
      }
      setTasks((prev) => [...createdTasks, ...prev]);
      setAiSuggestions(null);
      onNotify?.(
        `Added ${createdTasks.length} AI task${createdTasks.length === 1 ? '' : 's'} to Google Tasks.`,
        'success'
      );
    } catch (err) {
      if (createdTasks.length > 0) {
        setTasks((prev) => [...createdTasks, ...prev]);
      }
      if (!handleAuthError(err)) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not save selected AI tasks.');
      }
    } finally {
      setMutating(false);
    }
  };

  const selectedAiCount = useMemo(
    () => (aiSuggestions ? aiSuggestions.filter((s) => s.selected).length : 0),
    [aiSuggestions]
  );

  const openTaskCount = useMemo(
    () => tasks.filter((t) => t.status !== 'completed').length,
    [tasks]
  );

  const activeList = useMemo(
    () => lists.find((l) => l.id === selectedListId) || null,
    [lists, selectedListId]
  );

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="google-tasks-drawer"
          id="google-tasks-container"
          role="dialog"
          aria-label="Google Tasks Bench Checklist"
          initial={{ opacity: 0, y: -12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -10, scale: 0.97 }}
          transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
          className="fixed top-[102px] lg:top-[62px] right-2.5 sm:right-4 z-40 w-[min(404px,calc(100vw-1.25rem))] max-h-[calc(100dvh-7.25rem)] lg:max-h-[min(620px,calc(100dvh-4.75rem))] flex flex-col rounded-xl border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0F131A] shadow-2xl overflow-hidden origin-top-right"
        >
          {/* Header */}
          <div className="px-3.5 py-2.5 border-b border-zinc-200 dark:border-[#222936] bg-white dark:bg-[#131822] flex items-center justify-between gap-2 shrink-0">
            <div className="min-w-0 flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-teal-500 shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-zinc-950 dark:text-zinc-50 truncate">
                  Google Tasks
                </p>
                <p className="text-[11px] text-zinc-500 dark:text-zinc-400 truncate">
                  {isConnected
                    ? `${openTaskCount} open${activeList ? ` · ${activeList.title}` : ''}`
                    : 'Sync build steps & ERC fixes'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {isConnected && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      void loadTaskLists();
                      if (selectedListId) void loadTasks(selectedListId, showCompleted);
                    }}
                    disabled={loadingLists || loadingTasks}
                    title="Refresh Google Tasks"
                    aria-label="Refresh Google Tasks"
                    className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-[#1F2736] transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${loadingLists || loadingTasks ? 'animate-spin' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleSignOut()}
                    title="Disconnect Google account"
                    aria-label="Disconnect Google account"
                    className="p-1.5 rounded-md text-zinc-500 hover:text-red-500 dark:text-zinc-400 dark:hover:text-red-400 hover:bg-zinc-200/60 dark:hover:bg-[#1F2736] transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </>
              )}
              <button
                type="button"
                onClick={onClose}
                title="Close Google Tasks"
                aria-label="Close Google Tasks"
                className="p-1.5 rounded-md text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 hover:bg-zinc-200/60 dark:hover:bg-[#1F2736] transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Auth checking state */}
          {checkingAuth ? (
            <div className="p-8 flex flex-col items-center justify-center gap-2 text-zinc-500 dark:text-zinc-400 text-xs">
              <Loader2 className="w-5 h-5 animate-spin text-teal-500" />
              <span>Checking Google session…</span>
            </div>
          ) : !isConnected ? (
            /* Signed-out / Token-expired Connect View (Zero mock tasks) */
            <div className="p-5 overflow-y-auto space-y-4">
              <div className="space-y-2 text-center">
                <div className="mx-auto w-11 h-11 rounded-xl bg-teal-500/10 border border-teal-500/25 flex items-center justify-center">
                  <CheckSquare className="w-5 h-5 text-teal-500" />
                </div>
                <h3 className="font-display text-sm font-bold text-zinc-950 dark:text-zinc-50">
                  {needsReconnect
                    ? 'Reconnect Google Tasks'
                    : 'Track Bench Work in Google Tasks'}
                </h3>
                <p className="text-xs text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {needsReconnect
                    ? 'For your security, OAuth access tokens are kept only in memory. Sign in again to load and manage your Google Tasks.'
                    : 'Connect your Google account to save ERC fixes, wiring steps, parts to order, and AI-generated checklists directly into your real Google Tasks lists.'}
                </p>
              </div>

              {errorMsg && (
                <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/35 text-xs text-red-700 dark:text-red-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <button
                type="button"
                onClick={() => void handleSignIn()}
                disabled={signingIn}
                className="w-full h-11 px-4 rounded-lg border border-zinc-300 dark:border-[#374151] bg-white dark:bg-[#131822] hover:bg-zinc-50 dark:hover:bg-[#1A2130] text-zinc-900 dark:text-zinc-100 text-sm font-medium shadow-xs flex items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60"
              >
                {signingIn ? (
                  <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
                ) : (
                  <GoogleMark />
                )}
                <span>{signingIn ? 'Connecting…' : 'Sign in with Google'}</span>
              </button>

              <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400 leading-relaxed">
                Uses client-side Google OAuth with Tasks access only. Every edit, completion change, or delete asks for confirmation first.
              </p>
            </div>
          ) : (
            /* Signed-in Live Google Tasks Workspace */
            <>
              {/* Account + List Selector Bar */}
              <div className="px-3 py-2 border-b border-zinc-200 dark:border-[#1E2532] bg-zinc-50/90 dark:bg-[#10151E] space-y-2 shrink-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    {user?.photoURL ? (
                      <img
                        src={user.photoURL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="w-5 h-5 rounded-full object-cover shrink-0"
                      />
                    ) : (
                      <div className="w-5 h-5 rounded-full bg-teal-500/20 text-teal-700 dark:text-teal-300 text-[10px] font-bold flex items-center justify-center shrink-0">
                        {(user?.displayName || user?.email || 'G').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <span className="text-[11px] text-zinc-600 dark:text-zinc-300 truncate">
                      {user?.email || user?.displayName}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowCompleted((s) => !s)}
                    className="text-[11px] font-medium text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 whitespace-nowrap cursor-pointer"
                  >
                    {showCompleted ? 'Hide done' : 'Show done'}
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <select
                    value={selectedListId}
                    onChange={(e) => setSelectedListId(e.target.value)}
                    disabled={loadingLists || lists.length === 0}
                    aria-label="Select Google Task list"
                    className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-[#2A3344] bg-white dark:bg-[#141A24] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                  >
                    {lists.length === 0 && <option value="">No task lists</option>}
                    {lists.map((list) => (
                      <option key={list.id} value={list.id}>
                        {list.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => setCreatingList((v) => !v)}
                    title="Create new Google Task list"
                    aria-label="Create new task list"
                    className="p-1.5 rounded-lg border border-zinc-300 dark:border-[#2A3344] bg-white dark:bg-[#141A24] text-zinc-700 dark:text-zinc-200 hover:border-teal-500/60 transition-colors cursor-pointer shrink-0"
                  >
                    <ListPlus className="w-3.5 h-3.5" />
                  </button>
                </div>

                {creatingList && (
                  <form onSubmit={(e) => void handleCreateList(e)} className="flex items-center gap-1.5">
                    <input
                      type="text"
                      value={newListName}
                      onChange={(e) => setNewListName(e.target.value)}
                      placeholder="New list name (e.g. Lab Bench)"
                      maxLength={80}
                      className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg text-xs border border-zinc-300 dark:border-[#2A3344] bg-white dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                    <button
                      type="submit"
                      disabled={mutating || !newListName.trim()}
                      className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 text-white disabled:opacity-50 cursor-pointer shrink-0"
                    >
                      Create
                    </button>
                  </form>
                )}
              </div>

              {/* Quick Circuit Actions & AI Checklist Trigger */}
              <div className="px-3 py-2 border-b border-zinc-200/80 dark:border-[#1E2532] flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => void handleGenerateAiChecklist()}
                  disabled={aiLoading}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-800 dark:text-amber-300 transition-colors cursor-pointer disabled:opacity-50"
                >
                  {aiLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Sparkles className="w-3 h-3" />
                  )}
                  <span>AI Build Checklist</span>
                </button>

                {ercReport.issues.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const topIssues = ercReport.issues
                        .slice(0, 5)
                        .map((i) => `- [${i.severity.toUpperCase()}] ${i.title}`)
                        .join('\n');
                      setNewTitle(
                        `Fix ${ercReport.issues.length} ERC issue${ercReport.issues.length === 1 ? '' : 's'} in ${projectName}`
                      );
                      setNewNotes(topIssues);
                      setShowNewOptions(true);
                      window.setTimeout(() => titleInputRef.current?.focus(), 40);
                    }}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-[#2A3344] text-zinc-700 dark:text-zinc-200 hover:border-amber-500/60 transition-colors cursor-pointer"
                  >
                    <Wrench className="w-3 h-3 text-amber-500" />
                    <span>Draft ERC ({ercReport.issues.length})</span>
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setNewTitle(`Bench test: ${projectName}`);
                    setNewNotes(
                      `${components.length} parts, ${wires.length} wires${
                        compileResult
                          ? compileResult.success
                            ? ' · Compile passed'
                            : ' · Compile errors remain'
                          : ''
                      }`
                    );
                    setShowNewOptions(true);
                    window.setTimeout(() => titleInputRef.current?.focus(), 40);
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-medium border border-zinc-300 dark:border-[#2A3344] text-zinc-700 dark:text-zinc-200 hover:border-teal-500/60 transition-colors cursor-pointer"
                >
                  <Plus className="w-3 h-3 text-teal-500" />
                  <span>Project task</span>
                </button>
              </div>

              {/* Error banner */}
              {errorMsg && (
                <div className="mx-3 mt-2 p-2.5 rounded-lg bg-red-500/10 border border-red-500/35 text-[11px] text-red-700 dark:text-red-300 flex items-start justify-between gap-2 shrink-0">
                  <div className="flex items-start gap-1.5 min-w-0">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                    <span className="break-words">{errorMsg}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setErrorMsg(null)}
                    aria-label="Dismiss error"
                    className="p-0.5 hover:opacity-75 cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}

              {/* Scrollable content: AI Suggestions + Task Rows */}
              <div className="flex-1 min-h-[150px] overflow-y-auto p-3 space-y-3">
                {/* AI Checklist Preview */}
                {aiError && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/35 text-[11px] text-amber-800 dark:text-amber-200 flex items-start justify-between gap-2">
                    <span>{aiError}</span>
                    <button
                      type="button"
                      onClick={() => setAiError(null)}
                      aria-label="Dismiss AI message"
                      className="cursor-pointer shrink-0"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                )}

                {aiSuggestions && (
                  <div className="rounded-lg border border-amber-500/40 bg-amber-50/60 dark:bg-[#19160E] p-2.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-amber-900 dark:text-amber-200 inline-flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                        Proposed Build Checklist
                      </span>
                      <button
                        type="button"
                        onClick={() => setAiSuggestions(null)}
                        aria-label="Dismiss AI suggestions"
                        className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      {aiSuggestions.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setAiSuggestions((prev) =>
                              prev
                                ? prev.map((s) =>
                                    s.id === item.id ? { ...s, selected: !s.selected } : s
                                  )
                                : prev
                            )
                          }
                          className="w-full text-left flex items-start gap-2 p-1.5 rounded-md hover:bg-amber-500/10 transition-colors cursor-pointer"
                        >
                          {item.selected ? (
                            <CheckSquare className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          ) : (
                            <Square className="w-3.5 h-3.5 text-zinc-400 shrink-0 mt-0.5" />
                          )}
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-medium text-zinc-900 dark:text-zinc-100 leading-snug">
                              {item.title}
                            </p>
                            {item.notes && (
                              <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-snug mt-0.5">
                                {item.notes}
                              </p>
                            )}
                          </div>
                          <span
                            className={`text-[10px] font-mono uppercase shrink-0 ${
                              item.priority === 'high'
                                ? 'text-red-600 dark:text-red-400'
                                : item.priority === 'low'
                                  ? 'text-zinc-500 dark:text-zinc-400'
                                  : 'text-amber-700 dark:text-amber-400'
                            }`}
                          >
                            {item.priority}
                          </span>
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleSaveSelectedAiTasks()}
                      disabled={mutating || selectedAiCount === 0 || !selectedListId}
                      className="w-full py-1.5 px-3 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-zinc-950 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      {mutating
                        ? 'Saving…'
                        : `Add ${selectedAiCount} selected to Google Tasks`}
                    </button>
                  </div>
                )}

                {/* Task Rows */}
                {loadingLists || loadingTasks ? (
                  <div className="py-8 flex flex-col items-center justify-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin text-teal-500" />
                    <span>Loading tasks from Google…</span>
                  </div>
                ) : tasks.length === 0 ? (
                  <div className="py-8 px-4 text-center space-y-1.5">
                    <p className="text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      No tasks in this list yet
                    </p>
                    <p className="text-[11px] text-zinc-500 dark:text-zinc-400">
                      Add a task below or generate an AI build checklist from your current circuit.
                    </p>
                  </div>
                ) : (
                  <ul className="space-y-1.5">
                    {tasks.map((task) => {
                      const isDone = task.status === 'completed';
                      const dueLabel = formatDueDateLabel(task.due);
                      const overdue = !isDone && isDueOverdue(task.due);
                      const isEditing = editingTaskId === task.id;

                      return (
                        <li
                          key={task.id}
                          className={`rounded-lg border transition-colors ${
                            isDone
                              ? 'border-zinc-200/70 dark:border-[#1E2532] bg-zinc-100/60 dark:bg-[#11151E]'
                              : 'border-zinc-200 dark:border-[#242C3B] bg-white dark:bg-[#141A24]'
                          }`}
                        >
                          {isEditing ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                if (!editTitle.trim()) return;
                                setPendingConfirm({
                                  kind: 'edit',
                                  task,
                                  title: editTitle,
                                  notes: editNotes,
                                  dueDate: editDue,
                                });
                              }}
                              className="p-2.5 space-y-2"
                            >
                              <input
                                type="text"
                                value={editTitle}
                                onChange={(e) => setEditTitle(e.target.value)}
                                required
                                maxLength={200}
                                aria-label="Edit task title"
                                className="w-full px-2 py-1.5 rounded text-xs border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                              />
                              <textarea
                                value={editNotes}
                                onChange={(e) => setEditNotes(e.target.value)}
                                rows={2}
                                placeholder="Notes (optional)"
                                aria-label="Edit task notes"
                                className="w-full px-2 py-1.5 rounded text-xs border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                              />
                              <div className="flex items-center justify-between gap-2">
                                <input
                                  type="date"
                                  value={editDue}
                                  onChange={(e) => setEditDue(e.target.value)}
                                  aria-label="Edit due date"
                                  className="px-2 py-1 rounded text-[11px] border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100"
                                />
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={cancelEditTask}
                                    className="px-2 py-1 rounded text-[11px] font-medium text-zinc-600 dark:text-zinc-300 hover:bg-zinc-200/70 dark:hover:bg-[#1F2736] cursor-pointer"
                                  >
                                    Cancel
                                  </button>
                                  <button
                                    type="submit"
                                    disabled={mutating || !editTitle.trim()}
                                    className="px-2.5 py-1 rounded text-[11px] font-semibold bg-teal-600 hover:bg-teal-500 text-white disabled:opacity-50 cursor-pointer"
                                  >
                                    Review &amp; Save
                                  </button>
                                </div>
                              </div>
                            </form>
                          ) : (
                            <div className="p-2.5 flex items-start gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setPendingConfirm({
                                    kind: 'toggle',
                                    task,
                                    nextStatus: isDone ? 'needsAction' : 'completed',
                                  })
                                }
                                disabled={mutating}
                                title={isDone ? 'Mark as incomplete' : 'Mark as completed'}
                                aria-label={
                                  isDone
                                    ? `Mark "${task.title}" as incomplete`
                                    : `Mark "${task.title}" as completed`
                                }
                                className={`mt-0.5 w-4 h-4 rounded-full border flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${
                                  isDone
                                    ? 'bg-teal-500 border-teal-500 text-zinc-950'
                                    : 'border-zinc-400 dark:border-zinc-500 hover:border-teal-500'
                                }`}
                              >
                                {isDone && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </button>

                              <div className="min-w-0 flex-1">
                                <p
                                  className={`text-xs font-medium leading-snug break-words ${
                                    isDone
                                      ? 'line-through text-zinc-500 dark:text-zinc-500'
                                      : 'text-zinc-900 dark:text-zinc-100'
                                  }`}
                                >
                                  {task.title}
                                </p>
                                {task.notes && (
                                  <p className="mt-0.5 text-[11px] text-zinc-500 dark:text-zinc-400 whitespace-pre-wrap break-words leading-snug">
                                    {task.notes}
                                  </p>
                                )}
                                {dueLabel && (
                                  <span
                                    className={`mt-1 inline-flex items-center gap-1 text-[10px] font-mono ${
                                      overdue
                                        ? 'text-red-600 dark:text-red-400 font-semibold'
                                        : 'text-zinc-500 dark:text-zinc-400'
                                    }`}
                                  >
                                    <Calendar className="w-3 h-3" />
                                    {dueLabel}
                                    {overdue ? ' · Overdue' : ''}
                                  </span>
                                )}
                              </div>

                              <div className="flex items-center gap-0.5 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => beginEditTask(task)}
                                  disabled={mutating}
                                  title="Edit task"
                                  aria-label={`Edit "${task.title}"`}
                                  className="p-1 rounded text-zinc-400 hover:text-zinc-800 dark:hover:text-zinc-100 hover:bg-zinc-200/70 dark:hover:bg-[#1F2736] transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setPendingConfirm({ kind: 'delete', task })
                                  }
                                  disabled={mutating}
                                  title="Delete task"
                                  aria-label={`Delete "${task.title}"`}
                                  className="p-1 rounded text-zinc-400 hover:text-red-600 dark:hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>

              {/* Add Task Form */}
              <form
                onSubmit={(e) => void handleAddTask(e)}
                className="p-2.5 border-t border-zinc-200 dark:border-[#222936] bg-white dark:bg-[#131822] space-y-2 shrink-0"
              >
                <div className="flex items-center gap-1.5">
                  <input
                    ref={titleInputRef}
                    type="text"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    placeholder="Add a task to Google Tasks…"
                    disabled={mutating || !selectedListId}
                    maxLength={200}
                    className="flex-1 min-w-0 px-2.5 py-2 rounded-lg text-xs border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-500 dark:placeholder:text-zinc-400 focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewOptions((s) => !s)}
                    title="Add notes or due date"
                    aria-label="Toggle task notes and due date"
                    className={`p-2 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                      showNewOptions || newNotes || newDue
                        ? 'border-teal-500/60 text-teal-600 dark:text-teal-400 bg-teal-500/10'
                        : 'border-zinc-300 dark:border-[#2A3344] text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-100'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="submit"
                    disabled={mutating || !newTitle.trim() || !selectedListId}
                    className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg text-xs font-semibold bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white transition-colors cursor-pointer shrink-0"
                  >
                    {mutating ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Plus className="w-3.5 h-3.5" />
                    )}
                    <span>Add</span>
                  </button>
                </div>

                {showNewOptions && (
                  <div className="space-y-1.5">
                    <textarea
                      value={newNotes}
                      onChange={(e) => setNewNotes(e.target.value)}
                      rows={2}
                      placeholder="Optional notes (pinout, resistor values, ERC details)…"
                      className="w-full px-2.5 py-1.5 rounded-lg text-xs border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100 resize-none focus:outline-none focus:ring-2 focus:ring-teal-500/50"
                    />
                    <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-500 dark:text-zinc-400">
                      <label className="flex items-center gap-1.5">
                        <span>Due date</span>
                        <input
                          type="date"
                          value={newDue}
                          onChange={(e) => setNewDue(e.target.value)}
                          className="px-2 py-1 rounded border border-zinc-300 dark:border-[#2A3344] bg-[#FAF9F6] dark:bg-[#0B0E13] text-zinc-900 dark:text-zinc-100"
                        />
                      </label>
                      {newDue && (
                        <button
                          type="button"
                          onClick={() => setNewDue('')}
                          className="text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
                        >
                          Clear date
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </form>
            </>
          )}

          {/* Mandatory Confirmation Overlay for Update / Toggle / Delete */}
          <AnimatePresence>
            {pendingConfirm && (
              <motion.div
                key="task-confirm-overlay"
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="task-confirm-title"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.14 }}
                className="absolute inset-0 z-20 bg-zinc-950/65 backdrop-blur-xs flex items-center justify-center p-4"
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 6 }}
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="w-full max-w-xs rounded-xl border border-zinc-200 dark:border-[#2D3748] bg-white dark:bg-[#131822] shadow-2xl p-4 space-y-3"
                >
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`p-1.5 rounded-lg shrink-0 ${
                        pendingConfirm.kind === 'delete'
                          ? 'bg-red-500/15 text-red-500'
                          : 'bg-teal-500/15 text-teal-600 dark:text-teal-400'
                      }`}
                    >
                      {pendingConfirm.kind === 'delete' ? (
                        <ShieldAlert className="w-4 h-4" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h4
                        id="task-confirm-title"
                        className="text-xs font-bold text-zinc-950 dark:text-zinc-50"
                      >
                        {pendingConfirm.kind === 'delete'
                          ? 'Delete this Google Task?'
                          : pendingConfirm.kind === 'toggle'
                            ? pendingConfirm.nextStatus === 'completed'
                              ? 'Mark task completed?'
                              : 'Reopen this task?'
                            : 'Save changes to Google Tasks?'}
                      </h4>
                      <p className="text-[11px] text-zinc-600 dark:text-zinc-400 leading-relaxed break-words">
                        {pendingConfirm.kind === 'delete'
                          ? `This will permanently remove "${pendingConfirm.task.title}" from your Google Tasks list.`
                          : pendingConfirm.kind === 'toggle'
                            ? `"${pendingConfirm.task.title}" will be updated to ${
                                pendingConfirm.nextStatus === 'completed'
                                  ? 'completed'
                                  : 'active'
                              } in Google Tasks.`
                            : `Update "${pendingConfirm.task.title}" to "${pendingConfirm.title.trim()}"${
                                pendingConfirm.dueDate ? ` (due ${pendingConfirm.dueDate})` : ''
                              }?`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setPendingConfirm(null)}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium border border-zinc-300 dark:border-[#2A3344] text-zinc-700 dark:text-zinc-200 hover:bg-zinc-100 dark:hover:bg-[#1E2635] cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => void executeConfirmedAction()}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold text-white cursor-pointer ${
                        pendingConfirm.kind === 'delete'
                          ? 'bg-red-600 hover:bg-red-500'
                          : 'bg-teal-600 hover:bg-teal-500'
                      }`}
                    >
                      {pendingConfirm.kind === 'delete'
                        ? 'Delete'
                        : pendingConfirm.kind === 'toggle'
                          ? pendingConfirm.nextStatus === 'completed'
                            ? 'Mark Complete'
                            : 'Reopen'
                          : 'Confirm Update'}
                    </button>
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
