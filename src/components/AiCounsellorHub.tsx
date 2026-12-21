import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  Copy,
  Database,
  History,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  Plus,
  Send,
  Sparkles,
  UserCheck,
  Volume2,
} from 'lucide-react';
import type { Assessment, Member } from '../types/ekasa.ts';
import { apiFetch, getAuthToken } from '../lib/apiClient.ts';
import {
  appendChatMessage,
  createChatSession,
  saveVoiceLog,
  subscribeChatMessages,
  subscribeChatSessions,
  subscribeVoiceLogs,
  subscribeWorkspaceRecords,
  syncMembersToFirestore,
  updateChatSessionMeta,
  type ChatModelTier,
  type ChatPersonaId,
  type FirestoreChatMessage,
  type FirestoreChatSession,
  type FirestoreVoiceLog,
  type FirestoreWorkspaceRecord,
  type LiveVoiceName,
} from '../lib/firestoreStore.ts';

interface AiCounsellorHubProps {
  members: Member[];
  assessments: Assessment[];
  workspaceUser: User | null;
  onSignInGoogle: () => void;
  onToast: (msg: string) => void;
}

interface LocalChatMsg {
  id: string;
  sender: 'user' | 'model';
  text: string;
  modelUsed: string;
}

interface VoiceTurn {
  id: string;
  speaker: 'you' | 'gemini';
  text: string;
}

const PERSONA_OPTIONS: Array<{ id: ChatPersonaId; label: string; hint: string }> = [
  {
    id: 'counsellor',
    label: 'EKASA Senior Counsellor',
    hint: 'Holistic DMIT, VAK, DISC & parent dialogue guidance',
  },
  {
    id: 'biometrics',
    label: 'Biometric Pattern Specialist',
    hint: '20 pattern codes, Core & Delta rules, and ATD angles',
  },
  {
    id: 'followup',
    label: 'Follow-up & Intake Coach',
    hint: '7–120d follow-ups, Counselling 1–3 & empathetic outreach',
  },
  {
    id: 'astrology',
    label: 'Astro-Numerology Advisor',
    hint: 'Vedic Kundli, Mahadasha, Moolank & Lo Shu Grid synthesis',
  },
];

const MODEL_TIER_OPTIONS: Array<{ id: ChatModelTier; label: string; desc: string }> = [
  { id: 'deep', label: 'Deep Reasoning (XHigh)', desc: 'Gemini 4 Hydrogen · Multi-factor synthesis' },
  { id: 'complex', label: 'Complex Interactive (High)', desc: 'Gemini 4 Hydrogen · Nuanced coaching' },
  { id: 'general', label: 'General Assistant', desc: 'Gemini 4 Hydrogen · Balanced everyday Q&A' },
  { id: 'fast', label: 'Fast Response', desc: 'Gemini 3.5 Flash Lite · Instant drafts' },
];

const VOICE_OPTIONS: LiveVoiceName[] = ['Zephyr', 'Kore', 'Puck', 'Charon', 'Fenrir'];

const QUICK_PROMPTS: Record<ChatPersonaId, string[]> = {
  counsellor: [
    'Explain an Accidental Whorl vs Double Loop gently to a parent.',
    'Suggest study habits for an Auditory-first Dove profile.',
    'How should we structure Counselling Session 2 after a 15-day gap?',
  ],
  biometrics: [
    'How do I distinguish W8 (Deep Pocket) from an Ulnar Loop (L)?',
    'Explain Core & Delta ridge counting on Left vs Right hands.',
    'When should an operator flag a scan for senior review?',
  ],
  followup: [
    'Write a warm 15-day check-in WhatsApp message after report delivery.',
    'Draft an encouraging invitation for BrainTap Session 2.',
    'How to follow up politely with a walk-in parent prospect?',
  ],
  astrology: [
    'Connect Lo Shu Missing 4 & 9 with practical daily planning habits.',
    'How to frame Rahu Mahadasha constructively during student counselling?',
    'Summarize how Moolank 3 complements an Eagle DMIT profile.',
  ],
};

