/* Appearance controls use the same stored preference on every surface. */
(() => {
  'use strict';
  const make=(tag,text,cls)=>{const e=document.createElement(tag);if(text)e.textContent=text;if(cls)e.className=cls;return e;};
  const dialog=make('dialog',null,'appearance-dialog');
  dialog.id='appearance-dialog'; dialog.setAttribute('aria-labelledby','appearance-title');
  const top=make('div',null,'appearance-head'),title=make('h2','外观设置');title.id='appearance-title';
  const close=make('button','×','appearance-close');close.type='button';close.setAttribute('aria-label','关闭外观设置');close.onclick=()=>dialog.close();
  top.className='vb-dialog-head';close.replaceChildren(VerbiomeUI.icon('close'));top.append(title,close);
  dialog.append(top);
  const status=make('p','','appearance-status');status.setAttribute('role','status');
  const groups=[];
  function group(key,label,choices) {
    const section=make('fieldset',null,'appearance-group'),legend=make('legend',label),row=make('div',null,'appearance-options');
    section.append(legend,row);dialog.append(section);
    for (const [value,name] of choices) {
      const button=make('button',name,'appearance-option');button.type='button';button.dataset[key]=value;
      if (key==='accent') { const dot=make('span',null,'accent-dot');dot.style.background={forest:'#147D70',ocean:'#286DB7',iris:'#7557B6',amber:'#91601C'}[value];dot.setAttribute('aria-hidden','true');button.prepend(dot); }
      button.onclick=async()=>{try{await VerbiomeTheme.set({[key]:value});status.textContent='已保存，所有学习界面同步生效。';}catch(e){status.textContent='保存失败：'+e.message;}};
      row.append(button);groups.push({button,key,value});
    }
  }
  group('themeMode','外观模式',[['system','跟随系统'],['light','浅色'],['dark','深色']]);
  group('accent','强调色',[['forest','Forest'],['ocean','Ocean'],['iris','Iris'],['amber','Amber']]);
  group('material','界面材质',[['glass','毛玻璃'],['solid','清晰实色']]);
  group('fontScale','内容字号',[['compact','紧凑'],['standard','标准'],['large','大字']]);
  const preview=make('div',null,'appearance-preview');preview.append(make('small','VERBIOME · 个人语言学习环境'),make('strong','让语言成为自己的能力。'),make('p','读真实内容，积累表达，在练习与复习中持续使用。'));
  dialog.append(preview,status,make('p','设置只改变 Verbiome 界面，原网页保留自己的外观。','appearance-foot'));document.body.append(dialog);
  VerbiomeTheme.subscribe(p=>groups.forEach(({button,key,value})=>button.setAttribute('aria-pressed',String(p[key]===value))));
  for(const button of document.querySelectorAll('[data-appearance]'))button.addEventListener('click',()=>{status.textContent='';VerbiomeUI.nativeDialog(dialog);});
})();
