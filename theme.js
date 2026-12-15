import {t} from './i18n.js'

const key='milk-theme'
const themes={
  mint:{name:'清新薄荷',color:'#f5faf9',image:'field.svg'},
  paper:{name:'奶油手帐',color:'#fffcf6',image:'ribbon.svg'}
}

export function readTheme(){
  try{return localStorage.getItem(key)==='paper'?'paper':'mint'}
  catch{return 'mint'}
}

export let paper=false
export function applyTheme(value,persist=false){
  if(!Object.hasOwn(themes,value))return false
  paper=value==='paper'
  document.getElementById('paperStyle').media=paper?'all':'not all'
  document.querySelector('meta[name="theme-color"]').content=themes[value].color
  if(persist){
    try{localStorage.setItem(key,value)}catch{return false}
  }
  return true
}

export const themeImage=()=>themes[paper?'paper':'mint'].image
export function themeButton(){
  const name=themes[paper?'paper':'mint'].name
  return `<button type="button" class="option theme-option" data-act="theme">
    <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true">
      <path d="M12 3a9 9 0 0 0 0 18c2 0 2-1.6 1.4-3-1-2.5.9-3.4 3-3.4 6.7 0 6.5-11.6-4.4-11.6Z"/>
      <g fill="currentColor" stroke="none"><circle cx="7" cy="12" r="1.5"/><circle cx="10" cy="8" r="1.5"/><circle cx="15" cy="8.6" r="1.5"/></g>
    </svg>切换主题<span>${t(name)}</span></button>`
}

export function themeChoices(){
  return `<div class="theme-choices">${Object.entries(themes).map(([id,theme])=>
    `<button type="button" data-act="use-theme" data-value="${id}" aria-pressed="${(id==='paper')===paper}">
      <img src="${theme.image}" alt="">
      <span>${t(theme.name)}<b aria-hidden="true">✓</b></span>
    </button>`).join('')}</div><p>仅在当前浏览器生效，家人可以各自选择。</p>`
}
