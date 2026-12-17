import { paints } from "../scenes/redline/paint";
import { NocturneLightingControls } from "./NocturneLightingControls";
import type {
  NocturneLighting,
  NocturneLightingMode,
} from "../scenes/nocturne/lighting";
import { useCallback, useEffect, useRef, useState } from "react";
import type { createAnalysis } from "../audio/analysis";
import type { CaptureState } from "../audio/tabCapture";
import type { LocalFileState } from "../audio/localFile";
import type { GraphicsQuality } from "../engine/quality";
import { sceneNames, sceneOrder, stepScene, supportsHighQuality, type SceneId } from "../scenes/scene";
import { musicFeaturesFresh } from "../audio/musicFeatures";
import { audioFeedback, type SwitchNotice } from "./audioFeedback";
import { controlStyle } from "./controlPalette";
import { LandscapeCards } from "./LandscapeCards";
import { canAutoHide, useAutoHide } from "./autoHide";
import { PlayerProgress, type PlayerPosition } from "./PlayerProgress";
import { sceneHelp } from "./sceneHelp";

type Props = {
  bloomFloating: boolean;
  onBloomFloating(value: boolean): void;
  paint: string;
  onPaint: (paint: string) => void;
  nocturneLightingMode: NocturneLightingMode;
  onNocturneLightingMode(value: NocturneLightingMode): void;
  nocturneLighting: NocturneLighting;
  onNocturneLighting(value: NocturneLighting): void;
  source: "tab" | "file";
  capture: CaptureState;
  local: LocalFileState;
  analysis: ReturnType<typeof createAnalysis>;
  volume: number;
  notice: SwitchNotice | null;
  onCloseNotice(): void;
  quality: GraphicsQuality;
  scene: SceneId;
  // A landscape still loading (or that failed); the select shows the user's choice.
  requestedScene: SceneId | null;
  onScene(value: SceneId): void;
  onQuality(value: GraphicsQuality): void;
  onShare(): void;
  onFile(file: File): void;
  onDisconnect(): void;
  onPlay(): void;
  onPause(): void;
  onVolume(value: number): void;
  // Local file position and jumping (UI05).
  position(): PlayerPosition;
  onSeek(seconds: number): void;
  // Absent when the browser cannot go fullscreen.
  onFullscreen?(): void;
};

// Names the landscapes that use High, e.g. "Nocturne".
const highQualityNames = sceneOrder
  .filter(supportsHighQuality).map((id) => sceneNames[id]).join(", ");

