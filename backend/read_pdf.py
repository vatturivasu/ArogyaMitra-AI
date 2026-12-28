"""Run in a short-lived process without the server environment."""
import io
import sys

if sys.platform.startswith("linux"):
    import resource
    resource.setrlimit(resource.RLIMIT_AS, (320*1024**2,)*2)
    resource.setrlimit(resource.RLIMIT_CPU, (4,4))

from pypdf import PdfReader

reader = PdfReader(io.BytesIO(sys.stdin.buffer.read()))
if reader.is_encrypted or len(reader.pages)>12:
    sys.exit(1)
text = "\n\n".join(p.extract_text() or "" for p in reader.pages).strip()
if not text or len(text)>16000:
    sys.exit(1)
sys.stdout.buffer.write(text.encode("utf-8"))
