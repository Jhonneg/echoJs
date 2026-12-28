# python3 music.py out.wav [--check]   The clip's 20 s track, generated here. Every kick and melody note sits on the lists in timeline.py.
import sys, wave
sys.dont_write_bytecode = True
import numpy as np
from timeline import KICKS, KICK_GAIN, NOTES, CHORDS, BUILD, DROP, SETTLE, END, BEAT
R = 48000; N = int(R*END); T = np.arange(N)/R; rng = np.random.default_rng(12); tau = 2*np.pi
hz = lambda m: 440*2**((m-69)/12)
sec = lambda d: np.arange(int(R*d))/R
ease = lambda x: (lambda q: q*q*(3-2*q))(np.clip(x, 0, 1))
def low(x, a): X = np.fft.rfft(x, axis=0); f = np.fft.rfftfreq(len(x), 1/R); return np.fft.irfft(X/np.sqrt(1+(f/a)**4).reshape([-1]+[1]*(x.ndim-1)), len(x), axis=0)
def high(x, a): return x-low(x, a)
class Track:
    def __init__(m): m.x = np.zeros((N, 2))
    def put(m, sig, at, gain=1., pan=0.):
        i = int(round(at*R)); sig = sig[:max(0, N-i)]; a = (pan+1)*np.pi/4; m.x[i:i+len(sig), 0] += sig*gain*np.cos(a)*1.414; m.x[i:i+len(sig), 1] += sig*gain*np.sin(a)*1.414
def pluck(f, d, bright):
    # A harp string with a little glass in it: upper partials fade first, a tiny soft attack instead of a click.
    k = sec(d); s = sum(a*np.sin(tau*f*p*k)*np.exp(-k*(1.7+1.5*p)) for p, a in ((1, 1.), (2, .42*bright), (3, .20*bright), (4.02, .09*bright))); return s*(1-np.exp(-k/.0022))*ease((d-k)/.15)
def warm(m, d, cut, rise, fall):
    # One pad voice: five slightly detuned saws, rounded off, left and right drawn apart.
    k = sec(d); env = ease(k/rise)*ease((d-k)/fall); out = []
    for side in (-1, 1): out.append(low(sum(2*((hz(m+c*side)*k+rng.random()) % 1)-1 for c in (-.085, -.04, .01, .05, .09)), cut)*env)
    return np.stack(out, 1)

def kicks():
    tr = Track()
    for t, g in zip(KICKS, KICK_GAIN):
        full = DROP <= t < SETTLE; k = sec(.46); body = np.sin(tau*(46*k+(38 if full else 24)*(1-np.exp(-k*30))/30*1.6))*np.exp(-k*(7. if full else 9.)); tr.put(body*(1-np.exp(-k/.0015))*ease((.46-k)/.08), t, g*(.36 if full else .40))
    return tr.x
def melody():
    tr = Track()
    for i, (t, m, g) in enumerate(NOTES):
        pan = .55*np.sin(i*2.1); bright = .55+.6*g; tr.put(pluck(hz(m), 2.2 if t < SETTLE else 3.2, bright), t, (.115 if g >= .85 else .150)*g, pan)
        if t >= DROP and t < SETTLE: tr.put(pluck(hz(m+12), 1.1, .3), t, .030*g, -pan)                    # an octave of sparkle over the full part
    return tr.x
def pads():
    x = np.zeros((N, 2))
    for bar in range(10):
        c = CHORDS[bar % 4]; at = 2.*bar; full = DROP <= at < SETTLE; d = 2.55 if bar < 9 else 2.; build = BUILD <= at < DROP
        cut = 2100 if full else (620, 700, 900, 1350)[bar] if bar < 4 else 850-250*(bar-8); g = .030 if full else (.021, .022, .025, .029)[bar] if bar < 4 else .022-.008*(bar-8)
        for m in c+((c[0]+12, c[1]+12) if full else ()):
            v = warm(m, d, cut, .06 if at == DROP else .45, .55)*g; i = int(at*R); v = v[:N-i]; x[i:i+len(v)] += v
    return x
def lead():
    # After the drop a soft voice sings one long tone per bar, then lets go: E, C, E, D and a step higher the second time.
    x = np.zeros((N, 2)); line = [(8, 76, 1.9), (10, 77, 1.4), (11.5, 76, .5), (12, 79, 1.9), (14, 74, .95), (15, 79, 1.0), (16, 76, 2.4)]
    for at, m, d in line:
        k = sec(d+.35); vib = .16*np.sin(tau*5.1*k)*ease((k-.35)/.5); ph = tau*np.cumsum(hz(m+vib*.35))/R; s = (np.sin(ph)+.22*np.sin(2*ph)+.07*np.sin(3*ph))*ease(k/.14)*ease((d+.35-k)/.40); i = int(at*R); s = s[:N-i]; x[i:i+len(s)] += (s*(.085 if at < SETTLE else .045))[:, None]
    return x
