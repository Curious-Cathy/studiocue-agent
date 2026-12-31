"use client";

export interface SidebarItem {
  id: string;
  title: string;
  updatedAt: number;
  messageCount: number;
  inFlight?: boolean;
}

interface SidebarProps {
  open: boolean;
  onClose: () => void;
  items: SidebarItem[];
  activeId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  supabaseEnabled: boolean;
  userEmail: string | null;
  onOpenAuth: () => void;
  onSignOut: () => void;
}

export function Sidebar({
  open,
  onClose,
  items,
  activeId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  supabaseEnabled,
  userEmail,
  onOpenAuth,
  onSignOut,
}: SidebarProps) {
  return (
    <>
      {open && (
        <div
          onClick={onClose}
          className="fixed inset-0 z-30 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-slate-800/80 bg-[#0B0E16] transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-800/70 px-4 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-violet-500 to-fuchsia-500 text-sm font-bold text-white shadow-lg shadow-indigo-500/20">
              S
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold tracking-tight text-white">
                  StudioCue
                </span>
                <span className="rounded bg-indigo-500/15 px-1.5 py-0.5 text-[10px] font-medium text-indigo-300">
                  Beta
                </span>
              </div>
              <p className="text-[11px] text-slate-500">Creative Agent Studio</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
          >
            ✕
          </button>
        </div>

        <div className="p-3">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-xs font-semibold text-white shadow-md shadow-indigo-950/50 transition hover:bg-indigo-500"
          >
            <span className="text-sm leading-none">+</span>
            New Creation
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-3">
          <p className="px-2 pb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Conversations
          </p>

          {items.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-800/80 px-3 py-4 text-center text-xs text-slate-500">
              Your sessions will be saved here automatically.
            </div>
          ) : (
            <ul className="space-y-1">
              {items.map((item) => {
                const isActive = item.id === activeId;
                return (
                  <li key={item.id} className="group relative">
                    <button
                      type="button"
                      onClick={() => {
                        onSelectChat(item.id);
                        onClose();
                      }}
                      className={`flex w-full flex-col items-start rounded-xl px-3 py-2.5 pr-8 text-left transition ${
                        isActive
                          ? "border border-indigo-500/30 bg-indigo-500/10 text-white"
                          : "border border-transparent text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                      }`}
                    >
                      <div className="flex w-full items-center gap-1.5">
                        {item.inFlight && (
                          <span className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-indigo-400" />
                        )}
                        <span className="truncate text-xs font-medium">
                          {item.title}
                        </span>
                      </div>
                      <span className="mt-0.5 text-[11px] text-slate-500">
                        {item.messageCount} message{item.messageCount === 1 ? "" : "s"}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteChat(item.id);
                      }}
                      title="Delete conversation"
                      aria-label={`Delete ${item.title}`}
                      className="absolute right-2 top-2.5 hidden rounded-md px-1.5 py-0.5 text-xs text-slate-500 hover:bg-slate-800 hover:text-rose-300 group-hover:block"
                    >
                      ×
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-slate-800/70 p-3">
          <div className="rounded-xl border border-slate-800/80 bg-[#111622] p-3">
            {userEmail ? (
              <div className="flex items-center justify-between gap-2.5">
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-xs font-bold uppercase text-indigo-300 ring-1 ring-indigo-500/30">
                    {userEmail[0]}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-medium text-slate-200">
                      {userEmail}
                    </p>
                    <p className="flex items-center gap-1.5 text-[11px] text-emerald-400">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Cloud synced
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="shrink-0 rounded-lg border border-slate-700/80 bg-[#0B0E16] px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-600 hover:text-white"
                >
                  Sign out
                </button>
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
                    <span className="h-2 w-2 rounded-full bg-amber-400" />
                    Guest workspace
                  </div>
                </div>
                <p className="mt-1 text-[11px] leading-snug text-slate-400">
                  {supabaseEnabled
                    ? "Sign in to back up creations and access them anywhere."
                    : "Chats save locally in this browser."}
                </p>
                {supabaseEnabled && (
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAuth();
                      onClose();
                    }}
                    className="mt-2.5 w-full rounded-lg bg-indigo-600 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-500"
                  >
                    Sign in or Create account
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </aside>
    </>
  );
}
