"""Validate the exported release, including a full decode of both films."""
import base64
import hashlib
import json
from pathlib import Path
import re
import struct
import subprocess

out = Path('delivery')
site = Path('site')
work = Path('work')
work.mkdir(exist_ok=True)
master = out / 'FED-003.mp4'
offline = out / 'FED-003.html'
model = out / 'FED-003-GT3RS.glb'
blend = out / 'FED-003-GT3RS.blend'
order = json.loads((site / 'film/list.json').read_text())
movie = b''.join((site / name).read_bytes() for name in order)
web = work / 'verified.mp4'
web.write_bytes(movie)

def verify_movie(path, w, h, rate):
    params = ['ffprobe','-v','error','-show_format','-show_streams','-of','json',str(path)]
    data = json.loads(subprocess.check_output(params))
    assert abs(float(data['format']['duration']) - 39) < .02
    v, a = data['streams']
    assert v['codec_name'] == 'h264' and v['pix_fmt'] == 'yuv420p'
    assert (v['width'],v['height']) == (w,h)
    assert v['avg_frame_rate'] == str(rate) + '/1'
    assert int(v['nb_frames']) == 39*rate
    assert a['channels'] == 2 and a['codec_name'] == 'aac' and a['sample_rate'] == '48000'
    assert abs(float(a['duration'])-float(v['duration'])) < .04
    subprocess.run(['ffmpeg','-v','error','-xerror','-i',str(path),'-map','0:v','-map','0:a','-f','null','-'],check=True)
    print(path, w, h, rate, v['nb_frames'], a['sample_rate'], 'decoded')

verify_movie(master,1920,1080,48)
verify_movie(web,1280,720,24)
page = offline.read_text()
assert 'fetch(' not in page
assert not re.search(r'(?:src|href)="\./',page)
assert base64.b64decode(re.search('data:video/mp4;base64,([A-Za-z0-9+/=]+)',page)[1],validate=True) == movie
for name in ['livery.png','canopy.webp','inter-400.ttf','inter-700.ttf']:
    assert base64.b64encode((site/name).read_bytes()).decode() in page
print('Embedded movie, fonts, material atlas and canopy verified')
glb = model.read_bytes()
magic,version,length,n,kind = struct.unpack_from('<5I',glb)
assert (magic,version,length,kind) == (0x46546c67,2,len(glb),0x4e4f534a)
doc = json.loads(glb[20:20+n])
assert all('uri' not in img for img in doc['images'])
assert len(doc['images']) == 2 and len(doc['meshes']) == 115
assert {m['name'] for m in doc['meshes']} >= {'key-start','footrest','wing','rim'}
assert len(doc['materials']) == 27 and blend.stat().st_size>5000000
for f in [master,web,offline,model,blend]:
    print(hashlib.sha256(f.read_bytes()).hexdigest(),f)
