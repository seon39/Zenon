(() => {
  'use strict';
  const pages = new Set(['index.html','start.html','world.html','timeline.html','persona.html']);
  const root = new URL('./', location.href);
  const style = document.createElement('style');
  style.id = 'bgm-style';
  style.textContent = `
    #bgm-player{position:fixed;right:max(16px,calc((100vw - 768px)/2 + 16px));bottom:calc(16px + env(safe-area-inset-bottom,0px));z-index:9999;display:flex;align-items:center;gap:8px;padding:9px 13px;background:#191b1d;border:1px solid #566c60;border-radius:30px;box-shadow:0 3px 16px #0005;color:#b9cdbf;font:600 12px Pretendard,sans-serif}
    #bgm-player button{border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;padding:7px 4px;white-space:nowrap}
    #bgm-player button:focus-visible{outline:2px solid #b9cdbf;outline-offset:2px}
    #bgm-player [aria-pressed=true]{color:#effff3}
    body{padding-bottom:65px}
  `;
  document.head.append(style);
  const player = document.createElement('div');
  player.id = 'bgm-player';
  player.innerHTML = `<audio id="guide-bgm" loop preload="none"></audio><button type="button" id="bgm-toggle" aria-pressed="false">♫ BGM OFF</button><button type="button" id="bgm-loop" aria-pressed="true" title="반복 재생">↻ 반복 ON</button>`;
  document.body.append(player);
  const audio = player.querySelector('audio');
  audio.src = new URL('music/bgm.mp3', root).href;
  audio.volume = .3;
  const toggle = player.querySelector('#bgm-toggle');
  const repeat = player.querySelector('#bgm-loop');
  function sync(){
    toggle.textContent = audio.paused ? '♫ BGM OFF' : 'Ⅱ BGM ON';
    toggle.setAttribute('aria-pressed', String(!audio.paused));
  }
  audio.addEventListener('play',sync);
  audio.addEventListener('pause',sync);
  audio.addEventListener('ended',sync);
  toggle.addEventListener('click',async()=>{
    if(!audio.paused){audio.pause();return;}
    try{await audio.play();}catch(e){alert('음악을 재생할 수 없습니다. music/bgm.mp3 파일과 경로를 확인해 주세요.');}
    sync();
  });
  repeat.addEventListener('click',()=>{
    audio.loop = !audio.loop;
    repeat.textContent = audio.loop ? '↻ 반복 ON' : '↻ 반복 OFF';
    repeat.setAttribute('aria-pressed',String(audio.loop));
  });

  // 메뉴 전환 시 문서 전체를 다시 로드하지 않고 본문과 페이지 스타일만 교체.
  let serial = 0;
  function isGuide(url){
    return url.origin===root.origin && url.pathname.startsWith(root.pathname) &&
      pages.has(url.pathname.slice(root.pathname.length) || 'index.html');
  }
  async function navigate(url,push){
    const token = ++serial;
    try{
      const response = await fetch(url.href,{credentials:'same-origin'});
      if(!response.ok) throw Error('HTTP '+response.status);
      const next = new DOMParser().parseFromString(await response.text(),'text/html');
      if(!next.querySelector('.guide-nav')) throw Error('Missing guide menu');
      if(token!==serial)return;
      // 페이지 자체의 CSS를 반영하되 BGM CSS와 오디오 요소는 보존.
      document.head.querySelectorAll('style:not(#bgm-style),link[rel="stylesheet"]').forEach(el=>el.remove());
      next.head.querySelectorAll('style,link[rel="stylesheet"]').forEach(el=>{
        const copy = document.importNode(el,true);
        if(copy.tagName==='LINK')copy.href=new URL(el.getAttribute('href'),url).href;
        document.head.insertBefore(copy,style);
      });
      document.documentElement.className=next.documentElement.className;
      document.body.className=next.body.className;
      for(const node of [...document.body.childNodes])if(node!==player)node.remove();
      for(const node of [...next.body.childNodes]){
        if(node.nodeType===1 && (node.matches('script,#bgm-player')))continue;
        document.body.insertBefore(document.importNode(node,true),player);
      }
      document.title=next.title;
      if(push)history.pushState(null,'',url.href);
      if(url.hash){
        const target=document.getElementById(decodeURIComponent(url.hash.slice(1)));
        if(target)target.scrollIntoView();else window.scrollTo(0,0);
      }else window.scrollTo(0,0);
    }catch(e){
      if(token===serial){
        console.error(e);
        alert('페이지를 불러오지 못했습니다. 파일 이름과 GitHub Pages 주소를 확인해 주세요.');
      }
    }
  }
  document.addEventListener('click',e=>{
    const a=e.target.closest('a');
    if(!a||!a.closest('.guide-nav,.site-brand')||e.defaultPrevented||e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||a.download||(a.target&&a.target!=='_self'))return;
    const url=new URL(a.href,location.href);
    if(!isGuide(url))return;
    e.preventDefault();
    if(url.href!==location.href)navigate(url,true);
  });
  window.addEventListener('popstate',()=>{if(isGuide(new URL(location.href)))navigate(new URL(location.href),false);});
})();