# Starsector SS01 musical response • 2026-12-13

The owner requested a gradual launch, a visible kick and tighter instruments. These images show the production build with generated audio. No owner recordings or soundtrack excerpts are stored here.

## Visual review

- [Idle core](idle.png) on Standard at 1152×720.
- [Early charge](charge.png), [growing passage](growth.png) and [ignition](ignition.png) show the view receding while the opening grows from the flight axis. Compare with the [previous ignition](../ss01/ignition.png).
- [Kick](tunnel.png), [panel wave](pulse1.png) and [between hits](pulse5.png) show different moments across repeated kicks in the tunnel. These are separate samples, not a timed sequence of one hit.
- [Vesper](arrival.png) after exit.

## Checks and limits

Linux Playwright Chromium 159.0.8154.6, software WebGL, device scale 1. Low at 848×530 using the same generated 125 BPM local WAV described in the [first review](../ss01/README.md). Relative to the charge label, ignition began at 3.08 s, full travel at 4.69 s, exit at 15.32 s and recovery at 17.35 s. This run measures one generated groove. The initial response starts before the charge label. Mouse look, pause, reduced motion, portrait and wide layouts were also exercised. Switching to Bloom released the old WebGL context and switching back retained the playing state. At this width the local player overlaps part of the right instrument.

The controller tests use isolated synthetic spectra in all six bands and repeated pulses at 90, 125 and 155 BPM at 30, 60 and 120 Hz. A separate 60 Hz comparison used one 105 ms low-mid burst at −30 dB in bin 15, 48 kHz and FFT size 2048. At the last sample before the next 155 BPM hit, the previous slow envelope retained 36.4% of its peak and the instrument envelope retained 5.1%. These are controller values. Native audio latency, subjective sync and hardware performance still need owner review.
