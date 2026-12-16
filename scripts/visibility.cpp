// Diffuse visibility for the assembled chassis. Orthographic depth probes
// integrate both hemispheres because the parametric sheets are two-sided.
#include <fstream>
#include <vector>
#include <cmath>
#include <algorithm>
#include <cstdint>
#include <iostream>
using namespace std;
struct Vec {
 float x,y,z;
 float dot(Vec b)const{return x*b.x+y*b.y+z*b.z;}
};
struct Vertex { Vec p,n; float r,g,b,rough,kind,s,t; };
struct Acc {float p=0,m=0,totalP=0,totalM=0;};
template<class T> vector<T> readFile(string name){
 ifstream f(name,ios::binary|ios::ate);if(!f)throw runtime_error(name);
 vector<T> v(f.tellg()/sizeof(T)); f.seekg(0); f.read((char*)v.data(),v.size()*sizeof(T));return v;
}
int main(int argc,char **argv){
 string path=argv[1];
 auto v=readFile<Vertex>(path+"/car.v"); auto f=readFile<int>(path+"/car.i");
 int n=v.size(),N=176,W=1944;
 vector<Acc> a(n);
 vector<Vec> q(n);
 vector<float> z(W*W,-5);
 for(int j=0;j<N;j++){
  float t=2.39996323*j,b=1-2*(j+.5f)/N,r=sqrt(1-b*b),c=cos(t),s=sin(t);
  Vec Z{r*c,b,r*s},X{-s,0,c},Y{-b*c,r,-b*s};
  fill(z.begin(),z.end(),-5);
  for(int k=0;k<n;k++){
   Vec p=v[k].p;p.y-=.68f;
   q[k]={W*.5f+X.dot(p)*(W/5.24f),W*.5f+Y.dot(p)*(W/5.24f),Z.dot(p)};
  }
  for(size_t l=0;l<f.size();l+=3){
   auto i=f[l];
   if(v[i].kind==4||v[i].kind==5||v[i].kind==7)continue;
   Vec A=q[i],B=q[f[l+1]],C=q[f[l+2]];
   float ax=A.x-C.x,bx=B.x-C.x,ay=A.y-C.y,by=B.y-C.y;
   float den=ax*by-bx*ay;
   if(abs(den)<.002f)continue;
   int x0=ceil(min({A.x,B.x,C.x})),x1=floor(max({A.x,B.x,C.x}));
   int y0=ceil(min({A.y,B.y,C.y})),y1=floor(max({A.y,B.y,C.y}));
   for(int y=y0;y<=y1;y++){
    float u=((x0-C.x)*by-(y-C.y)*bx)/den,w=((y-C.y)*ax-(x0-C.x)*ay)/den;
    for(int x=x0;x<=x1;x++,u+=by/den,w-=ay/den)if(u>=0&&w>=0&&u+w<=1){
     auto &d=z[y*W+x];d=max(d,C.z+u*(A.z-C.z)+w*(B.z-C.z));
    }
   }
  }
  for(int i=0;i<n;i++){
   auto &p=q[i];auto &o=a[i];
   float cosn=Z.dot(v[i].n),weight=abs(cosn)*(.82f+.18f*b);
   if(v[i].kind==5)continue;
   float vis=z[int(p.y+.5f)*W+int(p.x+.5f)]-p.z<.004f+.0017f/(.045f+abs(cosn))?1:0;
   if(cosn>0){o.totalP+=weight;o.p+=weight*vis;}
   else{o.totalM+=weight;o.m+=weight*vis;}
  }
 }
 vector<float> data(n);
 for(int i=0;i<n;i++){
  auto &o=a[i]; float p=max(o.p/max(.01f,o.totalP),o.m/max(.01f,o.totalM));
  data[i]=max(o.totalP,o.totalM)<.1f?.93f:p;
 }
 // Bilateral mesh diffusion removes pixel-scale depth noise without crossing seams.
 for(int pass=0;pass<2;pass++){
  vector<float> sum(n),count(n);
  for(size_t j=0;j<f.size();j+=3)for(int k=0;k<3;k++){
   int u=f[j+k],w=f[j+(k+1)%3];float amount=clamp(v[u].n.dot(v[w].n),0.f,1.f);
   sum[u]+=data[w]*amount;sum[w]+=data[u]*amount;count[u]+=amount;count[w]+=amount;
  }
  for(int i=0;i<n;i++)data[i]=(data[i]*5+sum[i])/(5+count[i]);
 }
 ofstream dst(path+"/car.ao",ios::binary);
 for(int i=0;i<n;i+=2){
  auto nib=[&](int k){return k>=n?0:int(round(15*clamp(data[k],0.f,1.f)));};
  dst.put(char(nib(i)+16*nib(i+1)));
 }
 cerr<<n<<" car vertices, "<<f.size()/3<<" triangles, "<<N<<" directions"<<endl;
}
