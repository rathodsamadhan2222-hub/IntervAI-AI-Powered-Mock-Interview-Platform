"""Quick CORS test — check if 401 responses include Access-Control-Allow-Origin."""
import urllib.request

req = urllib.request.Request(
    "http://localhost:8000/results/8/transcript",
    headers={
        "Origin": "http://localhost:5173",
        "Authorization": "Bearer invalid-token",
    },
)
try:
    resp = urllib.request.urlopen(req)
    print("Status:", resp.status)
    print("CORS header:", resp.getheader("access-control-allow-origin"))
except urllib.error.HTTPError as e:
    print("Status:", e.code)
    print("CORS header:", e.headers.get("access-control-allow-origin", "MISSING"))
    print("All headers:")
    for k, v in e.headers.items():
        print(f"  {k}: {v}")
