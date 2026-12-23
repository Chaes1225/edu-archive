"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  CheckCheck,
  Clock,
  FileText,
  Loader2,
  MoreHorizontal,
  Trash2,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";

type NotificationItem = {
  id: string;
  study_id: string | null;
  message: string;
  is_read: boolean;
  created_at: string | null;
  study_status: string | null;
};

type RawNotificationRow = {
  id: string;
  study_id: string | null;
  message: string | null;
  is_read: boolean | null;
  created_at: string | null;
};

type StudyStatusRow = {
  id: string;
  status: string | null;
};

type FilterTab = "all" | "unread";

type NotificationsDropdownProps = {
  initialUnreadCount: number;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
};

type ParsedNotification = {
  headline: string | null;
  studyTitle: string | null;
  fullText: string;
};

function parseNotificationMessage(message: string): ParsedNotification {
  const match = message.match(
    /^Your study "(.+)"\s+((?:was|has been|is)\b.+)$/i,
  );
  if (!match) {
    return { headline: null, studyTitle: null, fullText: message };
  }

  const studyTitle = match[1].trim();
  const action = match[2].trim().replace(/\.+$/, "");
  if (!studyTitle || !action) {
    return { headline: null, studyTitle: null, fullText: message };
  }

  return {
    headline: `Your study ${action}`,
    studyTitle,
    fullText: message,
  };
}

