# python3 build_file.py out.html : the whole game as one file
import re,base64,sys,os
d=os.path.dirname(os.path.abspath(__file__))+'/'; h=open(d+'index.html').read(); png='data:image/png;base64,'+base64.b64encode(open(d+'foes.png','rb').read()).decode()
def f(m):
    s=open(d+m.group(1)).read()
    if m.group(1)=='foes_view.js': s=re.sub(r"['\"]foes\.png['\"]",lambda _:"'"+png+"'",s)
    assert '</script' not in s.lower(); return '<script>'+s+'\n</script>'
h=re.sub(r'<script src="([^"]+)"></script>',f,h); assert '<script src' not in h; open(sys.argv[1],'w').write(h)
