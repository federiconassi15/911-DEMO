// Orthographic canopy impostors. Limb scaffold, shoots, and clusters of leaves.
#include <cstdint>
#include <cmath>
#include <random>
#include <vector>
#include <algorithm>
#include <fstream>
using namespace std;
constexpr int sizeN=768,W=sizeN*4,H=sizeN;
static float zb[W*H];
static uint8_t tex[W*H*4];
mt19937 rng(132518);
float r(){return generate_canonical<float,24>(rng);}
float g(){return (r()+r()+r()+r()-2)*1.732;}
float sq(float a){return a*a;}
int kind=0;
void span(float x,float y,float z,float a,float b,float shade,int type=0){
 int i0=max(0,(int)floor(x-a)),i1=min(sizeN-1,(int)ceil(x+a)),j0=max(0,(int)(y-b)),j1=min(H-1,(int)ceil(y+b));
 if(a<.3||b<.3)return;
 for(int j=j0;j<=j1;j++)for(int i=i0;i<=i1;i++){
  float u=(i-x)/a,v=(j-y)/b,d=u*u+v*v;
  if(d>1)continue;
  int k=j*W+kind*sizeN+i;
  if(zb[k]>z)continue;
  zb[k]=z;float lit=clamp(shade-.051f*v-.048f*u+.093f*r(),.02f,.99f);
  tex[4*k]=255*lit;tex[4*k+1]=type?0:255;tex[4*k+2]=clamp(115.f+z*.51f,0.f,255.f);tex[4*k+3]=255;
 }
}
void crown(float x,float y,float z,float width,float height){
 for(int i=0;i<64;i++){
  float a=g()*.45,b=g()*.48,c=g()*.48;
  if(a*a+b*b+c*c>1)continue;
  float cx=x+width*a,cy=y+height*b,cz=z+width*c,S=.456-.175*b-.077*a+.081*g()+.22*(.44-y/H);
  float k=3.+r()*12;
  for(int j=0;j<93;j++){
   float xx=g()*.66,yy=g()*.58,zz=g()*.47,h=1.1+r()*2.2;
   span(cx+xx*k,cy+yy*k,cz+k*zz,h*.94,h*(.45+r()*.49),S-.123*yy-.095*xx+.117*g());
  }
 }
}
void branch(float x,float y,float z,float angle,float turn,float length,float width,int n){
 float dx=sin(angle)*cos(turn),dz=sin(angle)*sin(turn),dy=-cos(angle);
 float X=x+dx*length,Y=y+dy*length,Z=z+dz*length;
 for(float i=0;i<=length;i+=.8){
  float t=i/length,a=max(.55f,width*(1-.45f*t));
  span(x+dx*i+1.4*sin(6.28*t),y+dy*i,z+dz*i,a,a,.38,1);
 }
 if(n>0){
  int forks=n==4?6:3;
  for(int b=0;b<forks;b++){
   float t=b?.52f+.48f*r():1;
   float aa=b?angle*.55+(.45f+r()*.77f):angle*.89+.142*g();
   float tt=b?turn+2.35*b+.39*g():turn+.3*g();
   branch(x+t*(X-x),y+t*(Y-y),z+t*(Z-z),aa,tt,length*(.53+.15*r()),width*.55,n-1);
  }
  if(n<3)crown(X,Y,Z,43+r()*25,45+r()*24);
 }else crown(X,Y,Z,41+r()*18,35+r()*15);
}
int main(){
 fill(zb,zb+W*H,-10000);
 for(kind=0;kind<4;kind++)branch(382,771,0,.027*g(),r()*6,258+kind*5,12,4);
 ofstream out("work/race/oak",ios::binary);out.write((char*)tex,sizeof(tex));
}
