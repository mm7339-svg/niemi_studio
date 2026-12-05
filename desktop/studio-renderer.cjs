const { readFileSync } = require('node:fs');
const { join } = require('node:path');

function replaceOnce(source, anchor, replacement) {
  const offset = source.indexOf(anchor);
  if (offset < 0 || offset !== source.lastIndexOf(anchor)) throw new Error('Studio renderer anchor changed: ' + anchor);
  return source.slice(0, offset) + replacement + source.slice(offset + anchor.length);
}

function studioRenderer(directory, companion = false) {
  let html = readFileSync(join(directory, 'index.html'), 'utf8');
  if (companion) {
    const script = '<script src="./native-inserts.js"></script>';
    html = replaceOnce(html, script, '<script src="./desktop-browser-bridge.js"></script>' + script);
  }
  const source = "else if(t.nativeInstrument)source='<button";
  html = replaceOnce(html, source, "else if(t.nativeInstrument)source='<button type=\"button\" class=\"btn\" data-native-programs=\"'+safe(t.id)+'\">프리셋</button> <button");
  const nativeEditor = " const id=event.target.closest('[data-native-instrument-editor]')?.dataset.nativeInstrumentEditor;";
  html = replaceOnce(html, nativeEditor, ` const preset=event.target.closest('[data-native-programs]');
 if(preset){void openNativePrograms(preset);return}
` + nativeEditor);
  const listener = "insertSettings.addEventListener('click',async event=>{";
  html = replaceOnce(html, listener, `async function openNativePrograms(button){
 const track=tr(button.dataset.nativePrograms);
 if(!track?.nativeInstrument||button.disabled||document.getElementById('ngNativePrograms'))return;
 button.disabled=true;
 try{
  await audio(true,false);
  const connection=nativeInstrumentConnection(track);
  const result=await desktopInserts.programs(connection);
  if(tr(track.id)!==track||!button.isConnected)return;
  const dialog=document.createElement('dialog');
  dialog.id='ngNativePrograms';dialog.className='native-insert-picker';
  dialog.innerHTML='<form method="dialog"><h2>악기 프리셋</h2><label>프리셋 <select></select></label><p role="status"></p><div class="row"><button type="button" class="btn" data-apply>적용</button><button class="btn">닫기</button></div></form>';
  const select=dialog.querySelector('select'),apply=dialog.querySelector('[data-apply]'),status=dialog.querySelector('[role="status"]');
  select.replaceChildren(...result.items.map(item=>new Option(item.name,String(item.index))));
  select.value=String(result.current);
  select.disabled=apply.disabled=result.items.length===0;
  if(!result.items.length)status.textContent='호스트에 공개된 프리셋이 없습니다. 악기 설정에서 플러그인 자체 프리셋을 확인하세요.';
  apply.onclick=async()=>{
   if(select.selectedIndex<0||tr(track.id)!==track)return;
   apply.disabled=select.disabled=true;
   try{await desktopInserts.setProgram(connection,Number(select.value));queueBackup();dialog.close()}
   catch(error){status.textContent=error.message;apply.disabled=select.disabled=false}
  };
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  root.append(dialog);dialog.showModal();
 }catch(error){say('악기 프리셋 · '+error.message)}
 finally{button.disabled=false}
}
` + listener);
  const arrange = "arrangeTracks.addEventListener('dblclick',e=>{";
  html = replaceOnce(html, arrange, `arrangeScroll.addEventListener('contextmenu',event=>{
 if(event.defaultPrevented||event.pointerType==='touch'||event.target.closest('button,input,select,[data-region],[data-arr-header],[data-automation-track],#ngArrangeRuler'))return;
 if(!event.target.closest('.arrange-lane,.arrange-empty-row,.arrange-sheet')&&event.target!==arrangeScroll)return;
 showArrangementContext(event,event.target,[['트랙 추가',()=>$('ngMobileAddTrack').click()]],'트랙 메뉴');
});
` + arrange);
  const audioContext = "ac=new A({latencyHint:'interactive'});";
  html = replaceOnce(html, audioContext, "ac=new A({latencyHint:desktopInserts?.latencyHint()??'interactive'});desktopInserts?.useAudioContext(ac);");
  const padRelease = "window.addEventListener('keyup',e=>releaseKeyboardPad(e.code));";
  html = replaceOnce(html, padRelease, `${padRelease}
desktopInserts?.onInstrumentKey((track,event)=>{
 if(event.key===' '){
  if(event.down&&!openingProject&&root.isConnected&&tr(track.id)===track)void togglePlayback();
  return;
 }
 const holdKey='native-'+event.instance+'-'+event.key;
 if(!event.down){releaseKeyboardPad(holdKey);return}
 if(tr(track.id)!==track||keyboardHolds.has(holdKey))return;
 if(event.key==='1'||event.key===String.fromCharCode(96)){keyboardOctave(track,event.key==='1'?1:-1);return}
 const index=PAD_KEYS.indexOf(event.key);
 if(index<0)return;
 const hold={track,voice:null,released:false};
 keyboardHolds.set(holdKey,hold);
 void playKeyboardOffset(track,index+keyboardOctave(track)*12,hold);
});
`);
  const keyListener = "window.addEventListener('keydown',handleStudioShortcut,true);";
  html = replaceOnce(html, keyListener, `window.addEventListener('niemi:audio-options',()=>desktopInserts?.showAudioOptions(root));
` + keyListener);
  return html;
}

module.exports = { studioRenderer };
