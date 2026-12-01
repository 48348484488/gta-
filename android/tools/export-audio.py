# Generate original RetroSynthAudio tone parameters as PCM, with no network/runtime dependency.
from pathlib import Path
import math, wave, struct
out=Path(__file__).resolve().parents[1]/'app/src/main/assets'
out.mkdir(parents=True,exist_ok=True)
tones=[(520,110,.08,'saw',.065),(620,150,.055,'square',.05),(190,65,.09,'triangle',.075),(230,85,.075,'saw',.07),(170,55,.14,'saw',.09),(130,34,.36,'saw',.12),(660,1020,.12,'triangle',.07),(260,480,.14,'sine',.075),(760,480,.2,'saw',.07),(523,784,.18,'triangle',.085),(420,540,.05,'triangle',.045),(280,420,.06,'square',.055),(140,95,.04,'triangle',.04)]
for i,(a,b,d,kind,peak) in enumerate(tones):
    rate=22050;phase=0.;samples=[]
    for k in range(round(rate*d)):
        t=k/rate;phase=(phase+a*(b/a)**(t/d)/rate)%1
        value={'saw':2*phase-1,'square':1 if phase<.5 else -1,'triangle':1-4*abs(phase-.5),'sine':math.sin(2*math.pi*phase)}[kind]
        gain=peak*t/.01 if t<.01 else peak*(.0001/peak)**((t-.01)/(d-.01))
        samples.append(struct.pack('<h',round(value*gain*32767)))
    with wave.open(str(out/f'tone_{i}.wav'),'wb') as f:
        f.setparams((1,2,rate,0,'NONE','not compressed'));f.writeframes(b''.join(samples))
print('Generated',len(tones),'original synth tones')
