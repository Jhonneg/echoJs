# python3 music.py out.wav   A 14 s generated track at 120 bpm: quiet arpeggio, build from 1.6 s, drop at 6 s, tail from 12.
import sys, wave
import numpy as np
R, D, T = 48000, 6., 14.; n = int(R*T); t = np.arange(n)/R; rng = np.random.default_rng(3); out = np.zeros((n, 2))
hz = lambda m: 440*2**((m-69)/12)
def low(x, a):  # smooth spectral low-pass
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1/R); return np.fft.irfft(X/(1+(f/a)**4), len(x))
def high(x, a): return x-low(x, a)
def put(sig, at, gain=1, pan=0):
    i = int(at*R); sig = sig[:max(0, n-i)]; out[i:i+len(sig), 0] += sig*gain*(1-pan)**.5; out[i:i+len(sig), 1] += sig*gain*(1+pan)**.5
chords = [(57, 60, 64, 71), (53, 57, 60, 67), (48, 55, 64, 67), (55, 59, 62, 69)]
def saw(f, k): return 2*((f*k+rng.random()) % 1)-1
for bar in range(7):
    c = chords[(bar+1) % 4] if bar < 3 else chords[(bar-3) % 4]; at = 2.*bar; k = np.arange(int(R*2.3))/R
    env = np.minimum(1, k/.12)*np.clip((2.3-k)/.3, 0, 1); full = at >= D and at < 12
    for m in c:
        for d in (-.09, .0, .08):
            s = low(saw(hz(m+d), k), 2600 if full else 500+160*bar); put(s*env, at, .030 if full else .022, d*6)
    for i in range(8):  # plucked bells, denser through the build
        for half in ((0, .125) if bar == 2 or full else (0,)):
            m = c[(i*3+bar) % 4]+12+12*(i % 3 == 2); q = np.arange(int(R*.9))/R
            put((np.sin(2*np.pi*hz(m)*q)+.35*np.sin(4*np.pi*hz(m)*q))*np.exp(-q*7), at+i*.25+half, .055 if at < 12 else .03, .5*np.sin(i*2.1+bar))
    if full:
        for i in range(4):
            q = np.arange(int(R*.42))/R; put(np.sin(2*np.pi*(47*q+34*(1-np.exp(-q*32))/8))*np.exp(-q*7.5), at+i*.5, .52)
            q = np.arange(int(R*.24))/R; put(low(saw(hz(c[0]-24), q), 340)*np.minimum(1, q/.01)*np.exp(-q*4), at+i*.5+.25, .27)
            q = np.arange(int(R*.07))/R; put(high(rng.normal(size=len(q)), 7000)*np.exp(-q*60), at+i*.5+.25, .07, .2)
            if i % 2: q = np.arange(int(R*.25))/R; put(high(rng.normal(size=len(q)), 1400)*np.exp(-q*19), at+i*.5, .13, -.1)
k = np.arange(int(R*4.3))/R; w = k/4.3  # wind rising into the drop, a held breath, then the gust
put(high(low(rng.normal(size=len(k)), 5000), 500)*w**2.6*np.clip((4.3-k)/.06, 0, 1), 1.6, .20)
k = np.arange(int(R*3.4))/R; put(low(high(rng.normal(size=len(k)), 260), 4200)*np.minimum(1, k/.03)*np.exp(-k*1.25), D, .20, -.3); put(np.sin(2*np.pi*41*k)*np.exp(-k*2.4), D, .30)
echo = out.copy()  # simple stereo echo for space
for i, g in enumerate((.30, .17, .09)):
    d = int(R*.375*(i+1)); out[d:] += echo[:-d, ::(-1 if i % 2 == 0 else 1)]*g
out *= np.clip((T-t)/1.6, 0, 1)[:, None]; out = np.tanh(out*1.25); out *= .84/np.abs(out).max()
with wave.open(sys.argv[1], 'wb') as f: f.setnchannels(2); f.setsampwidth(2); f.setframerate(R); f.writeframes((out*32767).astype('<i2').tobytes())
r = lambda a, b: round(20*np.log10(np.sqrt((out[int(a*R):int(b*R)]**2).mean())), 1); print('dB calm', r(0, 1.6), 'build', r(4, 6), 'drop', r(6, 10), 'tail', r(12.4, 14))
