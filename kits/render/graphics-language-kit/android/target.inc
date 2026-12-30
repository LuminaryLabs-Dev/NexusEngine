// Keep the logical canvas and its physical render target separate. Input and
// HUD coordinates remain in display pixels. Only the 3D image is scaled.
struct SurfaceTarget {
  GLuint fbo=0,color=0,depth=0;
  int w=0,h=0,displayW=0,displayH=0;
  double factor=1;
  int fast=0;
  void adapt(double average){
    if(average>22.5){factor=max(.625,factor-.125);fast=0;}
    else if(average<15&&++fast>=3){factor=min(1.,factor+.125);fast=0;}
    else if(average>=15)fast=0;
  }
  bool active=false;
  void release(){
    if(fbo)glDeleteFramebuffers(1,&fbo);
    if(color)glDeleteRenderbuffers(1,&color);
    if(depth)glDeleteRenderbuffers(1,&depth);
    fbo=color=depth=0;w=h=0;active=false;
  }
  void viewport(int x,int y,int vw,int vh,int cw,int ch,int dw,int dh,bool adaptive,bool force){
    if(cw<1||ch<1||dw<1||dh<1||dw>16384||dh>16384)return;
    displayW=dw;displayH=dh;
    const double scale=min({1.,double(dw)/cw,double(dh)/ch})*(adaptive&&cw>=640&&ch>=320?factor:1.);
    int width=max(1,int(round(cw*scale))),height=max(1,int(round(ch*scale)));
    bool need=force||width<dw||height<dh;
    if(fbo&&(!need||w!=width||h!=height))release();
    if(need&&!fbo){
      GLint rb=0;glGetIntegerv(GL_RENDERBUFFER_BINDING,&rb);
      glGenFramebuffers(1,&fbo);glBindFramebuffer(GL_FRAMEBUFFER,fbo);
      auto attach=[&](GLuint& id,GLenum format,GLenum target){
        glGenRenderbuffers(1,&id);glBindRenderbuffer(GL_RENDERBUFFER,id);
        glRenderbufferStorage(GL_RENDERBUFFER,format,width,height);
        glFramebufferRenderbuffer(GL_FRAMEBUFFER,target,GL_RENDERBUFFER,id);
      };
      attach(color,GL_RGBA8,GL_COLOR_ATTACHMENT0);
      attach(depth,GL_DEPTH_COMPONENT24,GL_DEPTH_ATTACHMENT);
      glBindRenderbuffer(GL_RENDERBUFFER,rb);
      if(glCheckFramebufferStatus(GL_FRAMEBUFFER)!=GL_FRAMEBUFFER_COMPLETE)release();
      else {w=width;h=height;LOG("Render target %dx%d display %dx%d",w,h,dw,dh);}
    }
    if(!fbo){w=dw;h=dh;}
    active=true;glBindFramebuffer(GL_DRAW_FRAMEBUFFER,fbo);
    auto sx=[&](int i){return GLint(clamp(round(double(i)*w/cw),-2147483648.,2147483647.));};
    auto sy=[&](int i){return GLint(clamp(round(double(i)*h/ch),-2147483648.,2147483647.));};
    glViewport(sx(x),sy(y),sx(vw),sy(vh));
  }
  void present(GLuint dest,int width,int height){
    if(!active||!fbo)return;
    GLint r=0,d=0;glGetIntegerv(GL_READ_FRAMEBUFFER_BINDING,&r);glGetIntegerv(GL_DRAW_FRAMEBUFFER_BINDING,&d);
    GLboolean clip=glIsEnabled(GL_SCISSOR_TEST);if(clip)glDisable(GL_SCISSOR_TEST);
    glBindFramebuffer(GL_READ_FRAMEBUFFER,fbo);
    glBindFramebuffer(GL_DRAW_FRAMEBUFFER,dest);
    glBlitFramebuffer(0,0,w,h,0,0,width,height,GL_COLOR_BUFFER_BIT,GL_LINEAR);
    glBindFramebuffer(GL_READ_FRAMEBUFFER,r);glBindFramebuffer(GL_DRAW_FRAMEBUFFER,d);
    if(clip)glEnable(GL_SCISSOR_TEST);
  }
};
