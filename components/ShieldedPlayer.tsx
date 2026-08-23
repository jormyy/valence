// /api/player-frame selects the configured player origin before provider code runs.
// Local development uses player.localhost. Production can use the app-origin fallback.
const PLAYER_SANDBOX = "allow-scripts allow-presentation allow-same-origin";

export default function ShieldedPlayer({ url }: { url: string }) {
  const src = `/api/player-frame?u=${encodeURIComponent(url)}`;

  return (
    <iframe
      src={src}
      className="player-iframe"
      title="Live stream"
      allowFullScreen
      allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
      sandbox={PLAYER_SANDBOX}
      referrerPolicy="no-referrer"
    />
  );
}
