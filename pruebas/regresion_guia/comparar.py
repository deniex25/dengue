import json,sys
import re
def enmascarar(d):
    return {k:(re.sub(r'\d{1,2}/\d{1,2}/\d{4}, \d{1,2}:\d{2}:\d{2}[^A-Za-z]*(a|p)\.\s?m\.','FECHAHORA',v) if isinstance(v,str) else v) for k,v in d.items()}
a=enmascarar(json.load(open(sys.argv[1])));b=enmascarar(json.load(open(sys.argv[2])))
dif=[k for k in sorted(set(a)|set(b)) if a.get(k)!=b.get(k)]
print('claves:',len(a),len(b),'| diferencias:',len(dif))
for k in dif[:15]:
    x,y=str(a.get(k)),str(b.get(k))
    i=next((j for j in range(min(len(x),len(y))) if x[j]!=y[j]),min(len(x),len(y)))
    print('-',k,'\n   A:',x[max(0,i-80):i+120],'\n   B:',y[max(0,i-80):i+120])
