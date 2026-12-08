import json, os, subprocess, sys, time, urllib.request
B="http://127.0.0.1:18790"
env=dict(os.environ, IPAM_APPDEST=os.path.abspath("app"), IPAM_DATA_DIR=os.path.abspath(".v/data"),
         IPAM_ETC_DIR=os.path.abspath(".v/etc"), IPAM_PORT="18790", IPAM_HOST="127.0.0.1")
p=subprocess.Popen([sys.executable,"app/server/server.py"],env=env,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
for _ in range(80):
    try: urllib.request.urlopen(B+"/api/ping",timeout=2); break
    except Exception: time.sleep(0.2)
print("服务已启动", B)
try:
    while True: time.sleep(1)
except KeyboardInterrupt:
    pass
finally:
    p.terminate()