function formatRelativeTime(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.max(
    0,
    Math.floor((Date.now() - date.getTime()) / 1000),
  );

  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d`;
  const diffWeeks = Math.floor(diffDays / 7);
  if (diffWeeks < 5) return `${diffWeeks}w`;

  const sameYear = date.getFullYear() === new Date().getFullYear();
  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

function getVisualKind(
  item: NotificationItem,
): "published" | "rejected" | "general" {
  const status = (item.study_status ?? "").toLowerCase();
  const msg = item.message.toLowerCase();

  if (
    status === "published" ||
    msg.includes("approved") ||
    msg.includes("published")
  ) {
    return "published";
  }

  if (
    status === "rejected" ||
    msg.includes("rejected") ||
    msg.includes("not approved")
  ) {
    return "rejected";
  }

  return "general";
}

function NotificationAvatar({
  kind,
}: {
  kind: "published" | "rejected" | "general";
}) {
  if (kind === "published") {
    return (
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-edu-mint text-edu-teal">
        <FileText aria-hidden="true" className="h-4 w-4" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-edu-teal text-edu-cream">
          <Check aria-hidden="true" className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      </div>
    );
  }

  if (kind === "rejected") {
    return (
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-edu-peach text-edu-coral">
        <FileText aria-hidden="true" className="h-4 w-4" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-edu-coral text-white">
          <X aria-hidden="true" className="h-2.5 w-2.5 stroke-[3]" />
        </span>
      </div>
    );
  }

  return (
    <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-edu-cream-soft text-edu-teal">
      <Bell aria-hidden="true" className="h-4 w-4" />
      <span className="absolute -bottom-0.5 -right-0.5 flex h-4 w-4 items-center justify-center rounded-full border-2 border-white bg-edu-gold text-edu-teal">
        <Clock aria-hidden="true" className="h-2.5 w-2.5 stroke-[2.5]" />
      </span>
    </div>
  );
}

export function NotificationsDropdown({
  initialUnreadCount,
  isOpen,
  onToggle,
  onClose,
}: NotificationsDropdownProps) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement | null>(null);

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(initialUnreadCount);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<FilterTab>("all");
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);

  // Sync badge count when the server layout refreshes
  useEffect(() => {
    setUnreadCount(initialUnreadCount);
  }, [initialUnreadCount]);

  // Load notifications whenever the dropdown opens
  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setErrorMessage(null);

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setLoading(false);
      setHasLoaded(true);
      setItems([]);
      setUnreadCount(0);
      return;
    }

    setCurrentUserId(user.id);

    const { data: rows, error: listError } = await supabase
      .from("notifications")
      .select("id, study_id, message, is_read, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (listError) {
      setLoading(false);
      setHasLoaded(true);
      setErrorMessage("Could not load updates. Please try again.");
      return;
    }

    const safeRows = (rows ?? []) as RawNotificationRow[];
    const studyIds = Array.from(
      new Set(
        safeRows
          .map((row) => row.study_id)
          .filter((id): id is string => Boolean(id)),
      ),
    );

    const statusById = new Map<string, string | null>();
    if (studyIds.length > 0) {
      const { data: studyRows } = await supabase
        .from("studies")
        .select("id, status")
        .in("id", studyIds);

      for (const study of (studyRows ?? []) as StudyStatusRow[]) {
        statusById.set(study.id, study.status ?? null);
      }
    }

    const mapped: NotificationItem[] = safeRows.map((row) => ({
      id: row.id,
      study_id: row.study_id,
      message: row.message || "Update on your submitted study.",
      is_read: Boolean(row.is_read),
      created_at: row.created_at,
      study_status: row.study_id
        ? (statusById.get(row.study_id) ?? null)
        : null,
    }));

    setItems(mapped);
    setUnreadCount(mapped.filter((entry) => !entry.is_read).length);
    setLoading(false);
    setHasLoaded(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      void loadNotifications();
    } else {
      setMenuOpen(false);
    }
  }, [isOpen, loadNotifications]);

  // Close on outside click or Escape key
  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (
        wrapperRef.current &&
        !wrapperRef.current.contains(event.target as Node)
      ) {
        onClose();
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  async function handleMarkAllRead() {
    if (!currentUserId || unreadCount === 0) {
      setMenuOpen(false);
      return;
    }

    setMarkingAll(true);
    setMenuOpen(false);
    setErrorMessage(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", currentUserId)
      .eq("is_read", false);

    setMarkingAll(false);

    if (error) {
      setErrorMessage("Could not update your notifications. Please try again.");
      return;
    }

    setItems((prev) => prev.map((entry) => ({ ...entry, is_read: true })));
    setUnreadCount(0);
    router.refresh();
  }

  async function handleOpenItem(item: NotificationItem) {
    if (!item.is_read && currentUserId) {
      setItems((prev) =>
        prev.map((entry) =>
          entry.id === item.id ? { ...entry, is_read: true } : entry,
        ),
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));

      const supabase = createClient();
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("id", item.id)
        .eq("user_id", currentUserId);
    }

    onClose();

    const isPublished = (item.study_status ?? "").toLowerCase() === "published";
    if (item.study_id && isPublished) {
      router.push(`/studies/${item.study_id}`);
    } else if (item.study_id) {
      router.push("/upload");
    }
  }

  async function handleDeleteItem(item: NotificationItem) {
    if (!currentUserId) return;

    setRemovingId(item.id);
    setErrorMessage(null);

    const supabase = createClient();
    const { error } = await supabase
      .from("notifications")
      .delete()
      .eq("id", item.id)
      .eq("user_id", currentUserId);

    setRemovingId(null);

    if (error) {
      setErrorMessage("Could not remove that notification.");
      return;
    }

    setItems((prev) => prev.filter((entry) => entry.id !== item.id));
    if (!item.is_read) {
      setUnreadCount((prev) => Math.max(0, prev - 1));
    }
    router.refresh();
  }

  const visibleItems =
    activeTab === "unread" ? items.filter((entry) => !entry.is_read) : items;
  const newItems = visibleItems.filter((entry) => !entry.is_read);
  const earlierItems = visibleItems.filter((entry) => entry.is_read);

  function renderRow(item: NotificationItem) {
    const kind = getVisualKind(item);
    const relativeTime = formatRelativeTime(item.created_at);
    const isRemoving = removingId === item.id;
    const parsed = parseNotificationMessage(item.message);

    return (
      <li
        key={item.id}
        className={`group relative flex items-start gap-2 rounded-xl px-2.5 py-2.5 transition-colors ${
          item.is_read
            ? "hover:bg-[#F7F4EC]"
            : "bg-[#EDF6F4] hover:bg-[#E1EFEA]"
        }`}
      >
        <button
          type="button"
          onClick={() => void handleOpenItem(item)}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <NotificationAvatar kind={kind} />

          <div className="min-w-0 flex-1">
            {parsed.headline && parsed.studyTitle ? (
              <>
                <p
                  className={`break-words text-[13px] leading-snug ${
                    item.is_read
                      ? "font-semibold text-edu-teal"
                      : "font-bold text-edu-teal"
                  }`}
                >
                  {parsed.headline}
                </p>
                <p className="mt-0.5 break-words text-xs leading-snug text-[#4D6468]">
                  {parsed.studyTitle}
                </p>
              </>
            ) : (
              <p
                className={`break-words text-[13px] leading-snug ${
                  item.is_read
                    ? "font-normal text-[#3D5558]"
                    : "font-semibold text-edu-teal"
                }`}
              >
                {parsed.fullText}
              </p>
            )}

            {relativeTime && (
              <p
                className={`mt-1 text-xs font-semibold ${
                  item.is_read ? "text-[#7A8F92]" : "text-edu-coral"
                }`}
              >
                {relativeTime}
              </p>
            )}
          </div>
        </button>

        {/* Unread dot takes space only when unread */}
        {!item.is_read && (
          <span
            aria-label="Unread"
            className="mt-2 h-2.5 w-2.5 shrink-0 rounded-full bg-edu-coral"
          />
        )}

        {/* Remove button: inline on phones, floating pill on desktop hover */}
        <button
          type="button"
          disabled={isRemoving}
          onClick={(event) => {
            event.stopPropagation();
            void handleDeleteItem(item);
          }}
          aria-label="Remove notification"
          title="Remove"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#E6E1D6] bg-white text-[#5E7478] shadow-sm transition-all hover:border-edu-coral hover:bg-edu-peach hover:text-edu-coral disabled:opacity-50 sm:pointer-events-none sm:absolute sm:right-2.5 sm:top-1/2 sm:-translate-y-1/2 sm:opacity-0 sm:group-hover:pointer-events-auto sm:group-hover:opacity-100 sm:group-focus-within:pointer-events-auto sm:group-focus-within:opacity-100"
        >
          {isRemoving ? (
            <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
          )}
        </button>
      </li>
    );
  }

  return (
    <div ref={wrapperRef} className="relative">
      {/* Bell trigger button */}
      <button
        type="button"
        onClick={onToggle}
        aria-label={
          unreadCount > 0
            ? `Notifications (${unreadCount} unread)`
            : "Notifications"
        }
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`relative flex h-9 w-9 items-center justify-center rounded-xl border transition-colors ${
          isOpen
            ? "border-edu-teal bg-edu-teal text-edu-cream"
            : "border-[#CBE0DC] bg-edu-mint text-edu-teal hover:border-edu-teal hover:bg-edu-teal hover:text-edu-cream"
        }`}
      >
        <Bell aria-hidden="true" className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-edu-coral px-1 text-[10px] font-extrabold leading-none text-white shadow-sm">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Wider Facebook-style dropdown panel */}
      {isOpen && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed left-4 right-4 top-[72px] z-50 flex max-h-[calc(100vh-92px)] flex-col rounded-2xl border border-[#E6E1D6] bg-white shadow-xl sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-2 sm:w-[420px] sm:max-h-[520px]"
        >
          {/* Top title + ••• menu */}
          <div className="flex items-center justify-between px-4 pb-2 pt-3.5">
            <h2 className="text-xl font-extrabold tracking-tight text-edu-teal">
              Notifications
            </h2>

            <div className="relative">
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-label="Notification options"
                aria-expanded={menuOpen}
                className="flex h-8 w-8 items-center justify-center rounded-full text-[#5E7478] transition-colors hover:bg-[#F3EFE6] hover:text-edu-teal"
              >
                <MoreHorizontal aria-hidden="true" className="h-5 w-5" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 top-full z-10 mt-1 w-48 rounded-xl border border-[#E6E1D6] bg-white p-1.5 shadow-lg">
                  <button
                    type="button"
                    disabled={unreadCount === 0 || markingAll}
                    onClick={() => void handleMarkAllRead()}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-xs font-semibold text-edu-teal transition-colors hover:bg-edu-mint disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {markingAll ? (
                      <Loader2
                        aria-hidden="true"
                        className="h-3.5 w-3.5 animate-spin"
                      />
                    ) : (
                      <CheckCheck aria-hidden="true" className="h-4 w-4" />
                    )}
                    <span>Mark all as read</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* All / Unread filter pills */}
          <div className="flex items-center gap-2 px-4 pb-2.5">
            <button
              type="button"
              onClick={() => setActiveTab("all")}
              className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activeTab === "all"
                  ? "bg-edu-mint text-edu-teal"
                  : "text-[#5E7478] hover:bg-[#F3EFE6] hover:text-edu-teal"
              }`}
            >
              All
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("unread")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                activeTab === "unread"
                  ? "bg-edu-mint text-edu-teal"
                  : "text-[#5E7478] hover:bg-[#F3EFE6] hover:text-edu-teal"
              }`}
            >
              <span>Unread</span>
              {unreadCount > 0 && (
                <span className="rounded-full bg-edu-coral px-1.5 py-0.5 text-[10px] leading-none text-white tabular-nums">
                  {unreadCount}
                </span>
              )}
            </button>
          </div>

          {errorMessage && (
            <div className="mx-3 mb-2 rounded-xl border border-[#EBC6B5] bg-edu-peach px-3 py-2 text-xs font-medium text-edu-teal">
              {errorMessage}
            </div>
          )}

          {/* Scrollable notification list */}
          <div className="flex-1 overflow-y-auto px-2 pb-2.5">
            {loading && !hasLoaded ? (
              <div className="space-y-2 p-2">
                {[1, 2, 3].map((row) => (
                  <div
                    key={row}
                    className="flex animate-pulse items-center gap-3 rounded-xl p-2"
                  >
                    <div className="h-10 w-10 shrink-0 rounded-full bg-[#EFEAE0]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-3/4 rounded bg-[#EFEAE0]" />
                      <div className="h-3 w-11/12 rounded bg-[#EFEAE0]" />
                      <div className="h-2.5 w-10 rounded bg-[#EFEAE0]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : visibleItems.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-edu-mint text-edu-teal">
                  <Bell aria-hidden="true" className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-bold text-edu-teal">
                  {activeTab === "unread"
                    ? "You are all caught up"
                    : "No notifications yet"}
                </p>
                <p className="mt-1 text-xs text-[#6B8083]">
                  {activeTab === "unread"
                    ? "You have no unread updates right now."
                    : "Updates about your submitted studies will show up here."}
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {newItems.length > 0 && (
                  <section aria-label="New notifications">
                    <p className="px-2 pb-1 text-xs font-bold text-edu-teal">
                      New
                    </p>
                    <ul className="space-y-1">{newItems.map(renderRow)}</ul>
                  </section>
                )}

                {earlierItems.length > 0 && (
                  <section aria-label="Earlier notifications">
                    <p className="px-2 pb-1 text-xs font-bold text-edu-teal">
                      Earlier
                    </p>
                    <ul className="space-y-1">{earlierItems.map(renderRow)}</ul>
                  </section>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
