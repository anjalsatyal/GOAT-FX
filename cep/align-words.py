"""One offline alignment job. Messages on stdout are newline-delimited JSON."""
import json
import math
import os
from pathlib import Path
import re
import resource
import subprocess
import sys
import time


def send(**data):
    print(json.dumps(data, allow_nan=False), flush=True)


def swap():
    try:
        raw = subprocess.check_output(['/usr/sbin/sysctl', '-n', 'vm.swapusage'], text=True)
    except (OSError, subprocess.CalledProcessError):
        return None
    match = re.search(r'used\s*=\s*([\d.]+)M', raw)
    return float(match[1]) if match else None


def restore_words(text, tokens):
    # Boundaries in the user's text are authoritative even when the tokenizer
    # splits a conjunct, attaches punctuation or merges adjacent words.
    words = text.split()
    compact = ''.join(words)
    if compact != ''.join(''.join(t.word.split()) for t in tokens):
        raise ValueError('Alignment lost characters. Try a shorter selection.')
    rows = []
    i = offset = 0
    for word in words:
        left, right, score = None, None, 1
        consumed = 0
        while consumed < len(word):
            t = tokens[i]
            size = len(''.join(t.word.split()))
            if size == 0:
                i += 1
                continue
            count = min(size-offset, len(word)-consumed)
            duration = t.end-t.start
            if left is None:
                left = t.start+duration*offset/size
            right = t.start+duration*(offset+count)/size
            score = min(score, float(t.probability or 0))
            if offset or count < size or duration <= 0:
                score = 0
            offset += count
            consumed += count
            if offset == size:
                i += 1
                offset = 0
        rows.append(dict(word=word, start=round(left,3), end=round(right,3),
                         confidence=round(score,3) if math.isfinite(score) else 0))
    return rows


def run(job):
    begin = time.monotonic()
    before = swap()
    c = job['context']
    home = Path(job['home'])
    os.nice(10)
    send(stage='Rendering comp audio', percent=3)
    audio = Path.cwd()/'mix.aif'
    renderer = Path(c['renderer'])
    if not renderer.is_file():
        raise ValueError('Cannot find aerender for this AE version.')
    command = [str(renderer), '-project', c['project'], '-comp', c['name'],
               '-s', str(c['first']), '-e', str(c['last']), '-OMtemplate', 'AIFF 48kHz',
               '-output', str(audio), '-sound', 'OFF']
    with open('render.log','wb') as log:
        rendered = subprocess.run(command, stdout=log, stderr=log)
    if rendered.returncode or not audio.exists():
        raise ValueError('Audio render failed. Check AIFF 48kHz and the saved comp.')
    send(stage='Preparing audio', percent=22)
    subprocess.run(['ffmpeg','-nostdin','-v','error','-i',str(audio),'-ac','1',
                    '-ar','16000','-f','f32le','speech.raw'], check=True)
    send(stage='Loading Whisper turbo', percent=30)
    import numpy as np
    import torch
    import whisper
    import stable_whisper
    speech = np.fromfile('speech.raw', dtype='<f4')
    if not len(speech) or not np.any(speech):
        raise ValueError('No audible comp audio.')
    torch.set_num_threads(2)
    # Load by local filename so no download can start from the panel.
    # Map the half-precision checkpoint instead of retaining a second heap copy.
    checkpoint = torch.load(str(home/'models/large-v3-turbo.pt'), map_location='cpu',
                            weights_only=True, mmap=True)
    model = whisper.Whisper(whisper.ModelDimensions(**checkpoint['dims']))
    model.load_state_dict(checkpoint['model_state_dict'])
    del checkpoint
    stable_whisper.modify_model(model)
    model.eval()
    model.set_alignment_heads(whisper._ALIGNMENT_HEADS['turbo'])
    text = ' '.join(job['transcript'].split())
    lang = 'ne' if re.search('[\u0900-\u097f]', text) else 'en'
    def progress(done,total):
        send(stage='Aligning words',percent=min(99,50+int(49*done/max(total,1))))
    progress(0,1)
    result = model.align(speech,text,language=lang,regroup=False,verbose=False,
                         progress_callback=progress,remove_instant_words=False)
    if not result:
        raise ValueError('No speech match. Check the transcript.')
    rows = restore_words(text,result.all_words())
    peak = max(resource.getrusage(who).ru_maxrss for who in
               (resource.RUSAGE_SELF,resource.RUSAGE_CHILDREN))
    send(result=dict(rows=rows, seconds=round(time.monotonic()-begin,1),
                     peakMiB=round(peak/1048576), swapBefore=before, swapAfter=swap()))


if __name__ == '__main__':
    try:
        run(json.load(sys.stdin))
    except Exception as exc:
        send(error=str(exc)[:240] or type(exc).__name__)
        sys.exit(1)
