# Nail Studio

Upload a photo of your hand and see polish colours on your own nails.

- `apps/web`: Next.js. The studio page, and the only route the browser may call.
- `services/ai-service`: FastAPI. Finds nails and returns a mask.
- `docs`: the project plan and the decisions made so far.

## First-time setup (Windows, PowerShell)

You need Node.js 20.9 or newer (22.18 or newer to run the web tests) and Python 3.11.

### 1. AI service

```powershell
cd services\ai-service
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

The install includes PyTorch, so it is a large download.

If activation is blocked, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` first.

### 2. The nail model

1. Open https://huggingface.co/mnemic/nails_seg_yolov8/tree/main
2. Download `nails_seg_s_yolov8_v1.pt` (24 MB).
3. Put it in `services\ai-service\models\`.

`.pt` files can run code when loaded, and Hugging Face flags this one for being
in that format. Only load model files from sources you accept, and don't run
this service with administrator rights.

### 3. Web app

```powershell
cd apps\web
npm install
copy .env.example .env.local
```

## Run it

Use two terminals.

```powershell
# Terminal 1, in services\ai-service
.\.venv\Scripts\Activate.ps1
fastapi dev main.py

# Terminal 2, in apps\web
npm run dev
```

Check that http://127.0.0.1:8000/health says `"model_installed": true`, then open
http://localhost:3000. The first photo is slower because the model has to load.

## Tests

```powershell
cd services\ai-service
pytest

cd ..\..\apps\web
npm test
npm run lint
npm run build
```

## Tuning detection

Set `NAIL_MIN_CONFIDENCE` (default `0.35`) before starting the AI service. Raise
it if skin gets coloured; lower it if nails are missed.
`$env:NAIL_MIN_CONFIDENCE = "0.25"`

## Before going online

- Set the same `AI_SERVICE_TOKEN` in both services.
- Add rate limiting to `/api/segment`.
- Settle the model licence. See `docs/DECISIONS.md`.
