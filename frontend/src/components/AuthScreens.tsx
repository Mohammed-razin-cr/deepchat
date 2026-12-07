import { useId, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowsLeftRight,
  At,
  ChatsTeardrop,
  Eye,
  EyeSlash,
  LockKey,
  MagnifyingGlass,
  ShieldCheck,
  Sparkle,
  UserPlus,
} from '@phosphor-icons/react';
import { api } from '../api';
import type { Account, User } from '../types';
import { getServerBaseUrl, isNativeApp, setServerBaseUrl } from '../utils/serverUrl';
import { AuroraBackground } from './ui/AuroraBackground';

interface AuthScreensProps {
  mode: 'setup' | 'login' | 'join';
  joinCode?: string;
  accountName?: string;
  onAuthenticated: (user: User, account?: Account) => void;
  onSwitchToLogin?: () => void;
}

export function AuthScreens({ mode, joinCode, accountName, onAuthenticated, onSwitchToLogin }: AuthScreensProps) {
  const [activeTab, setActiveTab] = useState<'login' | 'join' | 'setup'>(mode);
  const [workspaceName, setWorkspaceName] = useState(accountName || 'DeepChat');
  const [inviteInput, setInviteInput] = useState(joinCode || '');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [serverInput, setServerInput] = useState(() => getServerBaseUrl() || 'http://10.0.2.2:3000');
  const [editingServer, setEditingServer] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const emailInputRef = useRef<HTMLInputElement>(null);
  const idPrefix = useId();
  const workspaceId = `${idPrefix}-workspace`;
  const nameId = `${idPrefix}-name`;
  const emailId = `${idPrefix}-email`;
  const inviteId = `${idPrefix}-invite`;
  const passwordId = `${idPrefix}-password`;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (activeTab === 'setup') {
        const res = await api.firstRun({
          account_name: workspaceName.trim(),
          name: name.trim(),
          email_address: email.trim(),
          password,
        });
        onAuthenticated(res.user, res.account);
      } else if (activeTab === 'join') {
        const code = inviteInput.trim() || joinCode || '';
        if (!code) {
          throw new Error('Please enter an invite code');
        }
        const res = await api.joinAccount(code, {
          name: name.trim(),
          email_address: email.trim(),
          password,
        });
        onAuthenticated(res.user);
      } else {
        const res = await api.login({ email_address: email.trim(), password });
        onAuthenticated(res.user);
      }
    } catch (err) {
      setError(err instanceof Error && err.message ? err.message : 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuroraBackground>
      <header className="w-full max-w-7xl mx-auto px-5 sm:px-8 pt-5 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-4 sm:gap-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-rose-500/25 via-red-500/20 to-pink-500/25 border border-rose-400/40 flex items-center justify-center text-rose-300 shadow-sm shadow-rose-500/30">
              <ChatsTeardrop size={19} weight="duotone" />
            </div>
            <span className="text-base font-bold tracking-tight text-white">
              {accountName || 'DeepChat'}
            </span>
          </div>

          <nav
            aria-label="Authentication mode"
            className="hidden sm:flex items-center p-1 rounded-full bg-[#1B050E]/85 border border-rose-300/18 backdrop-blur-xl text-xs font-medium shadow-lg shadow-black/25"
          >
            <button
              type="button"
              onClick={() => {
                setError('');
                setActiveTab(mode === 'setup' ? 'setup' : 'login');
              }}
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                activeTab === 'login' || activeTab === 'setup'
                  ? 'bg-gradient-to-r from-[#580E27] to-[#7A1334] text-white border border-rose-300/30 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ArrowsLeftRight size={13} weight="bold" />
              {mode === 'setup' ? 'Setup' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => {
                setError('');
                setActiveTab('join');
              }}
              className={`px-3.5 py-1.5 rounded-full transition cursor-pointer ${
                activeTab === 'join'
                  ? 'bg-gradient-to-r from-[#580E27] to-[#7A1334] text-white border border-rose-300/30 shadow-xs'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Join Invite
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden md:flex items-center gap-2 pl-3.5 pr-1.5 py-1 rounded-full bg-[#1B050E]/85 border border-rose-300/18 text-xs text-slate-300">
            <MagnifyingGlass size={13} className="text-rose-200/70" />
            <input
              type="text"
              value={inviteInput}
              onChange={(e) => {
                setInviteInput(e.target.value);
                if (e.target.value.trim()) setActiveTab('join');
              }}
              placeholder="Paste invite code..."
              aria-label="Quick invite code lookup"
              className="bg-transparent w-40 text-xs text-white placeholder-rose-200/45 focus:outline-none"
            />
            <span className="w-6 h-6 rounded-full bg-gradient-to-br from-pink-400 via-rose-500 to-red-600 flex items-center justify-center text-white shadow shadow-rose-500/45">
              <span className="w-2 h-2 rounded-full bg-white" />
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              setError('');
              if (inviteInput.trim()) {
                setActiveTab('join');
              } else {
                if (activeTab === 'join' && onSwitchToLogin) onSwitchToLogin();
                setActiveTab(mode === 'setup' ? 'setup' : 'login');
              }
              emailInputRef.current?.focus();
            }}
            className="px-5 py-2 rounded-full bg-white hover:bg-rose-50 text-[#19030A] text-xs font-bold shadow-lg shadow-white/15 transition cursor-pointer"
          >
            Connect
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col items-center justify-center px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 16, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          className="w-full max-w-[424px]"
        >
          <form onSubmit={handleSubmit} className="relative">
            <div className="relative rounded-[30px] bg-[#16040C]/60 backdrop-blur-2xl border border-rose-200/18 shadow-[0_28px_80px_-14px_rgba(12,1,6,0.92),inset_0_1px_0_rgba(254,205,211,0.16)] p-3.5 pb-9 overflow-visible">
              {/* Luminous crimson-red-pink horizon beam glowing through the center notch seam */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute left-1/2 top-[50%] -translate-x-1/2 -translate-y-1/2 w-[88%] h-24 rounded-full blur-2xl"
                style={{
                  background:
                    'radial-gradient(ellipse at center, rgba(251, 113, 133, 0.36) 0%, rgba(225, 29, 72, 0.22) 45%, rgba(236, 72, 153, 0.14) 70%, transparent 80%)',
                }}
              />

              {/* Top Card Pill Tabs */}
              <div className="relative z-10 flex items-center justify-between gap-2 mb-3 px-1">
                <div className="flex items-center p-1 rounded-full bg-[#120309]/75 border border-rose-300/15 text-xs font-medium">
                  {mode === 'setup' && (
                    <button
                      type="button"
                      onClick={() => {
                        setError('');
                        setActiveTab('setup');
                      }}
                      className={`px-3.5 py-1 rounded-full transition cursor-pointer ${
                        activeTab === 'setup'
                          ? 'bg-gradient-to-r from-[#5F102B] to-[#831538] text-white border border-rose-300/25 shadow-xs'
                          : 'text-slate-300 hover:text-white'
                      }`}
                    >
                      Setup
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setActiveTab('login');
                    }}
                    className={`px-3.5 py-1 rounded-full transition cursor-pointer ${
                      activeTab === 'login'
                        ? 'bg-gradient-to-r from-[#5F102B] to-[#831538] text-white border border-rose-300/25 shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError('');
                      setActiveTab('join');
                    }}
                    className={`px-3.5 py-1 rounded-full transition cursor-pointer ${
                      activeTab === 'join'
                        ? 'bg-gradient-to-r from-[#5F102B] to-[#831538] text-white border border-rose-300/25 shadow-xs'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    Join
                  </button>
                </div>

                <span className="text-[11px] font-medium text-rose-200/75 pr-1.5">
                  {accountName || 'DeepChat'}
                </span>
              </div>

              {error && (
                <div
                  role="alert"
                  className="relative z-10 mb-3 px-3.5 py-2.5 rounded-2xl bg-rose-500/15 border border-rose-400/35 text-rose-200 text-xs flex items-center gap-2"
                >
                  <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full bg-rose-400 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Dual Sculpted Translucent Sub-Panels */}
              <div className="relative z-10 space-y-1.5">
                {/* Top Sub-Panel: Identity / Account */}
                <div className="auth-subpanel auth-notch-top rounded-[22px] p-4 pb-5 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-2">
                    <label htmlFor={emailId} className="block text-xs font-medium text-slate-300/85">
                      {activeTab === 'setup' ? 'Workspace & Admin' : activeTab === 'join' ? 'New Member' : 'Account'}
                    </label>

                    {activeTab === 'setup' && (
                      <div>
                        <label htmlFor={workspaceId} className="sr-only">
                          Workspace Name
                        </label>
                        <input
                          id={workspaceId}
                          name="organization"
                          type="text"
                          required
                          autoComplete="organization"
                          enterKeyHint="next"
                          value={workspaceName}
                          onChange={(e) => setWorkspaceName(e.target.value)}
                          placeholder="Workspace Name"
                          className="w-full bg-transparent text-base font-semibold text-white placeholder-slate-400/65 focus:outline-none border-b border-rose-300/18 pb-1"
                        />
                      </div>
                    )}

                    {(activeTab === 'setup' || activeTab === 'join') && (
                      <div>
                        <label htmlFor={nameId} className="sr-only">
                          Full Name
                        </label>
                        <input
                          id={nameId}
                          name="fullname"
                          type="text"
                          required
                          autoComplete="name"
                          enterKeyHint="next"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          placeholder="Your Name"
                          className="w-full bg-transparent text-base font-medium text-white placeholder-slate-400/65 focus:outline-none border-b border-rose-300/18 pb-1"
                        />
                      </div>
                    )}

                    <input
                      ref={emailInputRef}
                      id={emailId}
                      name="email"
                      type="email"
                      required
                      autoComplete="username"
                      spellCheck={false}
                      enterKeyHint="next"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="alex@deepchat.local"
                      className="w-full bg-transparent text-[20px] leading-snug font-medium text-white placeholder-slate-400/60 focus:outline-none tracking-tight"
                    />
                  </div>

                  {/* Clean Vertical Side Capsule (matching reference selector capsule) */}
                  <div className="shrink-0 w-14 py-2.5 rounded-2xl bg-[#320817]/75 border border-rose-200/16 flex flex-col items-center justify-center gap-1 shadow-inner">
                    <span className="w-7 h-7 rounded-full bg-rose-500/20 border border-rose-300/28 flex items-center justify-center text-rose-200">
                      <At size={15} weight="bold" />
                    </span>
                    <span className="text-[10px] font-bold tracking-wider text-rose-100/90">EMAIL</span>
                  </div>
                </div>

                {/* Floating Center Lock Orb inside sculpted notch */}
                <div className="relative z-20 flex justify-center -my-5 pointer-events-none">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#F43F5E] via-[#E11D48] to-[#EC4899] border border-pink-200/50 flex items-center justify-center text-white shadow-[0_0_26px_rgba(244,63,94,0.8)]">
                    {activeTab === 'join' ? (
                      <UserPlus size={16} weight="bold" />
                    ) : activeTab === 'setup' ? (
                      <Sparkle size={16} weight="fill" />
                    ) : (
                      <LockKey size={16} weight="fill" />
                    )}
                  </div>
                </div>

                {/* Bottom Sub-Panel: Security / Password */}
                <div className="auth-subpanel-dark auth-notch-bottom rounded-[22px] p-4 pt-5 flex items-center justify-between gap-3">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <label htmlFor={passwordId} className="text-xs font-medium text-slate-300/85">
                        {activeTab === 'join' ? 'Invite Code & Password' : 'Password'}
                      </label>
                      <span className="text-[10.5px] text-rose-200/75 flex items-center gap-1">
                        <ShieldCheck size={12} weight="duotone" className="text-pink-400" />
                        Encrypted
                      </span>
                    </div>

                    {activeTab === 'join' && (
                      <div>
                        <label htmlFor={inviteId} className="sr-only">
                          Invite Code
                        </label>
                        <input
                          id={inviteId}
                          name="invite_code"
                          type="text"
                          required
                          autoComplete="off"
                          spellCheck={false}
                          enterKeyHint="next"
                          value={inviteInput}
                          onChange={(e) => setInviteInput(e.target.value)}
                          placeholder="Enter invite code"
                          className="w-full bg-transparent text-sm font-mono text-pink-200 placeholder-slate-400/65 focus:outline-none border-b border-rose-300/18 pb-1"
                        />
                      </div>
                    )}

                    <input
                      id={passwordId}
                      name="password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete={activeTab === 'login' ? 'current-password' : 'new-password'}
                      enterKeyHint="done"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full bg-transparent text-[20px] leading-snug font-medium text-white placeholder-slate-400/60 focus:outline-none tracking-wider"
                    />

                    <p className="text-[11px] text-slate-400/85">
                      {activeTab === 'setup'
                        ? 'Creates your admin account & #General room'
                        : activeTab === 'join'
                        ? 'Instant workspace access via invite code'
                        : 'Rooms, DMs, private vaults & calls'}
                    </p>
                  </div>

                  {/* Password Visibility Toggle Capsule */}
                  <button
                    type="button"
                    onClick={() => setShowPassword((s) => !s)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="shrink-0 w-14 py-2.5 rounded-2xl bg-[#320817]/75 border border-rose-200/16 hover:border-rose-300/40 flex flex-col items-center justify-center gap-1 text-rose-200 hover:text-white cursor-pointer transition shadow-inner"
                  >
                    <span className="w-7 h-7 rounded-full bg-rose-500/20 border border-rose-300/28 flex items-center justify-center">
                      {showPassword ? <EyeSlash size={15} weight="duotone" /> : <Eye size={15} weight="duotone" />}
                    </span>
                    <span className="text-[10px] font-bold tracking-wider text-rose-100/90">
                      {showPassword ? 'HIDE' : 'SHOW'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Overlapping Crimson-Red-Pink CTA Pill */}
              <div className="absolute left-1/2 -bottom-4.5 -translate-x-1/2 w-[52%] min-w-[190px] z-20">
                <motion.button
                  type="submit"
                  disabled={loading}
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  className="w-full py-2.5 px-6 rounded-full bg-gradient-to-r from-[#DC2626] via-[#E11D48] to-[#EC4899] hover:from-[#EF4444] hover:via-[#F43F5E] hover:to-[#F472B6] disabled:opacity-50 text-white text-sm font-bold border-t border-rose-200/40 shadow-[0_10px_28px_rgba(225,29,72,0.58)] transition cursor-pointer"
                >
                  {loading
                    ? 'Connecting...'
                    : activeTab === 'setup'
                    ? 'Launch DeepChat'
                    : activeTab === 'join'
                    ? 'Join Workspace'
                    : 'Sign In'}
                </motion.button>
              </div>
            </div>
          </form>

          <p className="mt-9 text-center text-xs text-slate-400">
            DeepChat powered by{' '}
            <span className="text-rose-400 font-medium">Private Rooms · WebRTC Calls · FastAPI</span>
          </p>

          {isNativeApp() && (
            <div className="mt-3 flex flex-col items-center gap-2">
              {!editingServer ? (
                <button
                  type="button"
                  onClick={() => setEditingServer(true)}
                  className="px-3 py-1 rounded-full bg-[#1B050E]/85 border border-rose-300/20 text-[11px] text-rose-200/80 hover:text-white cursor-pointer"
                >
                  Server: {serverInput} (Change)
                </button>
              ) : (
                <div className="flex items-center gap-1.5 bg-[#1B050E]/90 border border-rose-300/25 rounded-full px-3 py-1">
                  <input
                    type="url"
                    value={serverInput}
                    onChange={(e) => setServerInput(e.target.value)}
                    placeholder="http://10.0.2.2:3000"
                    aria-label="Backend Server URL"
                    className="bg-transparent text-xs text-white w-48 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      try {
                        const saved = setServerBaseUrl(serverInput);
                        setServerInput(saved);
                        setEditingServer(false);
                        window.location.reload();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Invalid server URL');
                      }
                    }}
                    className="px-2.5 py-0.5 rounded-full bg-rose-600 text-white text-[11px] font-semibold cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              )}
            </div>
          )}
        </motion.div>
      </main>
    </AuroraBackground>
  );
}
