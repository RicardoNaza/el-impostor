// gcc -O3 -march=native -ffast-math -fopenmp -shared -fPIC sdf.c -o sdf.so -lm
#include <math.h>
#include <stdlib.h>
typedef struct{float t,op,k,sc,m[12],p[4];}Pr; // t 0 elipsoide, 1 cono redondeado (+Y)
static inline float mx(float a,float b){return a>b?a:b;}
static inline float dp(const Pr*q,float x,float y,float z){
  const float*m=q->m; float X=m[0]*x+m[1]*y+m[2]*z+m[3],Y=m[4]*x+m[5]*y+m[6]*z+m[7],Z=m[8]*x+m[9]*y+m[10]*z+m[11];
  if(q->t<.5f){float a=q->p[0],b=q->p[1],c=q->p[2];float k0=sqrtf(X*X/(a*a)+Y*Y/(b*b)+Z*Z/(c*c)),k1=sqrtf(X*X/(a*a*a*a)+Y*Y/(b*b*b*b)+Z*Z/(c*c*c*c));float mn=a<b?(a<c?a:c):(b<c?b:c);return k1<1e-6f?-mn:k0*(k0-1.f)/k1*q->sc;}
  float h=q->p[0],r1=q->p[1],r2=q->p[2],b=(r1-r2)/h,a=sqrtf(mx(0,1-b*b)),qx=sqrtf(X*X+Z*Z),qy=Y,k=-qx*b+qy*a;
  if(k<0)return(sqrtf(qx*qx+qy*qy)-r1)*q->sc; if(k>a*h)return(sqrtf(qx*qx+(qy-h)*(qy-h))-r2)*q->sc; return(qx*a+qy*b-r1)*q->sc;}
static inline float sminf(float a,float b,float k){float d=fabsf(a-b);if(k<=0||d>=k)return a<b?a:b;float h=(k-d)/k;return(a<b?a:b)-h*h*k*.25f;}
static float ev(const Pr*P,int n,float x,float y,float z){float d=9;for(int i=0;i<n;i++){const Pr*q=P+i;if(q->op>2.5f)continue;float e=dp(q,x,y,z);if(q->op<.5f)d=sminf(d,e,q->k);else if(q->op<1.5f)d=-sminf(-d,e,q->k);else d=-sminf(-d,-e,q->k);}return d;}
void grid(const Pr*P,int n,const float*o,float h,const int*N,float*out){
#pragma omp parallel for schedule(dynamic,2)
 for(int i=0;i<N[0];i++)for(int j=0;j<N[1];j++)for(int k=0;k<N[2];k++)out[((long)i*N[1]+j)*N[2]+k]=ev(P,n,o[0]+i*h,o[1]+j*h,o[2]+k*h);}
void pts(const Pr*P,int n,const float*v,int m,float*out){
#pragma omp parallel for
 for(int i=0;i<m;i++)out[i]=ev(P,n,v[3*i],v[3*i+1],v[3*i+2]);}
void cada(const Pr*P,int n,const float*v,int m,float*out){
#pragma omp parallel for
 for(int i=0;i<m;i++)for(int j=0;j<n;j++)out[(long)i*n+j]=dp(P+j,v[3*i],v[3*i+1],v[3*i+2]);}
