#include <math.h>
// pinta triângulos no quadro da textura: id do triângulo e coordenadas dentro dele
void rast(int nt,const float*uv,int S,int*id,float*b1,float*b2){
  for(int t=0;t<nt;t++){const float*p=uv+6*t;float x0=p[0]*S-.5f,y0=p[1]*S-.5f,x1=p[2]*S-.5f,y1=p[3]*S-.5f,x2=p[4]*S-.5f,y2=p[5]*S-.5f;
    float d=(x1-x0)*(y2-y0)-(x2-x0)*(y1-y0); if(fabsf(d)<1e-12f)continue;
    int a=(int)floorf(fminf(x0,fminf(x1,x2)))-1,b=(int)ceilf(fmaxf(x0,fmaxf(x1,x2)))+1,c=(int)floorf(fminf(y0,fminf(y1,y2)))-1,e=(int)ceilf(fmaxf(y0,fmaxf(y1,y2)))+1;
    if(a<0)a=0;if(c<0)c=0;if(b>=S)b=S-1;if(e>=S)e=S-1;
    for(int y=c;y<=e;y++)for(int x=a;x<=b;x++){float u=((x-x0)*(y2-y0)-(x2-x0)*(y-y0))/d,v=((x1-x0)*(y-y0)-(x-x0)*(y1-y0))/d;
      if(u>=-1e-4f&&v>=-1e-4f&&u+v<=1.0001f){int k=y*S+x;id[k]=t;b1[k]=u;b2[k]=v;}}}
}