export function AudioControls(props: Props) {
  const { source, capture, local, analysis } = props;
  const controls = useRef<HTMLDivElement>(null);
  const chooser = useRef<HTMLDetailsElement>(null);
  const trigger = useRef<HTMLElement>(null);
  const [optionsOpen, setOptionsOpen] = useState(false);
  // UI11: the landscape cards; opening them or Options closes the other.
  const [cardsOpen, setCardsOpen] = useState(false);
  const openCards = useCallback((open: boolean) => {
    setCardsOpen(open);
    if (open && chooser.current) chooser.current.open = false;
  }, []);
  const [reactionsOpen, setReactionsOpen] = useState(false);
  useEffect(() => {
    const close = (returnFocus = true) => {
      if (!chooser.current?.open) return;
      chooser.current.open = false;
      if (returnFocus) trigger.current?.focus({ preventScroll: true });
    };
    const outside = (event: PointerEvent) => {
      const panel = chooser.current;
      if (
        panel?.open &&
        event.target instanceof Node &&
        !panel.contains(event.target)
      )
        close(false);
    };
    const escape = (event: KeyboardEvent) => {
      // Leave the browser's native fullscreen Escape behavior intact.
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, []);
  const shareButton = useRef<HTMLButtonElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const recoveryButton = useRef<HTMLButtonElement>(null);
  const restoreRecoveryFocus = useRef(false);
  const restoreFocus = useRef<"tab" | "file" | null>(null);
  // Only sample low-rate health/activity; no feature frames enter React state.
  const [activity, setActivity] = useState(() => ({ health: analysis.health, receiving: false }));
  useEffect(() => {
    const timer = window.setInterval(() => {
      const health = analysis.health, view = analysis.musicFeatures?.read();
      const receiving = !!view && musicFeaturesFresh(view, performance.now() / 1000)
        && Math.max(view.energy.low, view.energy.mid, view.energy.high) > .001;
      setActivity(previous => previous.receiving === receiving
        && previous.health.status === health.status && previous.health.message === health.message
        ? previous : { health, receiving });
    }, 500);
    return () => clearInterval(timer);
  }, [analysis]);
  useEffect(() => {
    const element = controls.current;
    if (!element) return;
    const measure = () => {
      const height = element.getBoundingClientRect().height;
      element.style.setProperty('--controls-height', `${height}px`);
      // With large text on small screens Options has no room above the controls;
      // flag it so CSS pins the panel to the top, like the short-window rule.
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      element.toggleAttribute('data-cramped', window.innerHeight - height < rem * 14);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener('resize', measure);
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, []);

  const sharing =
    source === "tab" &&
    (capture.status === "connecting" || capture.status === "connected");
  const canDisconnect = source === "file" ? local.status !== "empty" : sharing;
  useEffect(() => {
    // Cancel/Disconnect disables its own button. Move focus only after that
    // explicit action, once the next source control is enabled by the commit.
    if (canDisconnect || restoreFocus.current === null) return;
    const next =
      restoreFocus.current === "file" ? fileInput.current : shareButton.current;
    restoreFocus.current = null;
    next?.focus();
  }, [canDisconnect]);
  const hasFile = source === "file" && local.status !== "empty";
  const canPlay =
    hasFile && local.status !== "error" && local.status !== "playing";
  const playing = hasFile && local.status === "playing";
  const showPlayer = hasFile && local.status !== "error";
  const playLabel = playing ? "Pause" : local.status === "ended" ? "Replay" : "Play";
  // UI09: a closed message is forgotten once the source state changes, so a new
  // problem, even with the same text, shows in full again.
  const sourceState = `${source}|${capture.status}|${local.status}|${analysis.health.status}`;
  const [closed, setClosed] = useState<{ state: string; text: string } | null>(null);
  if (closed && closed.state !== sourceState) setClosed(null);
  const feedback = audioFeedback(source, capture, local, analysis.health, activity.receiving, props.notice,
    closed?.state === sourceState ? closed.text : null);
  const closeMessage = () => {
    if (props.notice) props.onCloseNotice();
    else setClosed({ state: sourceState, text: feedback.text });
    // The button goes away with the message; keep keyboard focus on the matching source control.
    (source === "tab" && !props.notice ? shareButton.current : fileInput.current)?.focus();
  };
  const idle = useAutoHide(controls, canAutoHide({
    source, filePlaying: playing, tabConnected: source === "tab" && capture.status === "connected",
    receiving: activity.receiving,
    alerting: feedback.display.kind === "full" && (feedback.tone === "error" || feedback.action !== null), optionsOpen: optionsOpen || cardsOpen,
  }));
  useEffect(() => {
    if (feedback.action || !restoreRecoveryFocus.current) return;
    restoreRecoveryFocus.current = false;
    if (document.activeElement === document.body) trigger.current?.focus({ preventScroll: true });
  }, [feedback.action]);
  // The landscape last asked for, which may still be loading.
  const currentScene = props.requestedScene ?? props.scene;
  const highUnavailable = props.quality === "high" && !supportsHighQuality(props.scene);
  const title =
    source === "file" && local.status !== "empty"
      ? "Local audio"
      : capture.status === "connecting"
        ? "Choose a browser tab"
        : source === "tab" && capture.status === "connected"
          ? "Shared tab"
          : "Choose your audio";
  const disconnect = () => {
    restoreFocus.current = source;
    props.onDisconnect();
  };
  const recovery = () => {
    restoreRecoveryFocus.current = document.activeElement === recoveryButton.current;
    switch (feedback.action) {
      case 'resume': analysis.resume(); break;
      case 'retry-tab': props.onShare(); break;
      case 'reconnect-tab': props.onDisconnect(); props.onShare(); break;
      case 'choose-file': fileInput.current?.click(); break;
      case 'cancel': disconnect(); break;
      case 'play': props.onPlay(); break;
    }
  };
  const recoveryLabel = feedback.action && {
    resume: 'Resume audio', 'retry-tab': 'Retry sharing', 'reconnect-tab': 'Reconnect audio',
    'choose-file': 'Open audio file', cancel: 'Cancel sharing', play: 'Retry Play',
  }[feedback.action];

  return (
    <>
      <div
        className="experience-controls"
        ref={controls}
        data-idle={idle ? "" : undefined}
        // UI10: the landscape on screen, not the one still loading, colours the controls.
        style={controlStyle(props.scene)}
      >
        {/* Both regions stay mounted so screen readers announce changes:
            routine updates politely, failures immediately. */}
        <p className="sr-only" role="status" aria-atomic="true">{feedback.tone === "error" ? "" : feedback.text}</p>
        <p className="sr-only" role="alert" aria-atomic="true">{feedback.tone === "error" ? feedback.text : ""}</p>
        <div className="audio-feedback" data-tone={feedback.tone} data-display={feedback.display.kind}>
          {/* The full sentence stays below for screen readers and the buttons' description. */}
          {feedback.display.kind === "brief" && (
            <p className="audio-brief" title={feedback.text} aria-hidden="true">
              <span className="audio-dot" data-live={feedback.display.live ? "" : undefined} />
              {feedback.display.label}
            </p>
          )}
          <div className="audio-feedback-body">
            <p id="audio-feedback-status">{feedback.text}</p>
            {recoveryLabel && <button ref={recoveryButton} onClick={recovery}>{recoveryLabel}</button>}
            {feedback.closable && (
              <button type="button" className="feedback-close" aria-label="Close message" title="Close message" onClick={closeMessage}>
                ×
              </button>
            )}
          </div>
        </div>
        <div
          className="experience-toolbar"
          role="group"
          aria-label="Landscape and audio actions"
        >
          <div className="landscape-switcher">
            <button
              type="button"
              className="scene-step"
              aria-label="Previous landscape"
              title="Previous landscape (←)"
              onClick={() => props.onScene(stepScene(currentScene, -1))}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m10 4-4 4 4 4" /></svg>
            </button>
            <label className="sr-only" htmlFor="scene-select">
              Change landscape
            </label>
            <select
              id="scene-select"
              value={currentScene}
              title="Change landscape (← / → or 1–6)"
              onChange={(event) =>
                props.onScene(event.currentTarget.value as SceneId)
              }
            >
              {sceneOrder.map((id) => (
                <option key={id} value={id}>{sceneNames[id]}</option>
              ))}
            </select>
            <button
              type="button"
              className="scene-step"
              aria-label="Next landscape"
              title="Next landscape (→)"
              onClick={() => props.onScene(stepScene(currentScene, 1))}
            >
              <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m6 4 4 4-4 4" /></svg>
            </button>
          </div>
          <LandscapeCards current={currentScene} onPick={props.onScene} open={cardsOpen} onOpenChange={openCards} />
          <div className="source-actions">
            <button
              ref={shareButton}
              className="primary-button"
              aria-describedby="audio-feedback-status"
              disabled={sharing}
              onClick={props.onShare}
            >
              Share a tab
            </button>
            <label className="file-button">
              Open audio file
              <input
                ref={fileInput}
                type="file"
                accept="audio/*"
                aria-label="Open audio file"
                aria-describedby="audio-feedback-status"
                onChange={(event) => {
                  const selected = event.currentTarget.files?.[0];
                  event.currentTarget.value = "";
                  if (selected) props.onFile(selected);
                }}
              />
            </label>
          </div>
          <details
            ref={chooser}
            className="audio-chooser"
            onToggle={(event) => {
              setOptionsOpen(event.currentTarget.open);
              if (event.currentTarget.open) setCardsOpen(false);
            }}
          >
            <summary
              ref={trigger}
              className="chooser-trigger"
              aria-label={`${sceneNames[props.scene]} options`}
              title="Open options"
            >
              Options
              <svg aria-hidden="true" viewBox="0 0 16 16">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </summary>
            <section
              id="audio-controls"
              className="audio-controls"
              aria-labelledby="source-heading"
            >
              <div className="chooser-header">
                <h2 id="source-heading">{title}</h2>
                <button
                  className="chooser-close"
                  aria-label="Close audio controls"
                  onClick={() => {
                    if (chooser.current) chooser.current.open = false;
                    trigger.current?.focus();
                  }}
                >
                  ×
                </button>
              </div>
              {hasFile && (
                <p className="file-name" title={local.name}>
                  {local.name}
                </p>
              )}
              <p className="source-status">{feedback.text}</p>
              {showPlayer && (
                // Narrow screens hide the floating player while Options is open.
                <div className="options-playback">
                  <button disabled={!playing && !canPlay} onClick={playing ? props.onPause : props.onPlay}>
                    {playLabel}
                  </button>
                </div>
              )}
              {source === "tab" && capture.status === "connecting" && (
                <p className="source-help">
                  Choose a tab and enable Share tab audio. Cancel here ends
                  ECHO’s request; close the browser picker too.
                </p>
              )}
              {canDisconnect && (
                <button
                  className="disconnect-button"
                  onClick={disconnect}
                >
                  {capture.status === "connecting" && source === "tab"
                    ? "Cancel sharing"
                    : "Disconnect"}
                </button>
              )}
              {props.scene === "bloom" && source === "tab" && capture.status === "connected" && <>
                <button onClick={() => props.onBloomFloating(!props.bloomFloating)}>{props.bloomFloating ? "Pause floating" : "Resume floating"}</button>
                <p className="source-help">Floating follows this control while sharing. Playback stays controlled in your source tab.</p>
              </>}
              <section className="options-section" aria-labelledby="scene-heading">
                {/* Folded by default to keep the panel short; stays as left across landscapes. */}
                <h3 id="scene-heading">
                  <button type="button" className="reactions-toggle" aria-expanded={reactionsOpen}
                    aria-controls="scene-reactions" onClick={() => setReactionsOpen((open) => !open)}>
                    {sceneNames[props.scene]} · how it reacts
                    <svg aria-hidden="true" viewBox="0 0 16 16"><path d="m4 6 4 4 4-4" /></svg>
                  </button>
                </h3>
                <dl id="scene-reactions" className="scene-reactions" hidden={!reactionsOpen}>
                  {sceneHelp[props.scene].map(([trigger, effect]) => (
                    <div key={trigger}>
                      <dt>{trigger}</dt>
                      <dd>{effect}</dd>
                    </div>
                  ))}
                </dl>
                {props.scene === "nocturne" && (
                  <NocturneLightingControls
                    mode={props.nocturneLightingMode}
                    onMode={props.onNocturneLightingMode}
                    lighting={props.nocturneLighting}
                    onChange={props.onNocturneLighting}
                  />
                )}
                {props.scene === "redline" && (
                  <fieldset className="redline-paints">
                    <legend>Body paint</legend>
                    <div>
                      {paints.map(([name, color]) => (
                        <button type="button" key={color} title={name}
                          aria-label={name} aria-pressed={color === props.paint}
                          style={{ backgroundColor: color }}
                          onClick={() => props.onPaint(color)} />
                      ))}
                    </div>
                    <label>Custom color
                      <input type="color" value={props.paint}
                        onChange={event => props.onPaint(event.target.value)} />
                    </label>
                  </fieldset>
                )}
              </section>
              <section className="options-section" aria-labelledby="display-heading">
                <h3 id="display-heading">Display</h3>
                <div className="quality-control">
                  <label htmlFor="graphics-quality">Graphics quality</label>
                  <select
                    id="graphics-quality"
                    value={props.quality}
                    aria-describedby={highUnavailable ? "graphics-quality-note" : undefined}
                    onChange={(event) =>
                      props.onQuality(
                        event.currentTarget.value as GraphicsQuality,
                      )
                    }
                  >
                    <option value="high">High ({highQualityNames} only)</option>
                    <option value="standard">Standard</option>
                    <option value="low">Low</option>
                  </select>
                  {highUnavailable && (
                    <p id="graphics-quality-note" className="source-help">
                      {sceneNames[props.scene]} has no High setting yet and uses Standard.
                    </p>
                  )}
                </div>
              </section>
              <p className="privacy-note">
                Audio stays on your device. Nothing is recorded or uploaded.
                Close this panel to enjoy the scene; Disconnect ends the source.
              </p>
            </section>
          </details>
          {props.onFullscreen && (
            <button
              type="button"
              className="fullscreen-button"
              title="Hide the menu. Press Escape or F to exit."
              onClick={props.onFullscreen}
            >
              Fullscreen
            </button>
          )}
        </div>
        {showPlayer && (
          <div
            className="scene-player"
            role="group"
            aria-label="Local audio player"
          >
            <span className="scene-player-title" title={local.name}>
              {local.name}
            </span>
            {/* Remount per file so a new file starts from its own position. */}
            <PlayerProgress key={local.name} position={props.position} onSeek={props.onSeek} />
            <div className="scene-player-actions">
              <button
                disabled={!playing && !canPlay}
                onClick={playing ? props.onPause : props.onPlay}
              >
                {playLabel}
              </button>
              <label className="slider-control">
                Volume
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={props.volume}
                  onChange={(event) =>
                    props.onVolume(Number(event.currentTarget.value))
                  }
                />
                <output>{Math.round(props.volume * 100)}%</output>
              </label>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
