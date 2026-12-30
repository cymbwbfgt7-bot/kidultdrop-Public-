#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""2026-12-31 베타 — /guide·/spot·/cal·/tools 정적 페이지에 서비스·개인정보·약관·문의·제휴 고지 푸터를 전수 보장."""
import glob, re, os
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
os.chdir(ROOT)
FOOT='''<footer class="kd-legal-foot" style="margin:28px 0 0;padding:16px 16px 96px;border-top:1px solid #eceef2;text-align:center;font-family:'Pretendard Variable',Pretendard,-apple-system,sans-serif;font-size:11px;font-weight:600;line-height:1.75;letter-spacing:-.01em;color:#7b8490;background:#fffdf9;">
<div><a href="/about/" style="color:#505866;text-decoration:underline;">서비스 소개</a> · <a href="/privacy/" style="color:#505866;text-decoration:underline;">개인정보처리방침</a> · <a href="/terms/" style="color:#505866;text-decoration:underline;">이용약관</a> · <a href="/about/" style="color:#505866;text-decoration:underline;">제휴·광고 고지</a></div>
<div style="margin-top:4px;">문의 <a href="mailto:kidultdrop.kr@gmail.com" style="color:#505866;text-decoration:underline;">kidultdrop.kr@gmail.com</a> · 운영 키덜트드롭</div>
<div style="margin-top:4px;font-weight:500;color:#8a929c;">링크 일부는 제휴 마케팅 링크이며, 이를 통해 구매 시 일정 수수료를 받을 수 있습니다. 가격·순위에는 영향이 없습니다.</div>
</footer>
'''
changed=0; still=[]
for pat in ['guide/*/index.html','spot/*/index.html','cal/*/index.html','tools/*/index.html']:
    for f in glob.glob(pat):
        s=open(f,encoding='utf-8').read()
        need=['href="/about/"','href="/privacy/"','href="/terms/"','kidultdrop.kr@gmail.com']
        if all(x in s for x in need) and ('제휴' in s or '광고' in s):
            continue
        if 'class="kd-legal-foot"' in s:
            # 기존 푸터가 일부만 있으면 그대로 두지 않고 보강
            s=re.sub(r'<footer class="kd-legal-foot".*?</footer>\s*','',s,flags=re.S)
        if '</body>' in s:
            s=s.replace('</body>', FOOT+'</body>',1)
        else:
            s+=FOOT
        open(f,'w',encoding='utf-8').write(s); changed+=1
# verify
for pat in ['guide/*/index.html','spot/*/index.html','cal/*/index.html','tools/*/index.html']:
    for f in glob.glob(pat):
        s=open(f,encoding='utf-8').read()
        if not (all(x in s for x in ['href="/about/"','href="/privacy/"','href="/terms/"','kidultdrop.kr@gmail.com']) and ('제휴' in s or '광고' in s)):
            still.append(f)
print('footer added/updated:',changed,'missing:',len(still))
if still: print('\n'.join(still[:20]))
