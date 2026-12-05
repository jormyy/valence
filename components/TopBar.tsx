"use client";

import { useRef, useEffect, memo } from "react";
import { SearchIcon, CloseIcon } from "@/components/icons";

const UPDATED_TIME_FORMAT = new Intl.DateTimeFormat("en-US", {
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

interface Props {
  search: string;
  setSearch: (v: string) => void;
  dateIdx: number;
  setDateIdx: (v: number) => void;
  dateLabels: [string, string, string];
  liveCount: number;
  onShowLive: () => void;
  dateLoading?: boolean;
  lastUpdated?: Date | null;
  schedulePartial?: boolean;
}

function TopBar({
  search, setSearch,
  dateIdx, setDateIdx,
  dateLabels,
  liveCount,
  onShowLive,
  dateLoading,
  lastUpdated,
  schedulePartial,
}: Props) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        inputRef.current?.focus();
        inputRef.current?.select();
      }
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  const updatedStr = lastUpdated ? UPDATED_TIME_FORMAT.format(lastUpdated) : null;

  return (
    <header className="topbar">
      <div className="brand">
        <span className="brand-mark" aria-hidden />
        <span>valence</span>
      </div>

      <div className="searchbox">
        <SearchIcon />
        <input
          ref={inputRef}
          type="search"
          enterKeyHint="search"
          aria-label="Search teams, leagues, or players"
          placeholder="Search team, league, player…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search ? (
          <button
            type="button"
            className="search-clear"
            onClick={() => {
              setSearch("");
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
          >
            <CloseIcon size={12} />
          </button>
        ) : (
          <kbd>⌘K</kbd>
        )}
      </div>

      <div className="date-nav">
        {dateLabels.map((label, i) => (
          <button
            key={i}
            className={i === dateIdx ? "active" : ""}
            data-date-index={i}
            onClick={() => setDateIdx(i)}
            disabled={dateLoading && i !== dateIdx}
          >
            {dateLoading && i === dateIdx ? <span className="date-loading" /> : label}
          </button>
        ))}
      </div>

      <div className="top-meta">
        {schedulePartial && (
          <span className="partial-label" role="status">Partial schedule · retrying</span>
        )}
        {updatedStr && (
          <span className="updated-label">↻ {updatedStr}</span>
        )}
        <button
          type="button"
          className="live-pill"
          onClick={onShowLive}
          aria-label={`Show ${liveCount} live games`}
        >
          <span className="live-dot" />
          {liveCount} live
        </button>
      </div>
    </header>
  );
}

export default memo(TopBar);
