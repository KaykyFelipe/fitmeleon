# Lê o arquivo aberto do Open Food Facts pela entrada padrão e guarda só os produtos com código brasileiro (789 e 790) e valores completos.
import sys,csv
csv.field_size_limit(10**9)
r=csv.reader((l.replace('\0','') for l in sys.stdin),delimiter='\t',quoting=csv.QUOTE_NONE)
h=next(r); ix={k:i for i,k in enumerate(h)}
C=['code','product_name','generic_name','quantity','brands','categories_tags','serving_size','completeness','last_modified_t','energy-kcal_100g','energy-kj_100g','proteins_100g','carbohydrates_100g','fat_100g','fiber_100g']
w=csv.writer(open('br.csv','w'));w.writerow(C)
n=t=0
for x in r:
    t+=1
    c=x[0]
    if len(c)==13 and c[:3] in('789','790') and len(x)>=len(h)-2:
        v=[x[ix[k]] if ix[k]<len(x) else '' for k in C]
        if v[1] and v[11] and v[12] and v[13]: w.writerow(v);n+=1
    if t%500000==0: print(t,n,file=sys.stderr,flush=True)
print('fim',t,n,file=sys.stderr)
