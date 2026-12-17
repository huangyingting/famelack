"use client";

import { useEffect, useRef, useState } from "react";
import type Hls from "hls.js";
import type { Channel, Mode } from "@/lib/catalog";
import { flag } from "@/lib/catalog";
import Icon from "./icon";

interface Props {
  channel: Channel;
  mode: Mode;
  countryName?: string;
  languageNames: string;
  favorite: boolean;
  onFavorite: () => void;
  onClose: () => void;
  onShare: () => void;
  onPrevious?: () => void;
  onNext?: () => void;
}

export default function Player({ channel, mode, countryName, languageNames, favorite, onFavorite, onClose, onShare, onPrevious, onNext }: Props) {
  const mediaRef = useRef<HTMLVideoElement>(null);
  const [sourceIndex, setSourceIndex] = useState(0);
  const [error, setError] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [volume, setVolume] = useState(100);
  const [loading, setLoading] = useState(true);
  const [youtube, setYoutube] = useState(false);
  const source = channel.streams[sourceIndex];
  const youtubeSource = channel.youtube[0];

  useEffect(() => {
    const media = mediaRef.current;
    if (!media) return;
    if (!source) {
      queueMicrotask(() => { if (youtubeSource) setYoutube(true); else setError(true); setLoading(false); });
      return;
    }
    let hls: Hls | undefined;
    let disposed = false;
    queueMicrotask(() => { if (!disposed) { setLoading(true); setError(false); setYoutube(false); } });
    const fail = () => {
      if (disposed) return;
      if (sourceIndex + 1 < channel.streams.length) setSourceIndex((index) => index + 1);
      else if (youtubeSource) { setYoutube(true); setLoading(false); }
      else { setError(true); setLoading(false); }
    };
    const play = () => {
      if (!disposed) void media.play().catch(() => { if (!disposed) setPlaying(false); });
    };
    if (source.includes(".m3u8") && !media.canPlayType("application/vnd.apple.mpegurl")) {
      void import("hls.js").then(({ default: HlsPlayer }) => {
        if (disposed) return;
        if (!HlsPlayer.isSupported()) { fail(); return; }
        hls = new HlsPlayer({ enableWorker: true });
        hls.loadSource(source);
        hls.attachMedia(media);
        hls.on(HlsPlayer.Events.MANIFEST_PARSED, play);
        hls.on(HlsPlayer.Events.ERROR, (_event, data) => { if (data.fatal) fail(); });
      }).catch(fail);
    } else {
      media.src = source;
      play();
    }
    return () => {
      disposed = true;
      hls?.destroy();
      media.removeAttribute("src");
      media.load();
    };
  }, [source, channel.streams.length, youtubeSource, sourceIndex]);

  useEffect(() => {
    if (mediaRef.current) {
      mediaRef.current.muted = muted;
      mediaRef.current.volume = volume / 100;
    }
  }, [muted, volume]);

  const toggle = () => {
    const media = mediaRef.current;
    if (!media) return;
    if (media.paused) void media.play().catch(() => setError(true));
    else media.pause();
  };

  return (
    <div className={`player ${mode === "radio" ? "radio-player" : ""}`}>
      <header className="player-header">
        <button className="player-back" onClick={onClose} title="Close player" aria-label="Explore globe"><Icon name="chevronLeft" size={20} /><span>Explore globe</span></button>
        <div className="player-details"><div className="player-kicker"><span>NOW {mode === "radio" ? "LISTENING" : "WATCHING"}</span><i /><span title={countryName ?? channel.country}>{countryName ?? (channel.country ? channel.country.toUpperCase() : "Worldwide")}</span></div><h1 title={channel.name}>{channel.name}</h1></div>
        <div className="player-status"><span><i /> LIVE {mode === "radio" ? "RADIO" : mode === "webcam" ? "WEBCAM" : "TV"}</span>{languageNames && <small title={languageNames}>{languageNames}</small>}</div>
      </header>
      <div className="player-screen">
        <video ref={mediaRef} controls={mode !== "radio"} playsInline autoPlay={mode === "radio"} className={youtube || mode === "radio" || error || loading ? "player-media hidden-media" : "player-media"}
          onPlaying={() => { setPlaying(true); setLoading(false); }}
          onPause={() => setPlaying(false)}
          onCanPlay={() => setLoading(false)}
          onError={() => { if (!youtubeSource) { if (sourceIndex + 1 < channel.streams.length) setSourceIndex((index) => index + 1); else { setError(true); setLoading(false); } } }}
        />
        {youtube && youtubeSource && <iframe title={channel.name} src={`${youtubeSource}${youtubeSource.includes("?") ? "&" : "?"}autoplay=1&playsinline=1`} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />}
        {loading && !youtube && mode !== "radio" && <div className="player-message"><span className="spinner" /><span>Connecting to stream…</span></div>}
        {error && !youtube && mode !== "radio" && <div className="player-message player-error"><Icon name="tv" size={30} /><strong>Playback unavailable</strong><span>This source may be offline or unavailable in your region.</span><button onClick={() => { setSourceIndex(0); setError(false); setLoading(true); if (mediaRef.current && source) void mediaRef.current.play().catch(() => setError(true)); }}>Try again</button></div>}
        {mode === "radio" && !youtube && <div className="radio-art"><div className="radio-art-orbit" aria-hidden="true" /><div className="radio-art-orbit inner" aria-hidden="true" /><span className="radio-art-icon"><Icon name="radio" size={41} /></span><span>LIVE RADIO</span><small>Good things travel far.</small></div>}
      </div>
      <footer className="player-toolbar">
        {mode !== "radio" && <div className="player-actions">
          <button className={favorite ? "favorite-active" : ""} onClick={onFavorite} title={favorite ? "Remove from Favorites" : "Add to Favorites"} aria-label={favorite ? "Remove from Favorites" : "Add to Favorites"}><Icon name="star" size={20} fill={favorite} /><span>Favorite</span></button>
          <button onClick={onShare} title="Share"><Icon name="share" size={20} /><span>Share</span></button>
        </div>}
        {mode === "radio" && <div className="radio-dock"><span className="radio-indicator"><Icon name="audio" size={24} /></span><div><small aria-live="polite">{error ? "Playback unavailable" : playing ? "Now playing" : "Play to listen"}{channel.country && <span className="flag">{flag(channel.country)}</span>}</small></div><button className={favorite ? "radio-favorite active" : "radio-favorite"} onClick={onFavorite} title={favorite ? "Remove from Favorites" : "Add to Favorites"} aria-label={favorite ? "Remove from Favorites" : "Add to Favorites"}><Icon name="star" size={19} fill={favorite} /></button><button onClick={onShare} title="Share" aria-label="Share"><Icon name="share" size={19} /></button><button onClick={() => setMuted(!muted)} title={muted ? "Unmute" : "Mute"}><Icon name={muted ? "muted" : "volume"} /></button><input type="range" aria-label="Volume" min="0" max="100" value={volume} onChange={(event) => setVolume(Number(event.target.value))} /><button onClick={toggle} title={playing ? "Pause" : "Play"}><Icon name={playing ? "pause" : "play"} size={25} /></button><button onClick={onClose} title="Stop listening" aria-label="Close player"><Icon name="close" size={21} /></button></div>}
        <span className="player-source" title="Broadcasts are provided by their original broadcasters. Availability can change."><Icon name="info" size={15} />Broadcaster feed · Availability may vary</span>
        <div className="player-navigation"><button disabled={!onPrevious} onClick={onPrevious} aria-label="Previous channel" title="Previous channel"><Icon name="chevronLeft" size={18} /><span>Previous</span></button><button disabled={!onNext} onClick={onNext} aria-label="Next channel" title="Next channel"><span>Next</span><Icon name="chevronRight" size={18} /></button></div>
      </footer>
    </div>
  );
}
