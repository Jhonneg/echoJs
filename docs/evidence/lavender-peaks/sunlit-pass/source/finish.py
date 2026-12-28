# python3 finish.py FRAMES_DIR OUT_DIR [WIDTHxHEIGHT]   Checks the 480 frames, adds the music, writes clip.mp4 and moments.jpg, and estimates flashing.
import sys, shutil, struct, subprocess, time
from pathlib import Path
sys.dont_write_bytecode = True
import numpy as np
from timeline import FPS, END
FRAMES, HERE = round(END*FPS), Path(__file__).resolve().parent
MOMENTS = (1, 6.5, 8.4, 9.6, 13, 18)
W, H = 240, 135                                                      # the size at which light is measured
def files(d, size):
    # Present, complete to the last byte, and the right size. Reads only the two ends of each file.
    bad = []
    for f in range(FRAMES):
        p = d/f'{f:04d}.png'
        if not p.exists(): bad.append(f'{p.name} missing'); continue
        with open(p, 'rb') as h:
            a = h.read(24); h.seek(-min(12, p.stat().st_size), 2); z = h.read()
        if a[:8] != b'\x89PNG\r\n\x1a\n' or z[4:8] != b'IEND': bad.append(f'{p.name} is cut short or not a PNG')
        elif struct.unpack('>II', a[16:24]) != size: bad.append(f'{p.name} is {struct.unpack(">II", a[16:24])}')
    return bad
class Flash:
    """Counts opposing changes of light, pixel by pixel. A flash is a pair of changes of at least a tenth of full light, there and back,
    whose darker side is below .80. The worst case is the largest share of any 10 degree view (a third of the picture each way) that
    flashes more than three times within one second."""
    def __init__(m): m.i = 0; m.worst = m.strict = 0.; m.when = m.when2 = 0; m.jump = (0., 0); m.ring = np.zeros((FPS, H, W), bool); m.count = np.zeros((H, W), 'i2'); m.mean = None
    @staticmethod
    def share(mask):
        # The mean over every window of a third by a third, through a running sum.
        h, w = H//3, W//3; s = np.pad(mask.astype('f8').cumsum(0).cumsum(1), ((1, 0), (1, 0))); return float((s[h:, w:]-s[:-h, w:]-s[h:, :-w]+s[:-h, :-w]).max()/(h*w))
    def add(m, L):
        if m.mean is None: m.top = L.copy(); m.bottom = L.copy(); m.way = np.zeros((H, W), 'i1')
        else:
            d = abs(L.mean()-m.mean)
            if d > m.jump[0]: m.jump = (float(d), m.i)
        m.mean = L.mean(); m.top = np.maximum(m.top, L); m.bottom = np.minimum(m.bottom, L)
        fall = (m.way >= 0) & (m.top-L >= .10) & (L < .80); rise = (m.way <= 0) & (L-m.bottom >= .10) & (m.bottom < .80) & ~fall
        m.top = np.where(fall, L, m.top); m.bottom = np.where(fall | rise, L, m.bottom); m.top = np.where(rise, L, m.top); m.way = np.where(fall, -1, np.where(rise, 1, m.way)).astype('i1')
        k = m.i % FPS; m.count += (fall | rise).astype('i2')-m.ring[k]; m.ring[k] = fall | rise
        a = m.share(m.count//2 > 3); b = m.share(m.count > 3)
        if a > m.worst: m.worst, m.when = a, m.i
        if b > m.strict: m.strict, m.when2 = b, m.i
        m.i += 1
LINEAR = np.array([c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in np.arange(256)/255], 'f4')
def encode(d, wav, clip, crf, measure):
    # One pass over the frames: ffmpeg writes the clip and hands back a small copy of every frame to be measured.
    small = ['-map', '[b]', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'] if measure else []
    tone = 'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[a]'; graph = f'[0:v]split[c][s];[c]{tone};[s]scale={W}:{H}:flags=area[b]' if measure else f'[0:v]{tone}'
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-xerror', '-framerate', str(FPS), '-i', str(d/'%04d.png'), '-i', str(wav), '-filter_complex', graph, '-map', '[a]', '-map', '1:a', '-c:v', 'libx264', '-preset', 'medium', '-crf', str(crf), '-pix_fmt', 'yuv420p',
        '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-t', str(END), '-movflags', '+faststart', str(clip)]+small, stdout=subprocess.PIPE)
    flash, dark = Flash(), []
    while measure:
        b = p.stdout.read(W*H*3)
        if len(b) < W*H*3: break
        rgb = LINEAR[np.frombuffer(b, 'u1').reshape(H, W, 3)]; L = rgb@np.array([.2126, .7152, .0722], 'f4')
        if L.mean() < .15 or (L < .004).mean() > .05: dark.append(flash.i)           # nothing in this landscape is ever black
        flash.add(L)
    if p.wait(): sys.exit('ffmpeg failed: a frame is broken')
    return flash, dark
def moments(d, out):
    n = [min(round(t*FPS), FRAMES-1) for t in MOMENTS]; cmd = ['ffmpeg', '-v', 'error', '-y']
    for f in n: cmd += ['-i', str(d/f'{f:04d}.png')]
    g = ';'.join(f'[{i}]scale=960:540:flags=lanczos[m{i}]' for i in range(6))+';'+''.join(f'[m{i}]' for i in range(6))+'xstack=inputs=6:fill=white:layout=0_0|968_0|0_548|968_548|0_1096|968_1096'
    subprocess.run(cmd+['-filter_complex', g, '-frames:v', '1', '-q:v', '2', str(out)], check=True)
if __name__ == '__main__':
    d, out = Path(sys.argv[1]), Path(sys.argv[2]); size = tuple(int(x) for x in sys.argv[3].split('x')) if len(sys.argv) > 3 else (1920, 1080); t0 = time.time(); out.mkdir(parents=True, exist_ok=True)
    bad = files(d, size)
    if bad: sys.exit(f'{len(bad)} of {FRAMES} frames are not usable: '+'; '.join(bad[:12]))
    print('FRAMES', FRAMES, 'present, whole and', f'{size[0]}x{size[1]}'); wav, part = d/'track.wav', d/'clip.part.mp4'
    print(subprocess.run([sys.executable, str(HERE/'music.py'), str(wav), '--check'], check=True, capture_output=True, text=True).stdout.strip())
    flash, dark = encode(d, wav, part, 17, True)
    if dark or flash.i != FRAMES: part.unlink(); sys.exit(f'read {flash.i} frames; black or nearly black: {dark[:20]}')
    for crf in (19, 21, 23):
        if part.stat().st_size < 45e6: break
        print('over 45 MB, trying again at crf', crf); encode(d, wav, part, crf, False)
    shutil.move(part, out/'clip.mp4')
    wav.unlink(); moments(d, out/'moments.jpg')
    print(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'stream=codec_name,width,height,pix_fmt,nb_frames,duration:format=duration,size', '-of', 'compact', str(out/'clip.mp4')], capture_output=True, text=True).stdout.strip())
    print(f'FLASH more than three flashes in a second: {100*flash.worst:.2f}% of a 10 degree view at worst (limit 25%), around {flash.when/FPS:.1f} s -> {"PASS" if flash.worst < .25 else "FAIL"}')
    print(f'      stricter, more than three changes either way in a second: {100*flash.strict:.2f}%, around {flash.when2/FPS:.1f} s'); print(f'JUMP  largest average brightness change between neighbouring frames: {100*flash.jump[0]:.2f}% at {flash.jump[1]/FPS:.2f} s'); print('DONE in', round(time.time()-t0), 's')
