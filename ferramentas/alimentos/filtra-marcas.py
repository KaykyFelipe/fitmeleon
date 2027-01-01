# Lê o arquivo aberto do Open Food Facts pela entrada padrão e guarda os produtos vendidos no Brasil: código 789 ou 790, ou o país marcado.
# A tabela incompleta também passa: gerar.py aproveita a linha em branco que vale zero e a que sai da conta das calorias.
import sys,csv
csv.field_size_limit(10**9)
r=csv.reader((l.replace('\0','') for l in sys.stdin),delimiter='\t',quoting=csv.QUOTE_NONE)
h=next(r); ix={k:i for i,k in enumerate(h)}
C=['code','product_name','generic_name','quantity','brands','categories_tags','serving_size','completeness','last_modified_t','energy-kcal_100g','energy-kj_100g','proteins_100g','carbohydrates_100g','fat_100g','fiber_100g','countries_tags','image_url','unique_scans_n']
w=csv.writer(open('br.csv','w'));w.writerow(C)
n=t=0
for x in r:
    t+=1
    if len(x)<10: continue
    v=[x[ix[k]] if ix[k]<len(x) else '' for k in C]
    if (len(x[0])==13 and x[0][:3] in('789','790')) or 'en:brazil' in v[C.index('countries_tags')]: w.writerow(v);n+=1
    if t%500000==0: print(t,n,file=sys.stderr,flush=True)
print('fim',t,n,file=sys.stderr)
