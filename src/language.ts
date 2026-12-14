import {currentLanguage,googlePageURL,languages,localizeDOM,setLanguage,t,withLanguage} from './i18n';

export function updateLanguageControls(){
 const language=currentLanguage();document.documentElement.lang=language;
 localizeDOM();
 const select=document.querySelector<HTMLSelectElement>('#language')!;select.value=language;
 document.querySelector('#language-current')!.textContent=languages[language];
 document.querySelector('#language-toggle')!.setAttribute('aria-label',`${t('Language')}: ${languages[language]}`);
 const name=document.querySelector<HTMLElement>('#brand-local-name')!;name.hidden=language==='en';name.textContent=language==='en'?'':t('Design for art');name.lang=language;
 document.querySelector<HTMLAnchorElement>('#google-page-link')!.href=googlePageURL();
}
export function mountLanguageControls(changed:()=>void){
 const menu=document.querySelector<HTMLDetailsElement>('#language-menu')!;
 document.querySelector<HTMLSelectElement>('#language')!.onchange=event=>{
  setLanguage((event.target as HTMLSelectElement).value);
  history.replaceState(history.state,'',withLanguage(location.href));
  menu.open=false;updateLanguageControls();changed();
  document.querySelector<HTMLElement>('#language-toggle')!.focus({preventScroll:true});
 };
 menu.addEventListener('toggle',()=>{if(menu.open)document.querySelector<HTMLAnchorElement>('#google-page-link')!.href=googlePageURL();});
 menu.addEventListener('keydown',event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();menu.open=false;document.querySelector<HTMLElement>('#language-toggle')!.focus();}});
 document.addEventListener('pointerdown',event=>{if(!menu.contains(event.target as Node))menu.open=false;});
 updateLanguageControls();
}