def rhythm():
    bass, brush = Track(), Track()
    for i in range(16):
        t = DROP+i*BEAT; c = CHORDS[int(t//2) % 4]; f = hz(c[0]-24 if c[0]-24 >= 31 else c[0]-12)
        for off, g in ((0., .55), (.25, 1.)):                                                              # it leans on the off-beat, clear of the kick
            k = sec(.30); bass.put((np.sin(tau*f*k)+.30*np.sin(tau*2*f*k)+.10*np.sin(tau*3*f*k))*(1-np.exp(-k/.006))*np.exp(-k*4.5)*ease((.30-k)/.05), t+off, .20*g)
        k = sec(.09); s = low(high(rng.normal(size=len(k)), 4200), 9000)*(1-np.exp(-k/.003))*np.exp(-k*46); brush.put(s, t+.25, .110, .30); brush.put(s, t+.125, .040, -.35); brush.put(s, t+.375, .048, -.2)
        if i % 2: k = sec(.30); brush.put(low(high(rng.normal(size=len(k)), 900), 5200)*(1-np.exp(-k/.002))*np.exp(-k*17), t, .200, -.08)
    return bass.x, brush.x
def wind():
    # Air over the field: always there, rising to the drop; then the gust, wide and falling.
    n = np.stack([rng.normal(size=N) for _ in 'lr'], 1); soft = high(low(n, 900), 160); airy = low(high(n, 700), 3600)
    breathe = 1+.35*np.sin(tau*.23*T+.6)+.20*np.sin(tau*.41*T+2); up = np.where(T < DROP, ease((T-BUILD)/3.6), 0)
    g = np.where(T >= DROP, (1-np.exp(-(T-DROP)/.045))*np.exp(-(T-DROP)/1.15), 0); sway = np.stack([1+.45*np.sin(tau*.31*T), 1-.45*np.sin(tau*.31*T)], 1)
    x = soft*(.085*breathe*(1-.5*ease((T-SETTLE)/3)))[:, None]+airy*(.115*up**2)[:, None]+(airy*.24+soft*.36)*g[:, None]*sway
    k = np.maximum(T-DROP, 0); x += (np.where(T >= DROP, np.sin(tau*39*k)*np.exp(-k*2.2)*(1-np.exp(-k/.004)), 0)*.17)[:, None]; return x
def room(x, d=2.6):
    k = sec(d); ir = np.stack([low(high(rng.normal(size=len(k)), 220), 4200)*np.exp(-k*2.7)*ease(k/.018) for _ in 'lr'], 1); ir /= np.sqrt((ir**2).sum(0)); n = N+len(k); return np.fft.irfft(np.fft.rfft(x, n, axis=0)*np.fft.rfft(ir, n, axis=0), n, axis=0)[:N]

def render():
    kick, bells, pad, voice, (bass, brush), air = kicks(), melody(), pads(), lead(), rhythm(), wind()
    duck = np.ones(N)                                                                                      # the full part gives way a little to each kick
    for t in KICKS:
        if DROP <= t < SETTLE: duck = np.minimum(duck, 1-.38*np.where(T >= t, np.exp(-(T-t)/.13)*(1-np.exp(-np.maximum(T-t, 0)/.004)), 0))
    hold = (1-.90*ease((T-7.72)/.10)*(T < DROP))[:, None]                                                  # a held breath before the gust
    wet = room(bells*.75+voice*.8+pad*.35+brush*.5)
    x = (pad*duck[:, None]+bells+voice+air+bass*duck[:, None]+brush+wet*.62)*hold+kick
    x = high(x, 24); x *= (ease(T/.05)*ease((END-T)/1.3))[:, None]; x = np.tanh(x*1.15); return x*(.84/np.abs(x).max()), kick
if __name__ == '__main__':
    x, kick = render()
    with wave.open(sys.argv[1], 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes((x*32767).round().astype('<i2').tobytes())
    db = lambda a, b: round(float(20*np.log10(np.sqrt((x[int(a*R):int(b*R)]**2).mean())+1e-9)), 1)
    print('MUSIC', len(x)/R, 's  peak dB', round(float(20*np.log10(np.abs(x).max())), 2), '| rms dB: calm', db(0, 4), 'build', db(4, 7.7), 'breath', db(7.85, 8), 'drop', db(8, 12), 'aurora', db(12, 16), 'settling', db(16, 19), 'last .1 s', db(19.9, 20))
    if '--check' in sys.argv:
        late = []
        for t, g in zip(KICKS, KICK_GAIN):                                                                 # when each kick passes a tenth of its own height
            i = int(t*R); w = np.abs(kick[i:i+int(.2*R), 0]); before = np.abs(kick[max(i-48, 0):i+1, 0]).max(); late.append(1000*np.argmax(w > before+.1*w.max())/R)
        lo = low(x.mean(1), 130); env = np.sqrt(low(lo**2, 60).clip(0)); print('KICKS', len(late), 'onset ms: mean', round(np.mean(late), 2), 'worst', round(max(late), 2))
        X = np.abs(np.fft.rfft(x.mean(1)))**2; f = np.fft.rfftfreq(N, 1/R); print('SPECTRUM % below 120 Hz', round(100*X[f < 120].sum()/X.sum(), 1), ' above 5 kHz', round(100*X[f > 5000].sum()/X.sum(), 2), '| biggest step at the ends', round(float(max(np.abs(x[0]).max(), np.abs(x[-1]).max())), 5), '| clipped', int((np.abs(x) >= .999).sum()))
        l, r = x.T; print('WIDTH side/mid dB: calm', *(round(10*np.log10((((l-r)[int(a*R):int(b*R)])**2).mean()/(((l+r)[int(a*R):int(b*R)])**2).mean()), 1) for a, b in ((0, 4), (8, 16))), ' notes', len(NOTES))
