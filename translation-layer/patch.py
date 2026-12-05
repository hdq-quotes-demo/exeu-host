import re,sys
s=open('a.js',encoding='utf8').read()
def rep(old,new,count=1):
    global s
    assert s.count(old)==count,(old[:60],s.count(old))
    s=s.replace(old,new)
# gateway
rep("[r,i]=(0,v.useState)(n===`en`?`en`:`ar`),a=r===`en`,o=e=>{i(e),localStorage.setItem(`exeu.lang`,e)}",
    "[r,i]=(0,v.useState)(window.__xl?window.__xl:n===`en`?`en`:`ar`),a=r!==`ar`,Xp=r===`ar`?`ar`:`en`,o=e=>{let x=e===`de`||e===`sv`?e:``;window.__xlSet&&window.__xlSet(x);i(e),localStorage.setItem(`exeu.lang`,e===`ar`?`ar`:`en`);(window.__xl||``)!==x&&location.reload()}")
rep("href:`/${r}/sign-in?signup=importer`","href:`/${Xp}/sign-in?signup=importer`")
rep("href:`/${r}/sign-in?signup=buyer`,icon","href:`/${Xp}/sign-in?signup=buyer`,icon")
rep("href:`/${r}/home`,icon","href:`/${Xp}/home`,icon")
rep("children:[c(`en`,`EN`),c(`ar`,`عربي`)]","children:[(0,R.jsx)(XlDrop,{cur:r,tone:`light`,onPick:o,hrefFor:()=>`#`})]")
rep("{display:`inline-flex`,gap:2,background:`#eef3fb`,border:`1.5px solid #d5e0f3`,borderRadius:22,padding:3,marginBottom:12}","{display:`inline-flex`,marginBottom:12,position:`relative`,zIndex:20}")
rep('(0,v.useState)(()=>!/^\\/(?:[a-z]{2}\\/)?(admin|supplier-dashboard','(0,v.useState)(()=>!sessionStorage.getItem(`exeu.sw`)&&!/^\\/(?:[a-z]{2}\\/)?(admin|supplier-dashboard')
# mobile menu
old="[[`ar`,`العربية`],[`en`,`English`]].map(([e,r])=>(0,R.jsx)(`a`,{href:`/${e}/${n}`,style:{flex:1,textAlign:`center`,textDecoration:`none`,padding:`12px 0`,borderRadius:14,fontWeight:800,fontSize:16,fontFamily:`inherit`,border:`2px solid `+(t===e?`#C0922B`:`#0B2F62`),background:t===e?`linear-gradient(135deg,#C0922B,#D9B35A)`:`#fff`,color:t===e?`#fff`:`#0B2F62`,boxShadow:t===e?`0 6px 14px rgba(192,146,43,.4)`:`none`},children:r},e))"
new="(0,R.jsx)(XlDrop,{cur:window.__xl||t,tone:`light`,up:true})"
rep(old,new)
# header link
i=s.index("(0,R.jsxs)(`a`,{href:b,style:{color:`#fff`,fontWeight:700")
endmark="r?`العربية`:`English`,(0,R.jsx)(`svg`,{width:`10`,height:`10`,viewBox:`0 0 24 24`,fill:`#fff`,children:(0,R.jsx)(`path`,{d:`M4 8l8 9 8-9z`})})]})"
j=s.index(endmark,i)+len(endmark)
s=s[:i]+"(0,R.jsx)(XlSw,{})"+s[j:]
# flyout footer link
i=s.index("(0,R.jsxs)(`a`,{href:location.pathname.replace(/^\\/(ar|en)/,r?`/ar`:`/en`),style:{marginInlineStart:`auto`")
endmark="r?`العربية`:`English`]})"
j=s.index(endmark,i)+len(endmark)
s=s[:i]+"(0,R.jsx)(`span`,{style:{marginInlineStart:`auto`,color:`#C0922B`,fontWeight:700},children:(0,R.jsx)(XlSw,{tone:`light`})})"+s[j:]
# component
s+=open('xlsw.js',encoding='utf8').read()
open('b.js','w',encoding='utf8').write(s)
print('ok')