function float32ToPcm16Base64(float32: Float32Array): string {
  const int16 = new Int16Array(float32.length);
  for (let i = 0; i < float32.length; i++) {
    const clamped = Math.max(-1, Math.min(1, float32[i]));
    int16[i] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7fff;
  }
  const bytes = new Uint8Array(int16.buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function pcm24kBase64ToFloat32(base64: string): Float32Array<ArrayBuffer> {
  const binary = atob(base64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  const view = new DataView(bytes.buffer);
  const sampleCount = Math.floor(bytes.byteLength / 2);
  const float32 = new Float32Array(new ArrayBuffer(sampleCount * 4));
  for (let i = 0; i < sampleCount; i++) {
    float32[i] = view.getInt16(i * 2, true) / 32768;
  }
  return float32;
}

export const AiCounsellorHub: React.FC<AiCounsellorHubProps> = ({
  members,
  assessments,
  workspaceUser,
  onSignInGoogle,
  onToast,
}) => {
  const [hubTab, setHubTab] = useState<'chat' | 'voice' | 'cloud'>('chat');
  const [persona, setPersona] = useState<ChatPersonaId>('counsellor');
  const [modelTier, setModelTier] = useState<ChatModelTier>('general');
  const [contextMemberId, setContextMemberId] = useState<string>('');

  // Multi-turn Chat state (Cloud-backed when signed in, local fallback otherwise)
  const [sessions, setSessions] = useState<FirestoreChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [cloudMessages, setCloudMessages] = useState<FirestoreChatMessage[]>([]);
  const [localMessages, setLocalMessages] = useState<LocalChatMsg[]>([
    {
      id: 'welcome-1',
      sender: 'model',
      text: 'Namaste! I am your EKASA Counsellor & Biometrics assistant. Choose a specialist role, pick reasoning depth, optionally attach a member profile, and ask anything.',
      modelUsed: 'gemini-4-hydrogen',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatBusy, setChatBusy] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  // Cloud Firestore records & voice logs
  const [voiceLogs, setVoiceLogs] = useState<FirestoreVoiceLog[]>([]);
  const [cloudRecords, setCloudRecords] = useState<FirestoreWorkspaceRecord[]>([]);
  const [syncBusy, setSyncBusy] = useState(false);

  // Live Voice (`gemini-3.8-live`) state & refs
  const [voiceName, setVoiceName] = useState<LiveVoiceName>('Zephyr');
  const [voiceStatus, setVoiceStatus] = useState<'idle' | 'connecting' | 'live' | 'error'>('idle');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [muted, setMuted] = useState(false);
  const [voiceTurns, setVoiceTurns] = useState<VoiceTurn[]>([]);
  const [liveTextInput, setLiveTextInput] = useState('');
  const [elapsedSec, setElapsedSec] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const inputCtxRef = useRef<AudioContext | null>(null);
  const outputCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const activeSourcesRef = useRef<AudioBufferSourceNode[]>([]);
  const mutedRef = useRef<boolean>(false);
  const voiceStartMsRef = useRef<number>(0);
  const voiceTurnsRef = useRef<VoiceTurn[]>([]);

  useEffect(() => {
    mutedRef.current = muted;
  }, [muted]);

  useEffect(() => {
    voiceTurnsRef.current = voiceTurns;
  }, [voiceTurns]);

  // Subscribe to Firestore collections only when authenticated with Firebase Auth
  useEffect(() => {
    if (!workspaceUser) {
      setSessions([]);
      setActiveSessionId(null);
      setCloudMessages([]);
      setVoiceLogs([]);
      setCloudRecords([]);
      return;
    }

    const unsubSessions = subscribeChatSessions(workspaceUser.uid, (rows) => {
      setSessions(rows);
      setActiveSessionId((cur) => cur || rows[0]?.id || null);
    });
    const unsubVoice = subscribeVoiceLogs(workspaceUser.uid, setVoiceLogs);
    const unsubRecords = subscribeWorkspaceRecords(workspaceUser.uid, setCloudRecords);

    return () => {
      unsubSessions();
      unsubVoice();
      unsubRecords();
    };
  }, [workspaceUser]);

  useEffect(() => {
    if (!workspaceUser || !activeSessionId) {
      setCloudMessages([]);
      return;
    }
    const unsub = subscribeChatMessages(workspaceUser.uid, activeSessionId, setCloudMessages);
    return () => unsub();
  }, [workspaceUser, activeSessionId]);

  const displayedMessages: LocalChatMsg[] = useMemo(() => {
    if (workspaceUser && activeSessionId) {
      return cloudMessages.map((m) => ({
        id: m.id,
        sender: m.sender,
        text: m.text,
        modelUsed: m.modelUsed,
      }));
    }
    return localMessages;
  }, [workspaceUser, activeSessionId, cloudMessages, localMessages]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [displayedMessages.length, chatBusy]);

  // Live voice elapsed timer
  useEffect(() => {
    if (voiceStatus !== 'live') return;
    const timer = window.setInterval(() => {
      setElapsedSec(Math.max(0, Math.round((Date.now() - voiceStartMsRef.current) / 1000)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [voiceStatus]);

  // Cleanup Live WebSocket & audio on unmount
  useEffect(() => {
    return () => {
      stopLiveVoice(false);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const activeMembers = useMemo(() => members.filter((m) => !m.dpdpDeleted), [members]);
  const selectedContextMember = useMemo(
    () => activeMembers.find((m) => m.id === contextMemberId),
    [activeMembers, contextMemberId]
  );

  const memberContextSummary = useMemo(() => {
    if (!selectedContextMember) return undefined;
    const assess = assessments.find((a) => a.memberId === selectedContextMember.id);
    const derivedStage =
      selectedContextMember.counselling1Status ||
      (selectedContextMember.reportGivenDate ? 'Report Sent' : assess?.dmitResults ? 'Analysed' : 'Active');
    const lines = [
      `Name: ${selectedContextMember.name} (${selectedContextMember.memberNo || 'New'}), Gender: ${selectedContextMember.gender}, City: ${selectedContextMember.city || 'N/A'}, Service: ${selectedContextMember.serviceTaken || 'EKASA'}, Stage: ${derivedStage}`,
    ];
    if (assess?.dmitResults) {
      const r = assess.dmitResults;
      const topMi = r.multipleIntelligences
        .slice(0, 3)
        .map((mi) => mi.label)
        .join(', ');
      lines.push(
        `DMIT: TFRC ${r.tfrc}, DISC ${r.disc.primary} (Eagle ${r.disc.distribution.Eagle}% / Peacock ${r.disc.distribution.Peacock}% / Dove ${r.disc.distribution.Dove}% / Owl ${r.disc.distribution.Owl}%), Primary VAK ${r.vak.primary}, Top MI: ${topMi}, Stream: ${r.streams.recommended}`
      );
    }
    return lines.join('\n');
  }, [selectedContextMember, assessments]);

  const handleStartNewThread = async () => {
    setChatError(null);
    if (!workspaceUser) {
      setLocalMessages([
        {
          id: `welcome-${Date.now()}`,
          sender: 'model',
          text: `Started a fresh ${PERSONA_OPTIONS.find((p) => p.id === persona)?.label} thread. How can I assist you?`,
          modelUsed: modelTier === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen',
        },
      ]);
      return;
    }

    const title = selectedContextMember
      ? `${selectedContextMember.name} · ${PERSONA_OPTIONS.find((p) => p.id === persona)?.label}`
      : `${PERSONA_OPTIONS.find((p) => p.id === persona)?.label}`;
    const newId = await createChatSession(
      workspaceUser.uid,
      persona,
      modelTier,
      title,
      selectedContextMember?.name
    );
    setActiveSessionId(newId);
    onToast('Created new cloud-saved chat thread.');
  };

  const handleSendChat = async (overrideText?: string) => {
    const trimmed = (overrideText ?? chatInput).trim();
    if (!trimmed || chatBusy) return;
    setChatInput('');
    setChatError(null);
    setChatBusy(true);

    let sessionId = activeSessionId;
    const activeModelLabel = modelTier === 'fast' ? 'gemini-3.1-flash-lite' : 'gemini-4-hydrogen';

    try {
      if (workspaceUser) {
        if (!sessionId) {
          sessionId = await createChatSession(
            workspaceUser.uid,
            persona,
            modelTier,
            trimmed.slice(0, 80),
            selectedContextMember?.name
          );
          setActiveSessionId(sessionId);
        } else {
          await updateChatSessionMeta(workspaceUser.uid, sessionId, {
            persona,
            modelTier,
            ...(selectedContextMember ? { memberContextName: selectedContextMember.name } : {}),
          });
        }
        await appendChatMessage(workspaceUser.uid, sessionId, 'user', trimmed, activeModelLabel);
      } else {
        setLocalMessages((prev) => [
          ...prev,
          { id: `u-${Date.now()}`, sender: 'user', text: trimmed, modelUsed: activeModelLabel },
        ]);
      }

      const historyPayload = [
        ...displayedMessages
          .filter((m) => !m.id.startsWith('welcome-'))
          .slice(-24)
          .map((m) => ({ role: m.sender, text: m.text })),
        { role: 'user' as const, text: trimmed },
      ];

      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: historyPayload,
          persona,
          modelTier,
          memberContext: memberContextSummary,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setChatError(json.error || 'Gemini chat failed.');
        return;
      }

      if (workspaceUser && sessionId) {
        await appendChatMessage(
          workspaceUser.uid,
          sessionId,
          'model',
          json.reply,
          json.modelUsed || activeModelLabel
        );
      } else {
        setLocalMessages((prev) => [
          ...prev,
          {
            id: `m-${Date.now()}`,
            sender: 'model',
            text: json.reply,
            modelUsed: json.modelUsed || activeModelLabel,
          },
        ]);
      }
    } catch (err) {
      setChatError(err instanceof Error ? err.message : 'Network error sending message.');
    } finally {
      setChatBusy(false);
    }
  };

  const clearAudioQueue = () => {
    for (const src of activeSourcesRef.current) {
      try {
        src.stop();
      } catch {
        // Ignore already stopped sources
      }
    }
    activeSourcesRef.current = [];
    if (outputCtxRef.current) {
      nextStartTimeRef.current = outputCtxRef.current.currentTime;
    } else {
      nextStartTimeRef.current = 0;
    }
  };

  const play24kPcmChunk = (base64Audio: string) => {
    const ctx = outputCtxRef.current;
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      void ctx.resume();
    }
    const samples = pcm24kBase64ToFloat32(base64Audio);
    if (!samples.length) return;
    const audioBuffer = ctx.createBuffer(1, samples.length, 24000);
    audioBuffer.copyToChannel(samples, 0);

    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.connect(ctx.destination);

    const now = ctx.currentTime;
    const startAt = Math.max(now, nextStartTimeRef.current);
    source.start(startAt);
    nextStartTimeRef.current = startAt + audioBuffer.duration;
    activeSourcesRef.current.push(source);
    source.onended = () => {
      activeSourcesRef.current = activeSourcesRef.current.filter((s) => s !== source);
    };
  };

  const appendVoiceTurn = (speaker: 'you' | 'gemini', text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setVoiceTurns((prev) => {
      const last = prev[prev.length - 1];
      if (last && last.speaker === speaker) {
        const updated = [...prev];
        updated[updated.length - 1] = {
          ...last,
          text: `${last.text} ${clean}`.replace(/\s+/g, ' ').trim(),
        };
        return updated;
      }
      return [...prev, { id: `vt-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`, speaker, text: clean }];
    });
  };

  const stopLiveVoice = async (persistLog = true) => {
    if (processorRef.current) {
      processorRef.current.disconnect();
      processorRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (inputCtxRef.current) {
      try {
        await inputCtxRef.current.close();
      } catch {
        // Ignore close
      }
      inputCtxRef.current = null;
    }
    clearAudioQueue();
    if (outputCtxRef.current) {
      try {
        await outputCtxRef.current.close();
      } catch {
        // Ignore close
      }
      outputCtxRef.current = null;
    }
    if (wsRef.current) {
      try {
        wsRef.current.close();
      } catch {
        // Ignore close
      }
      wsRef.current = null;
    }

    const duration = voiceStartMsRef.current
      ? Math.max(1, Math.round((Date.now() - voiceStartMsRef.current) / 1000))
      : elapsedSec;
    const turns = voiceTurnsRef.current;

    setVoiceStatus('idle');
    setMuted(false);

    if (persistLog && workspaceUser && turns.length > 0) {
      const summary = turns
        .slice(-6)
        .map((t) => `${t.speaker === 'you' ? 'User' : 'Gemini'}: ${t.text}`)
        .join(' | ');
      try {
        await saveVoiceLog(
          workspaceUser.uid,
          persona,
          voiceName,
          duration,
          summary,
          turns.length
        );
        onToast('Saved Gemini Live voice log to Firestore.');
      } catch (err) {
        console.error('Could not save voice log:', err);
      }
    }
  };

  const startLiveVoice = async () => {
    if (voiceStatus === 'connecting' || voiceStatus === 'live') return;
    setVoiceError(null);
    setVoiceTurns([]);
    setElapsedSec(0);
    setVoiceStatus('connecting');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: { channelCount: 1, sampleRate: 16000, echoCancellation: true, noiseSuppression: true },
      });
      streamRef.current = stream;

      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      inputCtxRef.current = inputCtx;
      outputCtxRef.current = outputCtx;
      nextStartTimeRef.current = outputCtx.currentTime;

      const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const qs = new URLSearchParams({
        persona,
        voice: voiceName,
        ...(getAuthToken() ? { token: getAuthToken()! } : {}),
        ...(selectedContextMember ? { member: selectedContextMember.name } : {}),
      });
      const ws = new WebSocket(`${wsProto}//${window.location.host}/api/live-voice?${qs.toString()}`);
      wsRef.current = ws;

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as {
            type: string;
            data?: string;
            text?: string;
            message?: string;
          };
          if (msg.type === 'ready') {
            voiceStartMsRef.current = Date.now();
            setVoiceStatus('live');
          } else if (msg.type === 'audio' && msg.data) {
            play24kPcmChunk(msg.data);
          } else if (msg.type === 'inputTranscript' && msg.text) {
            appendVoiceTurn('you', msg.text);
          } else if (msg.type === 'outputTranscript' && msg.text) {
            appendVoiceTurn('gemini', msg.text);
          } else if (msg.type === 'interrupted') {
            clearAudioQueue();
          } else if (msg.type === 'error') {
            setVoiceError(msg.message || 'Live Voice connection failed.');
            setVoiceStatus('error');
          } else if (msg.type === 'closed') {
            setVoiceStatus((s) => (s === 'live' ? 'idle' : s));
          }
        } catch {
          // Ignore invalid JSON
        }
      };

      ws.onerror = () => {
        setVoiceError('WebSocket connection to Live Voice server failed.');
        setVoiceStatus('error');
      };

      ws.onclose = () => {
        setVoiceStatus((s) => (s === 'live' || s === 'connecting' ? 'idle' : s));
      };

      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;
      source.connect(processor);
      processor.connect(inputCtx.destination);

      processor.onaudioprocess = (e) => {
        if (mutedRef.current) return;
        const socket = wsRef.current;
        if (!socket || socket.readyState !== WebSocket.OPEN) return;
        const pcmBase64 = float32ToPcm16Base64(e.inputBuffer.getChannelData(0));
        socket.send(JSON.stringify({ type: 'audio', data: pcmBase64 }));
      };
    } catch (err) {
      setVoiceError(
        err instanceof Error
          ? err.message
          : 'Microphone access or audio setup failed. Please allow microphone permission.'
      );
      setVoiceStatus('error');
      void stopLiveVoice(false);
    }
  };

  const handleSendLiveText = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = liveTextInput.trim();
    if (!txt || !wsRef.current || wsRef.current.readyState !== WebSocket.OPEN) return;
    wsRef.current.send(JSON.stringify({ type: 'text', text: txt }));
    appendVoiceTurn('you', txt);
    setLiveTextInput('');
  };

  const handleSyncToFirestore = async () => {
    if (!workspaceUser) {
      onSignInGoogle();
      return;
    }
    setSyncBusy(true);
    try {
      const count = await syncMembersToFirestore(workspaceUser.uid, members, assessments);
      onToast(`Synced ${count} member records to Cloud Firestore.`);
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'Cloud sync failed');
    } finally {
      setSyncBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header & Cloud Auth Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7DFCF] pb-4">
        <div>
          <p className="text-[12px] font-semibold uppercase tracking-wider text-[#6B1E24]">
            Gemini Counsellor Chat · Gemini 3.8 Live Voice · Cloud Firestore Sync
          </p>
          <h1 className="font-display text-[26px] font-semibold text-[#1A1A1A]">
            AI Counsellor, Voice &amp; Cloud Hub
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {workspaceUser ? (
            <div className="flex items-center gap-2 rounded-lg border border-[#2E7D4F]/30 bg-[#2E7D4F]/10 px-3 py-1.5 text-[12.5px] text-[#2E7D4F]">
              <UserCheck className="h-4 w-4 shrink-0" />
              <span className="font-medium">
                Cloud Sync Active ({workspaceUser.email})
              </span>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#6B1E24] bg-[#F3E6E4] px-3.5 py-2 text-[12.5px] font-medium text-[#6B1E24] hover:bg-[#6B1E24] hover:text-white whitespace-nowrap transition"
            >
              <Cloud className="h-4 w-4" />
              Sign in with Google to Save History
            </button>
          )}
        </div>
      </div>

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex rounded-xl border border-[#E7DFCF] bg-white p-1">
          <button
            type="button"
            onClick={() => setHubTab('chat')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-medium whitespace-nowrap transition ${
              hubTab === 'chat' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C] hover:text-[#1A1A1A]'
            }`}
          >
            <MessageSquare className="h-4 w-4" />
            Multi-Turn Gemini Chat
          </button>
          <button
            type="button"
            onClick={() => setHubTab('voice')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-medium whitespace-nowrap transition ${
              hubTab === 'voice' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C] hover:text-[#1A1A1A]'
            }`}
          >
            <Mic className="h-4 w-4" />
            Live Voice (Gemini 3.8 Live)
          </button>
          <button
            type="button"
            onClick={() => setHubTab('cloud')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[13px] font-medium whitespace-nowrap transition ${
              hubTab === 'cloud' ? 'bg-[#6B1E24] text-white' : 'text-[#6E655C] hover:text-[#1A1A1A]'
            }`}
          >
            <Database className="h-4 w-4" />
            Cloud Records &amp; Voice Logs
          </button>
        </div>

        {/* Shared Member Context Selector */}
        <div className="flex items-center gap-2">
          <label className="text-[12px] font-medium text-[#6E655C] whitespace-nowrap">
            Member Context:
          </label>
          <select
            value={contextMemberId}
            onChange={(e) => setContextMemberId(e.target.value)}
            className="min-w-[210px] rounded-lg border border-[#E7DFCF] bg-white px-3 py-1.5 text-[12.5px] text-[#1A1A1A]"
          >
            <option value="">General Studio Consultation</option>
            {activeMembers.slice(0, 60).map((m) => (
              <option key={m.id} value={m.id}>
                {m.memberNo} — {m.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* TAB 1: MULTI-TURN GEMINI CHATBOT */}
      {hubTab === 'chat' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Rail: Roles, Reasoning Depth & Saved Threads */}
          <div className="space-y-4 lg:col-span-4">
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-[16px] font-semibold text-[#1A1A1A]">
                  Assistant Role &amp; Model
                </h2>
                <button
                  type="button"
                  onClick={handleStartNewThread}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#6B1E24] px-2.5 py-1 text-[12px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                >
                  <Plus className="h-3.5 w-3.5" />
                  New Chat
                </button>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                  Chatbot Persona (System Instruction)
                </label>
                <select
                  value={persona}
                  onChange={(e) => setPersona(e.target.value as ChatPersonaId)}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13px] font-medium text-[#1A1A1A]"
                >
                  {PERSONA_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <p className="mt-1 text-[11.5px] text-[#6E655C]">
                  {PERSONA_OPTIONS.find((p) => p.id === persona)?.hint}
                </p>
              </div>

              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                  Reasoning &amp; Speed Mode
                </label>
                <div className="grid grid-cols-1 gap-1.5">
                  {MODEL_TIER_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setModelTier(opt.id)}
                      className={`rounded-lg border px-3 py-2 text-left transition ${
                        modelTier === opt.id
                          ? 'border-[#6B1E24] bg-[#F3E6E4]/70 text-[#1A1A1A]'
                          : 'border-[#E7DFCF] bg-[#FAF6EF]/50 text-[#6E655C] hover:border-[#8A7F72]'
                      }`}
                    >
                      <p className="text-[12.5px] font-semibold text-[#1A1A1A]">{opt.label}</p>
                      <p className="text-[11px] text-[#6E655C]">{opt.desc}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Cloud Chat Sessions */}
            <div className="rounded-xl border border-[#E7DFCF] bg-white p-4">
              <div className="mb-2 flex items-center justify-between">
                <h3 className="flex items-center gap-1.5 font-display text-[15px] font-semibold text-[#1A1A1A]">
                  <History className="h-4 w-4 text-[#6B1E24]" />
                  Saved Conversations
                </h3>
                <span className="font-mono-num text-[11px] text-[#6E655C]">
                  {workspaceUser ? `${sessions.length} saved` : 'Local'}
                </span>
              </div>

              {!workspaceUser ? (
                <div className="rounded-lg border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-3 text-[12px] text-[#6E655C]">
                  Sign in with Google above to automatically save multi-turn chat threads to Firestore.
                </div>
              ) : sessions.length === 0 ? (
                <p className="text-[12px] text-[#6E655C]">
                  Send your first message to create a persisted thread.
                </p>
              ) : (
                <div className="max-h-56 space-y-1.5 overflow-y-auto">
                  {sessions.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setActiveSessionId(s.id);
                        setPersona(s.persona);
                        setModelTier(s.modelTier);
                      }}
                      className={`w-full rounded-lg border px-3 py-2 text-left transition ${
                        activeSessionId === s.id
                          ? 'border-[#6B1E24] bg-[#F3E6E4]'
                          : 'border-[#E7DFCF] bg-[#FAF6EF]/50 hover:bg-[#FAF6EF]'
                      }`}
                    >
                      <p className="truncate text-[12.5px] font-semibold text-[#1A1A1A]">
                        {s.title}
                      </p>
                      <p className="font-mono-num text-[11px] text-[#6E655C]">
                        {s.persona} · {s.modelTier}
                        {s.memberContextName ? ` · ${s.memberContextName}` : ''}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Scrollable Multi-Turn Conversation Thread */}
          <div className="flex h-[620px] flex-col overflow-hidden rounded-xl border border-[#E7DFCF] bg-white lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E7DFCF] bg-[#FAF6EF] px-4 py-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-[#6B1E24]" />
                <span className="text-[13px] font-semibold text-[#1A1A1A]">
                  {PERSONA_OPTIONS.find((p) => p.id === persona)?.label}
                </span>
                {selectedContextMember && (
                  <span className="font-mono-num text-[11.5px] text-[#6B1E24]">
                    · Context: {selectedContextMember.name}
                  </span>
                )}
              </div>
              <span className="font-mono-num text-[11.5px] text-[#6E655C]">
                {MODEL_TIER_OPTIONS.find((m) => m.id === modelTier)?.label}
              </span>
            </div>

            {/* Scrollable Messages */}
            <div ref={chatScrollRef} className="flex-1 space-y-3 overflow-y-auto p-4">
              {displayedMessages.length === 0 && (
                <div className="rounded-xl border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-4 text-[13px] text-[#6E655C]">
                  Ask a question or pick one of the quick prompts below to start this thread.
                </div>
              )}

              {displayedMessages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-xl border px-4 py-3 text-[13.5px] leading-relaxed ${
                      msg.sender === 'user'
                        ? 'border-[#6B1E24] bg-[#6B1E24] text-white'
                        : 'border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    <div className="mb-1 flex items-center justify-between gap-4 text-[11px] opacity-80">
                      <span className="font-semibold">
                        {msg.sender === 'user' ? 'You' : PERSONA_OPTIONS.find((p) => p.id === persona)?.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num">{msg.modelUsed}</span>
                        {msg.sender === 'model' && (
                          <button
                            type="button"
                            onClick={() => {
                              void navigator.clipboard.writeText(msg.text);
                              setCopiedId(msg.id);
                              setTimeout(() => setCopiedId(null), 1800);
                            }}
                            className="rounded p-0.5 hover:bg-black/5"
                            title="Copy response"
                          >
                            {copiedId === msg.id ? (
                              <Check className="h-3 w-3 text-[#2E7D4F]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                    <div className="whitespace-pre-wrap">{msg.text}</div>
                  </div>
                </div>
              ))}

              {chatBusy && (
                <div className="flex justify-start">
                  <div className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] px-4 py-3 text-[13px] text-[#6E655C]">
                    Thinking with {modelTier === 'fast' ? 'Gemini 3.1 Flash Lite' : 'Gemini 4 Hydrogen'}…
                  </div>
                </div>
              )}
            </div>

            {chatError && (
              <div className="mx-4 mb-2 rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] px-3 py-2 text-[12.5px] text-[#B42318]">
                {chatError}
              </div>
            )}

            {/* Quick Starters + Composer */}
            <div className="border-t border-[#E7DFCF] bg-white p-3 space-y-2.5">
              <div className="flex flex-wrap gap-1.5">
                {QUICK_PROMPTS[persona].map((q) => (
                  <button
                    key={q}
                    type="button"
                    disabled={chatBusy}
                    onClick={() => handleSendChat(q)}
                    className="rounded-md border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-1 text-[11.5px] text-[#1A1A1A] hover:border-[#6B1E24] disabled:opacity-50"
                  >
                    {q}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleSendChat();
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Ask a counselling, pattern, or follow-up question…"
                  className="flex-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3.5 py-2.5 text-[13.5px] outline-none focus:border-[#6B1E24]"
                />
                <button
                  type="submit"
                  disabled={chatBusy || !chatInput.trim()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50 whitespace-nowrap"
                >
                  <Send className="h-4 w-4" />
                  Send
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REAL-TIME VOICE CONVERSATIONS (GEMINI 3.8 LIVE) */}
      {hubTab === 'voice' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4 lg:col-span-5">
            <div>
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                Real-Time Audio Stream · gemini-3.8-live
              </p>
              <h2 className="mt-0.5 font-display text-[20px] font-semibold text-[#1A1A1A]">
                Live Voice Counselling Studio
              </h2>
              <p className="mt-1 text-[12.5px] text-[#6E655C]">
                Speak naturally in real time to practice parent counselling, ask about fingerprint patterns, or brainstorm follow-up plans.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                  Counsellor Persona
                </label>
                <select
                  value={persona}
                  disabled={voiceStatus === 'live' || voiceStatus === 'connecting'}
                  onChange={(e) => setPersona(e.target.value as ChatPersonaId)}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-2 text-[12.5px]"
                >
                  {PERSONA_OPTIONS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[12px] font-medium text-[#6E655C]">
                  Studio Voice
                </label>
                <select
                  value={voiceName}
                  disabled={voiceStatus === 'live' || voiceStatus === 'connecting'}
                  onChange={(e) => setVoiceName(e.target.value as LiveVoiceName)}
                  className="w-full rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-2.5 py-2 text-[12.5px]"
                >
                  {VOICE_OPTIONS.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-4 text-center space-y-3">
              <div className="flex items-center justify-center gap-2 text-[13px] font-semibold text-[#1A1A1A]">
                <Volume2
                  className={`h-5 w-5 ${
                    voiceStatus === 'live' ? 'text-[#2E7D4F]' : 'text-[#6B1E24]'
                  }`}
                />
                <span>
                  {voiceStatus === 'idle' && 'Ready to Connect'}
                  {voiceStatus === 'connecting' && 'Connecting microphone & Gemini Live…'}
                  {voiceStatus === 'live' && `Live Conversation Active · ${elapsedSec}s`}
                  {voiceStatus === 'error' && 'Voice Connection Interrupted'}
                </span>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2">
                {voiceStatus !== 'live' && voiceStatus !== 'connecting' ? (
                  <button
                    type="button"
                    onClick={startLiveVoice}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#6B1E24] px-5 py-2.5 text-[13.5px] font-medium text-white hover:bg-[#4F1519] whitespace-nowrap"
                  >
                    <Mic className="h-4 w-4" />
                    Start Live Voice Session
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setMuted((m) => !m)}
                      className={`inline-flex items-center gap-1.5 rounded-lg border px-4 py-2.5 text-[13px] font-medium whitespace-nowrap ${
                        muted
                          ? 'border-[#B7791F] bg-[#F6ECC9] text-[#4F1519]'
                          : 'border-[#E7DFCF] bg-white text-[#1A1A1A]'
                      }`}
                    >
                      {muted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                      {muted ? 'Unmute Mic' : 'Mute Mic'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void stopLiveVoice(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#B42318] px-4 py-2.5 text-[13px] font-medium text-white hover:bg-[#911b12] whitespace-nowrap"
                    >
                      <PhoneOff className="h-4 w-4" />
                      End &amp; Save Log
                    </button>
                  </>
                )}
              </div>

              {voiceError && (
                <p className="rounded-lg border border-[#B42318]/40 bg-[#FEF2F2] p-2 text-[12px] text-[#B42318]">
                  {voiceError}
                </p>
              )}
            </div>
          </div>

          {/* Right: Live Voice Transcripts */}
          <div className="flex h-[520px] flex-col overflow-hidden rounded-xl border border-[#E7DFCF] bg-white lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#E7DFCF] bg-[#FAF6EF] px-4 py-3">
              <span className="text-[13px] font-semibold text-[#1A1A1A]">
                Real-Time Voice Transcript
              </span>
              <span className="font-mono-num text-[11.5px] text-[#6E655C]">
                16kHz In · 24kHz Out
              </span>
            </div>

            <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
              {voiceTurns.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center text-[13px] text-[#6E655C]">
                  <Mic className="mb-2 h-6 w-6 text-[#6B1E24]/60" />
                  <p>Start a live session and speak naturally—transcriptions appear here in real time.</p>
                </div>
              ) : (
                voiceTurns.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-xl border px-3.5 py-2.5 text-[13px] ${
                      t.speaker === 'you'
                        ? 'ml-10 border-[#6B1E24]/30 bg-[#F3E6E4]/60 text-[#1A1A1A]'
                        : 'mr-10 border-[#E7DFCF] bg-[#FAF6EF] text-[#1A1A1A]'
                    }`}
                  >
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-[#6B1E24]">
                      {t.speaker === 'you' ? 'You (Mic)' : `Gemini Live (${voiceName})`}
                    </p>
                    <p className="mt-0.5 leading-relaxed">{t.text}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleSendLiveText}
              className="flex items-center gap-2 border-t border-[#E7DFCF] bg-white p-3"
            >
              <input
                type="text"
                disabled={voiceStatus !== 'live'}
                value={liveTextInput}
                onChange={(e) => setLiveTextInput(e.target.value)}
                placeholder={
                  voiceStatus === 'live'
                    ? 'Optionally type a follow-up hint into the live voice session…'
                    : 'Start live voice session to talk or send live prompts…'
                }
                className="flex-1 rounded-lg border border-[#E7DFCF] bg-[#FAF6EF] px-3 py-2 text-[13px] outline-none focus:border-[#6B1E24] disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={voiceStatus !== 'live' || !liveTextInput.trim()}
                className="rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-40 whitespace-nowrap"
              >
                Send Prompt
              </button>
            </form>
          </div>
        </div>
      )}

      {/* TAB 3: CLOUD FIRESTORE PERSISTENCE & VOICE LOGS */}
      {hubTab === 'cloud' && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                  Firestore Member Snapshots
                </h2>
                <p className="text-[12px] text-[#6E655C]">
                  Sync member records &amp; DMIT summaries securely under your Google account
                </p>
              </div>
              <button
                type="button"
                disabled={syncBusy}
                onClick={handleSyncToFirestore}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#6B1E24] px-3.5 py-2 text-[12.5px] font-medium text-white hover:bg-[#4F1519] disabled:opacity-50 whitespace-nowrap"
              >
                <Cloud className="h-4 w-4" />
                {syncBusy
                  ? 'Syncing…'
                  : workspaceUser
                  ? 'Sync Members to Firestore'
                  : 'Sign in & Sync'}
              </button>
            </div>

            {!workspaceUser ? (
              <div className="rounded-xl border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-5 text-[13px] text-[#6E655C]">
                Sign in with Google to view and sync your private EKASA records in Firestore.
              </div>
            ) : cloudRecords.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-5 text-[13px] text-[#6E655C]">
                No cloud snapshots yet. Click &ldquo;Sync Members to Firestore&rdquo; to back up active records.
              </div>
            ) : (
              <div className="max-h-96 divide-y divide-[#E7DFCF] overflow-y-auto rounded-lg border border-[#E7DFCF]">
                {cloudRecords.map((rec) => (
                  <div key={rec.id} className="p-3 text-[13px]">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-[#1A1A1A]">
                        {rec.name}{' '}
                        <span className="font-mono-num text-[11.5px] text-[#6B1E24]">
                          ({rec.memberNo})
                        </span>
                      </span>
                      <span className="font-mono-num text-[11.5px] text-[#6E655C]">
                        {rec.status}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[12px] text-[#6E655C]">
                      {rec.serviceTaken} · {rec.city}
                      {typeof rec.tfrc === 'number' ? ` · TFRC ${rec.tfrc}` : ''}
                    </p>
                    {rec.assessmentSummary && (
                      <p className="mt-1 text-[11.5px] text-[#4F1519]">{rec.assessmentSummary}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E7DFCF] bg-white p-5 space-y-4">
            <div>
              <h2 className="font-display text-[18px] font-semibold text-[#1A1A1A]">
                Saved Live Voice Session Logs
              </h2>
              <p className="text-[12px] text-[#6E655C]">
                Transcript summaries saved automatically after ending a Live Voice call
              </p>
            </div>

            {!workspaceUser ? (
              <div className="rounded-xl border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-5 text-[13px] text-[#6E655C]">
                Sign in with Google to save and review Live Voice transcripts across sessions.
              </div>
            ) : voiceLogs.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E7DFCF] bg-[#FAF6EF] p-5 text-[13px] text-[#6E655C]">
                No voice session logs saved yet. Start a Live Voice session and click &ldquo;End &amp; Save Log&rdquo;.
              </div>
            ) : (
              <div className="max-h-96 space-y-2.5 overflow-y-auto">
                {voiceLogs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl border border-[#E7DFCF] bg-[#FAF6EF] p-3.5 text-[13px]"
                  >
                    <div className="flex items-center justify-between text-[11.5px]">
                      <span className="font-semibold text-[#6B1E24]">
                        {log.persona} · Voice {log.voiceName}
                      </span>
                      <span className="font-mono-num text-[#6E655C]">
                        {log.durationSec}s · {log.transcriptCount} turns
                      </span>
                    </div>
                    <p className="mt-1.5 text-[12.5px] leading-relaxed text-[#1A1A1A]">
                      {log.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
