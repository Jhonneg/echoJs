# The clip's clock: 20 seconds at 120 bpm. The picture and the music both read every moment from here, so they cannot drift apart.
import numpy as np
FPS, END, BEAT = 24, 20., .5
BUILD, DROP, OPEN, SETTLE = 4., 8., 11., 16.          # light gathers; the gust; the curtain is open; the petals begin to come down
KICKS = [0., 1., 2., 3.]+[4., 5., 6., 6.5, 7., 7.25, 7.5]+[8+.5*i for i in range(16)]+[16., 17., 18.]      # (7.75 is left empty: a held breath)
KICK_GAIN = [.45]*4+[.50, .55, .60, .60, .70, .70, .75]+[1.]*16+[.45, .35, .25]
CHORDS = [(57, 60, 64, 71), (53, 57, 60, 67), (48, 55, 64, 67), (55, 59, 62, 69)]                             # Am9, Fmaj9, C, G6: one per bar of two seconds
def _melody():
    # time, midi pitch, loudness. Sparse at first, twice as dense through the build, full after the drop, sparse again at the end.
    out = []
    for bar in range(10):
        c = CHORDS[bar % 4]; at = 2.*bar; step = .5 if bar < 2 or bar >= 8 else .25
        for i in range(int(2/step)):
            t = at+i*step
            if 7.5 <= t < 8 or t >= 19: continue
            out.append((t, c[(i*3+bar) % 4]+12+12*(i % 3 == 2), .55 if bar < 2 else .55+.10*(t-4) if t < 8 else .90 if t < 16 else max(.5-.13*(t-16), .1)))
    return out
NOTES = _melody()
_e = lambda x: (lambda q: q*q*(3-2*q))(np.clip(x, 0, 1))
def pulse(t, times, gains, rise, fall): return float(sum(g*(1-np.exp(-(t-a)/rise))*np.exp(-(t-a)/fall) for a, g in zip(times, gains) if t > a))
def at(t):
    """Everything that changes, at time t. All values run 0 to 1 unless noted."""
    drop = t-DROP; after = max(drop, 0.)
    return dict(t=t,
        glow=float(_e((t-BUILD)/3.7)*(1-_e((t-DROP-.4)/2.6))),                      # light gathered in the lavender; flows out with the petals
        charge=float(_e((t-6.2)/1.5)*(1-_e((t-7.92)/.14))),                          # stems lean back, holding their breath, just before the drop
        gust=float((1-np.exp(-after/.16))*(.42+.58*np.exp(-after/1.5))*(1-_e((t-12.)/5.5))),   # peaks just after the drop, eases for the rest of the clip
        bloom=float(_e((t-DROP+.1)/2.2)*(1-_e((t-SETTLE-.5)/3.3))),                 # how far the picture has the colours of the petal still
        front=float(np.interp(t, [0, 7.95, 9.2, 10.2, 11.0, 12.6, 20], [0, 0, .30, .50, .74, 1.12, 1.12])),     # how far along course() the petals have come
        tail=float(np.interp(t, [0, 14.6, 17.2, 20], [0, 0, .50, .56])),               # where the river now begins: it runs dry from the field upward
        settle=float(_e((t-SETTLE)/4.2)),                                             # the curtain loosens and its petals drift down
        beat=pulse(t, KICKS, KICK_GAIN, .035, .22), aurora=1., river=1.)
