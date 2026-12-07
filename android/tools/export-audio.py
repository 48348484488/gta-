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

# Seamless procedural engine loops: four combustion timbres, idle and loaded.
# All oscillators use integer cycles over the loop, including band-limited noise.
import random
rate=22050
duration=2
length=rate*duration
profiles=[(64,4,.48),(52,8,.68),(38,6,.75),(92,2,.38)]
for family,(base,cyl,rough) in enumerate(profiles):
    for loaded in (0,1):
        rng=random.Random(1701+family*17+loaded)
        noise=[(rng.randint(17,260),rng.uniform(0,2*math.pi),rng.uniform(.4,1)) for _ in range(18)]
        fundamental=base*(1.5 if loaded else 1)
        cycles=round(fundamental*duration)
        result=[]
        for k in range(length):
            t=k/length
            theta=2*math.pi*cycles*t
            pulse=sum(math.sin(theta*h+(.18*h))*(.68**(h-1))/math.sqrt(h) for h in range(1,9))
            firing=math.sin(2*math.pi*round(cycles/cyl)*t)*.25
            texture=sum(math.sin(2*math.pi*n*t+p)*a for n,p,a in noise)/len(noise)
            intake=math.sin(2*math.pi*cycles*2*t+rough*math.sin(2*math.pi*7*t))
            val=math.tanh(pulse*(.62+.20*loaded)+rough*(.18*firing+.35*texture)+(.06+.13*loaded)*intake)
            result.append(round(val*32767*.30))
        peak=max(map(abs,result))
        assert 0<peak<32767 and len(result)==44100
        assert abs(result[0]-result[-1])<=max(abs(a-b) for a,b in zip(result,result[1:])), 'Engine loop seam discontinuity'
        with wave.open(str(out/f'engine_{family}_{loaded}.wav'),'wb') as f:
            f.setparams((1,2,rate,0,'NONE','not compressed'));f.writeframes(struct.pack('<'+'h'*len(result),*result))
print('Generated 8 seamless procedural engine loops (4 families, idle/load)')
