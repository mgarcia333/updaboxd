import http.server, os, sys
TEST = os.path.dirname(os.path.abspath(__file__))
EXT = os.path.abspath(os.path.join(TEST, "..", ".."))
SHELL = """<!doctype html><html><head><meta charset="utf-8"><title>Letterboxd • Social film discovery.</title>
<meta property="og:title" content="Letterboxd">
<style>
 body{margin:0;background:#2c3440;color:#9ab;font-family:-apple-system,Helvetica,Arial,sans-serif}
 .site-header{background:#14181c;height:72px;display:flex;align-items:center}
 .site-header .inner{width:950px;margin:0 auto;display:flex;align-items:center;justify-content:space-between}
 .logo{color:#fff;font-weight:700;font-size:20px;letter-spacing:-.02em}
 .main-nav .navitems{display:flex;gap:18px;list-style:none;margin:0;padding:0}
 .main-nav .navitems a{color:#bcd;text-transform:uppercase;font-size:12px;font-weight:700;letter-spacing:.075em;text-decoration:none}
 #content{background:#14181c;padding:30px 0 60px} .content-wrap{width:950px;margin:0 auto} footer{width:950px;margin:0 auto;padding:30px 0;color:#9ab}
 .poster-list{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0}
 .poster img{display:block;border-radius:4px}
 h1.title-1{color:#fff;font-family:Georgia,serif;font-weight:400;font-size:28px}
 h1 .context{display:block;font-size:13px;color:#9ab;font-family:-apple-system,sans-serif;text-transform:uppercase;letter-spacing:.08em}
 table#diary-table{width:100%;border-collapse:collapse}
 #diary-table td{border-bottom:1px solid #2c3440;padding:8px;color:#9ab}
 .sidebar{width:230px} .cols{display:flex;gap:40px} .progress-panel{background:#2c3440;border-radius:3px;padding:10px;font-size:12px} .avatar.person-image img{border-radius:4px;width:230px} .section-heading{font-size:12px;letter-spacing:.075em;text-transform:uppercase;border-bottom:1px solid #456;padding-bottom:5px;color:#9ab;font-weight:400}
 @media (max-width:900px){ .main-nav-journal{display:none} }
 .home-hero{height:180px;border-radius:6px;background:linear-gradient(135deg,#2c3440,#14181c);display:flex;align-items:center;justify-content:center;color:#fff;font-size:22px;font-family:Georgia,serif}
</style>

</head><body>
<header class="site-header"><div class="inner"><span class="logo">Letterboxd (maqueta)</span>
<nav class="main-nav"><ul class="navitems"><li class="navitem js-nav-account"><a href="/pablo/" class="avatar"><span class="label">pablo</span></a><ul class="subnav" style="display:none"><li><a href="/pablo/films/diary/">Diary</a></li></ul></li><li class="navitem films-page"><a href="/films/"><span class="label">Films</span></a></li><li class="navitem"><a href="/lists/"><span class="label">Lists</span></a></li><li class="navitem main-nav-people"><a href="/members/"><span class="label">Members</span></a></li><li class="navitem main-nav-journal"><a href="/journal/"><span class="label">Journal</span></a></li><li class="navitem"><span class="js-nav-search-toggle"><a href="#">Search</a></span></li></ul></nav></div></header>
<div id="content" class="site-body"><div class="content-wrap"></div></div>
<footer>About · Pro · News · Apps · Help</footer>
<script src="/stub.js"></script>
<script src="/seed.js"></script>
<script src="/page.js"></script>
<script src="/ext/src/core.js"></script><script src="/ext/src/api.js"></script><script src="/ext/src/ui.js"></script>
<script src="/ext/src/view-following.js"></script><script src="/ext/src/view-diary.js"></script>
<link rel="stylesheet" href="/ext/src/updaboxd.css">
<script>setTimeout(()=>{const s=document.createElement('script');s.src='/ext/src/content.js';document.body.appendChild(s)}, 50)</script>
</body></html>"""
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def do_GET(self):
        p = self.path.split("?")[0]
        if p.startswith("/ext/"): f = os.path.join(EXT, p[5:])
        elif p in ("/stub.js","/seed.js","/page.js"): f = os.path.join(TEST, p[1:])
        else:
            b = SHELL.encode(); self.send_response(200); self.send_header("content-type","text/html; charset=utf-8"); self.end_headers(); self.wfile.write(b); return
        if not os.path.exists(f): self.send_error(404); return
        ct = "text/css" if f.endswith(".css") else "application/javascript" if f.endswith(".js") else "image/png"
        b = open(f,"rb").read(); self.send_response(200); self.send_header("content-type",ct+"; charset=utf-8"); self.end_headers(); self.wfile.write(b)
http.server.ThreadingHTTPServer(("127.0.0.1", 8765), H).serve_forever()
