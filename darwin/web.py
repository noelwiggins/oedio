"""/darwin — the Darwin site, reached through the secret book on the Oedio shelf."""
from __future__ import annotations

import hashlib
import hmac
import json
import os
import random
import subprocess
import sys
import threading
import time
from datetime import datetime, timezone, timedelta

import numpy as np
import sqlalchemy as sa
from flask import current_app, Blueprint, Response, abort, jsonify, make_response, redirect, render_template, request

from . import bench, core, costs, life, memory, openlab, schedule, snapshot, store, suite, world_live

S = store
bp = Blueprint("darwin", __name__, url_prefix="/darwin")
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_worker = None
_worker_lock = threading.Lock()
_rate = {}


# ── identity ─────────────────────────────────────────────────────────────
def _owner_key():
    return os.environ.get("DARWIN_OWNER_KEY", "")


def _owner_token():
    k = _owner_key()
    return hmac.new(k.encode(), b"darwin-owner-v1", hashlib.sha256).hexdigest() if k else None


def is_owner() -> bool:
    t = _owner_token()
    return bool(t) and hmac.compare_digest(request.cookies.get("darwin_owner", ""), t)


def requester_id() -> str:
    ip = (request.headers.get("X-Forwarded-For", "") or request.remote_addr or "").split(",")[0].strip()
    salt = os.environ.get("DARWIN_SALT", "") or _owner_key() or "darwin"
    return hashlib.sha256((salt + "|" + ip).encode()).hexdigest()[:16]


def _limit(key: str, n: int, per_s: int) -> bool:
    """Small in-process rate limiter for cheap endpoints. True = allowed."""
    now = time.time()
    q = [t for t in _rate.get(key, []) if now - t < per_s]
    if len(q) >= n:
        _rate[key] = q
        return False
    q.append(now)
    _rate[key] = q
    return True


def start_background():
    """Called from the gunicorn post_worker_init hook, and lazily on the first request."""
    world_live.ensure_background()
    try:
        ensure_pool()
    except Exception as e:
        print(f"[darwin] pool start failed: {e!r}")


@bp.before_app_request
def _bg():
    if request.path.startswith("/darwin"):
        world_live.ensure_background()


SYSTEM_SOURCES = ("practice", "benchmark", "dev", "final")


_ASSET_V = {}


def asset(path):
    """A static file's URL with a version taken from its contents: the files are cached for a year, so a fixed ?v= that
    a browser once saw for an older file would serve that old file forever (it did, for riley.js and reich.js)."""
    import hashlib, os
    full = os.path.join(current_app.static_folder, path)
    try:
        mt = os.path.getmtime(full)
    except OSError:
        return "/static/" + path
    hit = _ASSET_V.get(full)
    if not hit or hit[0] != mt:
        with open(full, "rb") as f:
            hit = (mt, hashlib.md5(f.read()).hexdigest()[:10])
        _ASSET_V[full] = hit
    return "/static/%s?h=%s" % (path, hit[1])


@bp.context_processor
def _ctx():
    return {"is_owner": is_owner(), "fmt_exp": S.fmt_exp, "year": datetime.now().year, "asset": asset}


@bp.after_request
def _headers(resp):
    resp.headers["X-Robots-Tag"] = "noindex, nofollow"
    if request.path.startswith("/darwin/api/"):
        resp.headers["Cache-Control"] = "no-store"
    return resp


# ── worker management ────────────────────────────────────────────────────
_workers = {}


def ensure_worker():
    """Start the Life Lab and Web Lab workers if they have queued work and none is running."""
    _ensure_group("life")
    _ensure_group("weblab")
    ensure_pool()
    ensure_algo()
    ensure_genesis()


_pool_proc = {"p": None}
_algo_proc = {"p": None}
_genesis_proc = {"p": None}


def ensure_genesis():
    """The Algogenesis concept worlds run together in one process (darwin.algogenesis.genesis_cloud)."""
    if os.environ.get("GENESIS", "on") == "off":
        return
    with _worker_lock:
        p = _genesis_proc["p"]
        if p is not None and p.poll() is None:
            return
        _genesis_proc["p"] = subprocess.Popen([sys.executable, "-m", "darwin.algogenesis.genesis_cloud", "run"], cwd=ROOT,
                                              start_new_session=True)


def ensure_algo():
    """Algogenesis runs in its own process too (darwin.algogenesis.cloud); its advisory lock prevents duplicates."""
    if os.environ.get("ALGO", "on") == "off":
        return
    with _worker_lock:
        p = _algo_proc["p"]
        if p is not None and p.poll() is None:
            return
        _algo_proc["p"] = subprocess.Popen([sys.executable, "-m", "darwin.algogenesis.cloud", "run"], cwd=ROOT,
                                           start_new_session=True)


def ensure_pool():
    """The tidal pool runs in its own process; the advisory lock inside it prevents duplicates."""
    if os.environ.get("DARWIN_POOL", "on") == "off":
        return
    with _worker_lock:
        p = _pool_proc["p"]
        if p is not None and p.poll() is None:
            return
        _pool_proc["p"] = subprocess.Popen([sys.executable, "-m", "darwin.pool", "run"], cwd=ROOT, start_new_session=True)


def _ensure_group(group):
    from .runner import WEBLAB_KINDS, reap_stale
    with _worker_lock:
        w = _workers.get(group)
        if w is not None and w.poll() is None:
            return
        _workers[group] = None
        kind_ok = S.experiments.c.kind.in_(WEBLAB_KINDS) if group == "weblab" else S.experiments.c.kind.notin_(WEBLAB_KINDS)
        with S.engine().connect() as c:
            queued = c.execute(sa.select(sa.func.count()).select_from(S.experiments).where(
                (S.experiments.c.status == "queued") & kind_ok)).scalar()
            running = c.execute(sa.select(S.experiments.c.heartbeat).where(
                (S.experiments.c.status == "running") & kind_ok)).scalars().all()
        fresh = False
        for hb in running:
            try:
                fresh = fresh or (datetime.now(timezone.utc) - datetime.fromisoformat(hb)).total_seconds() < 120
            except Exception:
                pass
        if queued and not fresh:
            _workers[group] = subprocess.Popen(
                [sys.executable, "-m", "darwin.runner", "work" if group == "life" else "work-weblab"], cwd=ROOT,
                start_new_session=True)
        elif running and not fresh:
            reap_stale(120, group=group)


# ── pages ────────────────────────────────────────────────────────────────
def _recent_experiments(limit=12):
    with S.engine().connect() as c:
        rows = c.execute(sa.select(S.experiments).order_by(S.experiments.c.id.desc()).limit(limit)).mappings().all()
    out = []
    for r in rows:
        d = dict(r)
        d["label"] = S.fmt_exp(d["id"])
        d["progress"] = S.loads(d["progress"], {}) or {}
        d["cost"] = S.loads(d["cost"], {}) or {}
        d["summary"] = S.loads(d["summary"], {}) or {}
        out.append(d)
    return out


@bp.route("/")
def home():
    ensure_worker()
    return render_template("darwin/world.html", labs=openlab.LABS, experiments=_recent_experiments(6),
                           claims=S.all_claims()[:6], portal=request.args.get("via") == "portal")


@bp.route("/lab/life")
def lab_life():
    preset = {}
    worlds = [{"version": sp.version, "description": sp.description, "default": sp.version == life.DEFAULT_WORLD}
              for sp in life.SPECS.values()]
    if request.args.get("preset"):
        try:
            preset = json.loads(request.args["preset"])
        except Exception:
            preset = {}
    return render_template("darwin/lab_life.html", genes=life.GENES, objectives=life.OBJECTIVES, worlds=worlds,
                           disturbances=core.DISTURBANCES, defaults=core.Config().to_dict(), preset=preset,
                           presets=costs.BUDGET_PRESETS, public=costs.PUBLIC_LIMITS, ownerlim=costs.OWNER_LIMITS,
                           rate=costs.COMPUTE_RATES)


@bp.route("/experiment/<int:exp_id>")
def experiment_page(exp_id):
    ensure_worker()
    with S.engine().connect() as c:
        row = c.execute(sa.select(S.experiments).where(S.experiments.c.id == exp_id)).mappings().first()
    if not row:
        abort(404)
    if row["kind"] == "benchmark":
        from flask import redirect
        return redirect(f"/darwin/intelligence?run={exp_id}")
    return render_template("darwin/experiment.html", exp_id=exp_id, label=S.fmt_exp(exp_id),
                           genes=life.GENES, operators=core.OPERATORS, not_applicable=core.NOT_APPLICABLE)


@bp.route("/ledger")
def ledger_page():
    return render_template("darwin/ledger.html")


@bp.route("/history")
def history_page():
    snap = snapshot.build()
    return render_template("darwin/history.html", snap=snap, experiments=_recent_experiments(200),
                           claims=S.all_claims())


@bp.route("/snapshots")
def snapshots_page():
    with S.engine().connect() as c:
        rows = c.execute(sa.select(S.snapshots.c.id, S.snapshots.c.created_at).order_by(
            S.snapshots.c.id.desc()).limit(50)).all()
    return render_template("darwin/snapshots.html", snaps=[{"id": i, "label": S.fmt_snap(i), "created_at": t}
                                                           for i, t in rows])


@bp.route("/system")
def system_page():
    return render_template("darwin/system.html", caps=snapshot.CAPABILITIES, spec=life.WORLD_SPEC,
                           operators=core.OPERATORS, not_applicable=core.NOT_APPLICABLE,
                           disturbances=core.DISTURBANCES, public=costs.PUBLIC_LIMITS, rates=costs.COMPUTE_RATES,
                           llm_prices=costs.LLM_PRICES, llm_note=costs.LLM_PRICES_NOTE)


# ── Soundstroll feedback (soundstroll.com forwards listeners' notes here; the owner reads them) ──
SS_KINDS = {"feature": "Feature idea", "artist": "Artist request", "quality": "Sound quality", "other": "Something else"}


@bp.route("/api/soundstroll/feedback", methods=["POST"])
def ss_feedback_in():
    d = request.get_json(silent=True) or {}
    if d.get("website"):                                   # the form's hidden field: only robots fill it in
        return jsonify(ok=True)
    kind, msg = str(d.get("kind", "")), str(d.get("message", "")).strip()
    if kind not in SS_KINDS or not (2 <= len(msg) <= 4000):
        return jsonify(ok=False, error="Choose a kind and write a note (up to 4,000 characters)."), 400
    client = str(d.get("client", ""))[:64] or requester_id()
    if not _limit("ssfb:" + client, 8, 3600) or not _limit("ssfb:all", 300, 3600):
        return jsonify(ok=False, error="Too many notes from here in the last hour. Try again later."), 429
    rating = d.get("rating")
    try:
        rating = int(rating) if rating not in (None, "") else None
        rating = rating if rating and 1 <= rating <= 5 else None
    except (TypeError, ValueError):
        rating = None
    fid = store.add_feedback(dict(kind=kind, message=msg, artist=(str(d.get("artist") or "").strip()[:160] or None), rating=rating,
                                  email=(str(d.get("email") or "").strip()[:200] or None), page=str(d.get("page") or "")[:300],
                                  device=str(d.get("device") or "")[:300], client=client))
    return jsonify(ok=True, id=fid)


@bp.route("/soundstroll/feedback", methods=["GET", "POST"])
def ss_feedback_list():
    if not is_owner():
        return redirect("/darwin/owner")
    if request.method == "POST":
        store.set_feedback_status(int(request.form.get("id", 0)), request.form.get("status", "new")[:20])
        return redirect(request.full_path.rstrip("?"))
    kind = request.args.get("kind") or None
    rows = store.list_feedback(kind if kind in SS_KINDS else None)
    if request.args.get("format") == "csv":
        import csv, io
        out = io.StringIO(); w = csv.writer(out)
        cols = ["id", "created", "kind", "artist", "rating", "message", "email", "page", "device", "status"]
        w.writerow(cols); [w.writerow([r.get(c) for c in cols]) for r in rows]
        return Response(out.getvalue(), mimetype="text/csv", headers={"Content-Disposition": "attachment; filename=soundstroll-feedback.csv"})
    counts = {k: sum(1 for r in store.list_feedback(k, 100000)) for k in SS_KINDS}
    return render_template("darwin/ss_feedback.html", rows=rows, kinds=SS_KINDS, kind=kind, counts=counts)


# ── owner ────────────────────────────────────────────────────────────────
@bp.route("/owner", methods=["GET", "POST"])
def owner():
    msg = None
    if request.method == "POST":
        if not _limit("login:" + requester_id(), 5, 600):
            msg = "Too many attempts. Try again in a few minutes."
        elif _owner_key() and hmac.compare_digest(request.form.get("key", ""), _owner_key()):
            resp = make_response(render_template("darwin/owner.html", ok=True, msg="Owner mode on."))
            resp.set_cookie("darwin_owner", _owner_token(), max_age=60 * 60 * 24 * 30, httponly=True,
                            secure=request.is_secure or request.headers.get("X-Forwarded-Proto") == "https",
                            samesite="Lax", path="/darwin")
            S.append("owner.login", {"requester": requester_id()})
            return resp
        else:
            msg = "That passphrase is not right." if _owner_key() else "No owner passphrase is configured."
    if request.args.get("logout"):
        resp = make_response(render_template("darwin/owner.html", ok=False, msg="Owner mode off."))
        resp.delete_cookie("darwin_owner", path="/darwin")
        return resp
    return render_template("darwin/owner.html", ok=is_owner(), msg=msg)


# ── the tidal pool (life-3.0) ───────────────────────────────────────────
@bp.route("/barricelli")
def barricelli_page():
    return render_template("darwin/barricelli.html")


@bp.route("/pool")
def pool_page():
    ensure_pool()
    from . import pool
    return render_template("darwin/pool.html", milestones=[{"key": k, "title": t} for k, t, _ in pool.Pool.MILESTONES],
                           years_per_gen=pool.YEARS_PER_GEN, cell_names=pool.CELL_NAMES, version=pool.VERSION)


@bp.route("/api/pool")
def api_pool():
    from . import pool
    try:
        ensure_pool()
    except Exception:
        pass
    d = pool.read_live()
    if d is None:
        return jsonify({"standby": True, "note": "the pool is starting for the first time"})
    try:
        age = (datetime.now(timezone.utc) - datetime.fromisoformat(d["written_at"])).total_seconds()
    except Exception:
        age = 0
    d["stale"] = age > 20
    d["age_s"] = round(age, 1)
    return jsonify(d)


@bp.route("/api/pool/history")
def api_pool_history():
    from . import pool
    return jsonify(pool.history(limit=min(int(request.args.get("limit", 600)), 2000)))


@bp.route("/api/pool/archive")
def api_pool_archive():
    """The archived life-1.0 world (era 4 and earlier): its final record from the Ledger."""
    with S.engine().connect() as c:
        row = c.execute(sa.select(S.events.c.ts, S.events.c.payload).where(S.events.c.type == "world.archived")
                        .order_by(S.events.c.id.desc()).limit(1)).first()
    return jsonify({"archived": bool(row), "ts": row[0] if row else None, "record": S.loads(row[1], {}) if row else None})


# ── Algogenesis: an evolving world for a display panel ────────────────────
ALGO_PANEL = os.path.join(ROOT, "static", "darwin", "algo", "panel.html")


@bp.route("/algoglass")
def algo_music():
    """AlgoGlass: a generative music and image engine after Philip Glass's structural ideas (all in the browser)."""
    return render_template("darwin/algo.html")


PROC_PAGES = {
    "algoriley": dict(
        title="AlgoRiley", recorder=dict(modes=[("dub", "Tape delay"), ("slowed", "Slowed tape"), ("double", "Whisper double"), ("plain", "Plain")], grit="dry|tape|loop"), script="riley", eyebrow="AlgoRiley · music by process, after Terry Riley",
        lede="Everyone repeats short patterns over a steady pulse, and each player moves on when they like. Also here: a sax playing into tape loops, and a specially tuned piano. The methods are Riley's; the notes are new.",
        canvas="The pattern book with each player standing over the pattern they are playing; the tape loops; the retuned strings",
        about="Choose the instruments. A player changes instrument when they reach their next pattern.",
        credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); Versilian Studios VCSL and VSCO 2 CE "
                "(marimba, vibraphone, glockenspiel, Renaissance and pipe organs, saxello, tenor saxophone, clarinet, flute; CC0); "
                "University of Iowa Musical Instrument Samples (violin, cello)."),
    "algoreich": dict(
        title="AlgoReich", recorder=dict(modes=[("plain", "Plain"), ("double", "Whisper double"), ("chorus", "Chorus double"), ("radio", "Tape speech")], grit="clean|tape|worn"), script="reich", eyebrow="AlgoReich · music as a gradual process, after Steve Reich",
        lede="Two players repeat one pattern, and one slowly pulls ahead until they meet again. Also here: clapping, patterns built a beat at a time, and slow pulsing chords. The methods are Reich's; the notes are new.",
        canvas="The process drawn as it runs: rings turning out of phase, the clapping grid, the pattern building, the chord cycle breathing",
        about="Choose the instruments, and each piece picks its players from them.",
        credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); Versilian Studios VCSL and VSCO 2 CE "
                "(marimba, vibraphone, glockenspiel, claps, clarinet, flute, organ; CC0); University of Iowa Musical "
                "Instrument Samples (violin, cello)."),
    "algokraft": dict(
        title="AlgoKraft", recorder=dict(modes=[("radio", "Radio"), ("chorus", "Chorus double"), ("double", "Whisper double"), ("plain", "Plain")], grit="clean|wired|machine"), script="kraft", studio=True, eyebrow="AlgoKraft · man, machine and music, after Kraftwerk",
        lede="Three kinds of Kraftwerk track: a long drive, a train journey and a slow neon glow. Synth bass, a plain machine beat and simple, catchy tunes. The style is theirs; the notes are new.",
        canvas="The track drawn as it plays: the motorway at dusk with passing cars, the train's lit windows and its stations, a ring of neon tubes",
        about="Every sound is a recording: real synthesizers and drum machines, plus cars, horns, whistles, flute, bells and piano. If you switch an instrument off, another takes its part.",
        credits="Recordings: Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack: Moog Sub 37, Korg Monologue, Arturia MicroBrute, Make Noise 0-Coast; free for any use); Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain); Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); harmonium recorded by Donya Quick at Yale, cut key by key by cabled_mess (Freesound, CC0); Moog Minitaur and Korg Mono-Poly basses recorded by Modular Samples (Freesound, CC0); Unitra B-11 transistor organ (Karoryfer Samples, Caveman Cosmonaut, CC0); Roland TR-808 recorded from the machine (Michael Fischer, 1994, freeware); cars, a car horn, a train horn and a steam whistle from radio aporee ::: maps (public domain); "
                "VSCO 2 CE flute and Versilian Studios glockenspiel and vibraphone (CC0); Salamander Grand Piano "
                "(Alexander Holm, CC BY 3.0). Kraftwerk's records "
                "are not sampled or quoted."),
}


PROC_PAGES["algomiles"] = dict(
    title="AlgoMiles", recorder=dict(modes=[("plain", "Plain"), ("chorus", "Chorus double"), ("dub", "Echo"), ("radio", "Radio")], grit="close|room|smoke"), script="miles", pre=["jazz"], lab="jazz", eyebrow="AlgoMiles · classic and electric, after Miles Davis",
    lede="Choose the classic bands of the late 1950s or the electric bands of 1969 to 1975. The first are cool and spacious, with walking bass and a muted trumpet. The second ride one groove, with echo and wah on the horn.",
    canvas="The lead sheet with the bar being played and the notes of each instrument; for the electric bands, notes thrown out around the pedal",
    about="If you switch an instrument off, another player takes its solo. The trumpet can be open or muted.",
    credits="Recordings: VSCO 2 CE trumpet (open, Harmon and straight mutes; CC0); Versilian Studios VCSL tenor saxophone, saxello and hand percussion (CC0); University of Iowa Musical Instrument Samples (soprano saxophone, bass clarinet); Salamander Grand Piano (Alexander Holm, CC BY 3.0); jRhodes3d electric piano (Jeff Learman, samples CC BY); Karoryfer Black And Green Guitars and Meatbass double bass (CC0); FreePats Finger Bass YR (CC0); Virtuosity Drums (CC0); VSCO 2 CE flute (CC0).")
PROC_PAGES["algocoltrane"] = dict(
    title="AlgoColtrane", recorder=dict(modes=[("plain", "Plain"), ("chorus", "Chorus double"), ("double", "Whisper double"), ("radio", "Radio")], grit="close|room|fire"), script="coltrane", pre=["jazz"], lab="jazz", eyebrow="AlgoColtrane · from changes or the songbook, after John Coltrane",
    lede="Pick a set of chords, or type your own, and the band plays a new tune and solos over it. Then choose the era: fast early jazz, the classic quartet, or the free music of his last years.",
    canvas="The lead sheet as played, the current bar lit, substituted chords in green, and every instrument's notes",
    about="Type your own chords in the Chart box and press Play this chart. You can add a bass clarinet, flute or trumpet as a second horn.",
    credits="Recordings: VSCO 2 CE trumpet (open, Harmon and straight mutes; CC0); Versilian Studios VCSL tenor saxophone, saxello and hand percussion (CC0); University of Iowa Musical Instrument Samples (soprano saxophone, bass clarinet); Salamander Grand Piano (Alexander Holm, CC BY 3.0); jRhodes3d electric piano (Jeff Learman, samples CC BY); Karoryfer Black And Green Guitars and Meatbass double bass (CC0); FreePats Finger Bass YR (CC0); Virtuosity Drums (CC0); VSCO 2 CE flute (CC0).")


PROC_PAGES["algoeno"] = dict(
    title="AlgoEno", recorder=dict(modes=[("dub", "Long echo"), ("slowed", "Slowed tape"), ("chorus", "Chorus double"), ("plain", "Plain")], grit="still|drift|haze"), script="eno", eyebrow="AlgoEno · music that makes itself, after Brian Eno",
    lede="Pick an album and hear music made the way that album was. Often that means loops of different lengths drifting in and out of step, so it never repeats. The methods are Eno's; the notes are new.",
    canvas="Soft fields of colour, one for each note, fading as it fades; loop systems drawn as rings with their playheads",
    about="Every sound is a recording: piano, electric piano, bells, guitar, violin, cello, synthesizers and harmonium, plus wind, rain, crickets and thunder from national parks.",
    credits="Recordings: Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack: Moog Sub 37, Korg Monologue, Arturia MicroBrute, Make Noise 0-Coast; free for any use); Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain); Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); harmonium recorded by Donya Quick at Yale, cut key by key by cabled_mess (Freesound, CC0); Moog Minitaur and Korg Mono-Poly basses recorded by Modular Samples (Freesound, CC0); Unitra B-11 transistor organ (Karoryfer Samples, Caveman Cosmonaut, CC0); Roland TR-808 recorded from the machine (Michael Fischer, 1994, freeware); National Park Service field recordings (public domain); Salamander Grand Piano (Alexander Holm, CC BY 3.0); jRhodes3d electric piano (Jeff Learman, CC BY); "
            "Versilian Studios vibraphone, marimba, glockenspiel (CC0); Karoryfer Black And "
            "Green Guitars (CC0); University of Iowa violin and cello; VSCO 2 CE tam-tam (CC0). Eno's records are not sampled or quoted.")


PROC_PAGES["algohead"] = dict(
    title="AlgoHead", recorder=dict(modes=[("chorus", "Chorus double"), ("double", "Whisper double"), ("radio", "AM radio"), ("plain", "Plain")], grit="clean|warm|wild"), script="dead", pre=["jazz"], labs=["jazz", "dead"], eyebrow="AlgoHead · songs, jams and segues, after the Grateful Dead",
    lede="Country and folk-rock songs open into long jams, and each one runs into the next. Two drummers play together, and some stretches have no beat at all. Every song is new and its title is made up.",
    canvas="An oil-and-water light show, one pool of colour for each instrument swelling with what it plays; the set list with its segues",
    about="Every sound is a recording, with a drum kit on each side and a real Hammond organ. Choose 1968–70 to swap the piano for the organ.",
    credits="Recordings: Karoryfer Black And Green Guitars (CC0); FreePats Finger Bass YR (CC0); Salamander Grand Piano (Alexander "
            "Holm, CC BY 3.0); Virtuosity Drums (CC0); Versilian Studios VCSL hand percussion (CC0); "
            "VSCO 2 CE timpani and tam-tam (CC0); Hammond B3 notes by hammondman (Freesound, CC0); Unitra B-11 transistor organ (Karoryfer Samples, CC0). The Grateful Dead's records are not sampled or quoted.")


PROC_PAGES["mixstroll"] = dict(
    title="MixStroll", script="mix", pre=["jazz", "miles", "coltrane", "dead", "kraft", "reich", "riley", "eno", "waits", "horse", "fela", "kingsunny", "beefheart", "velvet", "classic", "vivaldi", "bach", "mozart", "beethoven", "chopin", "debussy", "satie", "bartok", "stravinsky", "part", "rock", "mingus", "penderecki", "neilyoung", "can", "television", "talkingheads", "rem", "smiths", "radiohead", "pixies", "autechre", "aphex", "world", "raga", "kirtan", "avant", "early", "jazz2", "groove", "beats", "globe"], labs=["mix"], mix=True,
    recorder=dict(modes=[("plain", "Plain"), ("gravel", "Gravel"), ("bullet", "Bullet mic"), ("shellac", "78 rpm"), ("radio", "AM radio"), ("fuzz", "Fuzz mic"), ("double", "Whisper double"), ("slowed", "Slowed tape"), ("chorus", "Chorus double"), ("dub", "Dub echo")], grit="light|heavy|wrecked"),
    eyebrow="MixStroll · every algo engine in one performance",
    lede="Play up to four artists at once, locked to one beat. Choose who plays drums, bass, harmony and lead, and which one sets the chords. Save a mix as a scene, then fade from one scene to another.",
    canvas="Each layer's own picture, side by side, with the harmony they share",
    about="The instruments shown are the ones in your mix. A saved session plays back exactly the same.",
    credits="The recordings of every algo tab (see each tab for its credits). No recordings of the musicians are sampled or quoted.")


PROC_PAGES["algowaits"] = dict(
    title="AlgoWaits", script="waits", pre=["jazz"],
    recorder=dict(modes=[("gravel", "Gravel"), ("bullet", "Bullet mic"), ("shellac", "78 rpm"), ("plain", "Plain")], grit="a rasp|gravel|a cement mixer"), labs=["jazz", "waits"],
    eyebrow="AlgoWaits · Tom Waits's songs, early and late",
    lede="Two periods. Early: late-night piano ballads and slow blues with a smoky sax. Late: junkyard percussion, crooked waltzes and a ragged street band. Every song is new and its title is made up.",
    canvas="Early, a wet street under a streetlight with the title in neon; late, a junkyard under a bare bulb, each object shaking when struck",
    about="Every sound is a recording: pianos, bass, horns, strings, organ, marimba, guitar, drums and a junkyard of struck metal and wood. Horns and strings carry the tune. The voice recorder can make your own voice gravelly or old.",
    credits="Recordings: VSCO 2 CE tenor trombone, tuba, trumpet and upright piano (Versilian Studios, CC0); VCSL brake drums, anvil, "
            "cowbells, ratchet, slapstick, woodblock, cymbals, tambourine, bass drum, rope snare, tenor sax and percussion (CC0); "
            "Salamander Grand Piano (Alexander Holm, CC BY 3.0); Karoryfer Meatbass and guitars (CC0); Virtuosity Drums (CC0); "
            "University of Iowa bass clarinet; VSCO 2 strings (CC0). Tom Waits's records are "
            "not sampled or quoted.")


PROC_PAGES["algohorse"] = dict(
    title="AlgoHorse", script="horse", pre=["jazz"], labs=["jazz", "horse"],
    recorder=dict(modes=[("radio", "AM radio"), ("fuzz", "Fuzz mic"), ("double", "Whisper double"), ("slowed", "Slowed tape"), ("plain", "Plain")], grit="a hush|worn|blown out"),
    eyebrow="AlgoHorse · toy lullabies, fuzz and tape, after Sparklehorse",
    lede="Whispered lullabies on toy piano and pump organ sit next to short bursts of fuzz guitar. The Tape control adds the wobble and hiss of a worn cassette. Every song is new and its title is made up.",
    canvas="A four-track cassette deck in a dark room: the reels turn and wobble with the tape, four meters show the four tracks, fireflies drift when the toys play",
    about="Every sound is a recording: toy piano, bells, shakers, a toy train whistle, pump organ, piano, guitars, bass, drums and strings. Record your own voice and send it through a radio, a fuzz mic or slowed tape.",
    credits="Recordings: toy piano by Kurt James Werner (CCRMA, Stanford; CC BY 3.0); VCSL strumstick, bowed psaltery, small "
            "shaker, wind chimes and toy train whistle (Versilian Studios, CC0); Versilian Studios glockenspiel (CC0); VSCO 2 "
            "CE upright piano (CC0); Salamander Grand Piano (Alexander Holm, CC BY 3.0); VCSL Renaissance organ (CC0); "
            "Karoryfer Black And Green Guitars (CC0); FreePats Finger Bass YR (CC0); Virtuosity Drums (CC0); University of Iowa "
            "violin and cello. Sparklehorse's records are not sampled or quoted.")


PROC_PAGES["algofela"] = dict(
    title="AlgoFela", script="fela", pre=["jazz"], labs=["jazz", "fela"],
    recorder=dict(modes=[("chorus", "Chorus double"), ("radio", "AM radio"), ("double", "Whisper double"), ("plain", "Plain")], grit="light|full|crowded"),
    eyebrow="AlgoFela · Afrobeat, after Fela Anikulapo Kuti",
    lede="The groove builds one player at a time: drums, bass, guitars, shekere, congas. Each part repeats its own short pattern and they lock together. Then the horns come in, and the solos run long.",
    canvas="A club stage at night: each section of the band stands under its own light, brighter as it plays; a woven band of pattern across the top",
    about="Every sound is a recording: drums, bass, two guitars, hand percussion, electric piano, trumpet, sax, trombone and bass clarinet. The horns take the singing parts, or you can record your own.",
    credits="Recordings: VSCO 2 CE trumpet and trombone (CC0); University of Iowa tenor sax and bass clarinet; jRhodes3d "
            "electric piano (CC0); Karoryfer Black And Green Guitars (CC0); FreePats bass (CC0); Virtuosity Drums (CC0); "
            "VCSL congas, bongos, agogo bells, claves, cabasa and cowbells (Versilian Studios, CC0). Fela Kuti's records "
            "are not sampled or quoted.")

PROC_PAGES["algokingsunny"] = dict(
    title="AlgoKingSunny", script="kingsunny", pre=["jazz"], labs=["jazz", "kingsunny"],
    recorder=dict(modes=[("dub", "Dub echo"), ("chorus", "Chorus double"), ("radio", "AM radio"), ("plain", "Plain")], grit="light|deep|endless"),
    eyebrow="AlgoKingSunny · jùjú, after King Sunny Adé",
    lede="Several electric guitars each play a small part, and together they weave one pattern. A talking drum calls to the band and answers it. Songs run together without a break, joined by drum bridges and echo.",
    canvas="An indigo cloth of resist-dyed circles: each guitar part is a ring that pulses as it plays, and the talking drum's pitch is drawn along the bottom, gliding as it speaks",
    about="Every sound is a recording: guitars, pedal steel, talking drum, bass, drums, hand percussion and vibraphone. The lead guitar takes the singing parts, or you can record your own.",
    credits="Recordings: Karoryfer Black And Green Guitars (CC0); VCSL frame drums, bongos, congas, agogo bells, cabasa "
            "and cowbells (Versilian Studios, CC0); FreePats bass (CC0); Virtuosity Drums (CC0); Versilian Studios "
            "vibraphone (CC0). King Sunny Adé's records are not sampled or quoted.")


PROC_PAGES["algobeefheart"] = dict(
    title="AlgoBeefheart", script="beefheart", pre=["jazz"], labs=["jazz", "beefheart"],
    recorder=dict(modes=[("gravel", "Gravel"), ("bullet", "Bullet mic"), ("shellac", "78 rpm"), ("slowed", "Slowed tape"), ("plain", "Plain")], grit="growl|howl|roar"),
    eyebrow="AlgoBeefheart · knots, cut-ups and the bent blues, after Captain Beefheart",
    lede="Every instrument repeats its own phrase, and the phrases are different lengths, so the parts keep slipping against each other. Blocks of music start and stop without warning. Underneath it all is Delta blues.",
    canvas="A painter's canvas: every note lays down a gestural stroke in its instrument's colour that slowly sinks into the ground; on the right, each part's cycle turns as a ring of its own length, and the cut-up plan runs along the bottom",
    about="Every sound is a recording: two guitars, bass, drums, marimba, harmonica, saxes and bass clarinet, plus trumpet and trombone on Clear Spot. His voice is left out. Record yours and add a growl.",
    credits="Recordings: Versilian Studios VCSL Hohner Special 20 harmonica and marimba (CC0); Karoryfer Black And Green "
            "Guitars (CC0); FreePats bass (CC0); Virtuosity Drums (CC0); University of Iowa Musical Instrument Samples "
            "(soprano and tenor saxophone, bass clarinet); VSCO 2 CE trumpet and trombone (CC0). Captain Beefheart's "
            "records are not sampled or quoted.")


PROC_PAGES["algovelvet"] = dict(
    title="AlgoVelvet", script="velvet", pre=["jazz"], labs=["jazz", "velvet"],
    recorder=dict(modes=[("plain", "Plain"), ("double", "Whisper double"), ("fuzz", "Fuzz mic"), ("slowed", "Slowed tape"), ("chorus", "Chorus double")], grit="light|loud|white heat"),
    eyebrow="AlgoVelvet · drones, pounders, noise and quiet, after the Velvet Underground",
    lede="A viola holds one long, rough note while piano, guitar and bass hammer two or three chords. Songs speed up as they go. Choose by album, from the noisy early records to the quiet third and the rock and roll of Loaded.",
    canvas="A wall of crinkled silver foil with a light show thrown on it: each part a pool of coloured light that swells as it plays, the drone a band of light that never goes out, a white strobe on the drums when the noise is up",
    about="Every sound is a recording: viola, two guitars, bass, drums, tambourine, piano, organ and bells. The tune is played on guitar, viola or bells, or you can record your own voice.",
    credits="Recordings: VSCO 2 CE viola section and tambourine (Sam Gossner, Versilian Studios, CC0); Karoryfer Black And "
            "Green Guitars (CC0); FreePats bass (CC0); Virtuosity Drums (CC0); Salamander Grand Piano (Alexander Holm, CC BY "
            "3.0); Versilian Studios VCSL chamber organ and glockenspiel (CC0). The Velvet Underground's records are not "
            "sampled or quoted.")


PROC_PAGES["algobach"] = dict(
    title="AlgoBach", script="bach", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Church echo'], ['double', 'Whisper double']], grit="clean|room|nave"),
    eyebrow="AlgoBach · counterpoint, after Johann Sebastian Bach",
    lede="Several melodies at once. In a fugue, voices enter one by one with the same tune, then weave around each other. Choose a fugue, a two-part invention, a hymn setting or a prelude.",
    canvas="A score being written on parchment: one staff per voice, notes appearing as they sound and drifting left, bar lines and the sections along the bottom",
    about="Every sound is a recording: a Flemish harpsichord, a pipe organ, or a small baroque band of violin, flute, oboe, viola, bassoon and cello.",
    credits="Recordings: Versilian Studios VCSL Flemish harpsichord (CC0); VSCO 2 CE oboe and bassoon (Sam Gossner, CC0); pipe organ, violin, flute and cello as on the other algo tabs. Bach's music is not quoted.",
)

PROC_PAGES["algobartok"] = dict(
    title="AlgoBartók", script="bartok", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['radio', 'Field recording'], ['double', 'Whisper double'], ['dub', 'Night echo']], grit="clean|field|night"),
    eyebrow="AlgoBartók · folk music and night sounds, after Béla Bartók",
    lede="Three pieces: quiet night music full of small chirps and bells, a folk dance with an uneven, limping beat, and a tune played against its own mirror image.",
    canvas="A score on stone-grey paper: the tune, its mirror, the night sounds and the drone",
    about="Every sound is a recording: solo violin, violin and cello sections, violas, double bass, pizzicato, piano, glockenspiel, flute, clarinet and timpani.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, pizzicato; Salamander Grand Piano (CC BY 3.0); violin, viola, glockenspiel, flute, clarinet and timpani as on the other algo tabs. Bartók's music is not quoted.",
)

PROC_PAGES["algobeethoven"] = dict(
    title="AlgoBeethoven", script="beethoven", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['shellac', '78 rpm']], grit="clean|hall|storm"),
    eyebrow="AlgoBeethoven · music from a motif, after Ludwig van Beethoven",
    lede="A whole movement grows from three to five notes. The orchestra shouts them, whispers them, breaks them apart and builds them up again. Choose a symphony, a stormy piano sonata or a slow hymn for strings.",
    canvas="A score being written on grey paper: the motif and themes, the winds and chords, the inner strings and the bass with timpani",
    about="Every sound is a recording: violin and cello sections, violas, double basses, oboe, clarinet, French horn, trumpet, timpani and piano.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, oboe, French horn, pizzicato; Salamander Grand Piano (CC BY 3.0); clarinet, trumpet, timpani and viola as on the other algo tabs. Beethoven's music is not quoted.",
)

PROC_PAGES["algochopin"] = dict(
    title="AlgoChopin", script="chopin", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Salon echo'], ['shellac', '78 rpm']], grit="clean|salon|night"),
    eyebrow="AlgoChopin · the piano, after Frédéric Chopin",
    lede="The left hand rolls through wide chords while the right hand sings. The tune gets more decorated each time it returns, and the tempo bends like breathing. Choose a nocturne, waltz, mazurka or prelude.",
    canvas="A score written in gold and pale blue on a night-blue page: the right hand, the tolling note and the left hand",
    about="Every sound is a recording: a concert grand piano (or an upright, if you prefer).",
    credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0). Chopin's music is not quoted.",
)

PROC_PAGES["algodebussy"] = dict(
    title="AlgoDebussy", script="debussy", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['dub', 'Long echo'], ['chorus', 'Chorus double'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="clear|mist|haze"),
    eyebrow="AlgoDebussy · harmony as colour, after Claude Debussy",
    lede="Chords used for their colour, sliding up and down together over a held bass note. Choose a dreamy piano prelude, harp and flute, or an orchestral piece that opens with a flute alone.",
    canvas="A score drifting over pale water: melody, colour and pedal staves, soft bands of colour moving behind them",
    about="Every sound is a recording: piano, concert harp, flute, oboe, French horn, violin and cello sections and violas.",
    credits="Recordings: Salamander Grand Piano (CC BY 3.0); Versilian Studios VCSL (CC0) concert harp; VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, oboe, French horn; flute and viola as on the other algo tabs. Debussy's music is not quoted.",
)

PROC_PAGES["algomozart"] = dict(
    title="AlgoMozart", script="mozart", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['double', 'Whisper double'], ['dub', 'Hall echo']], grit="clean|room|hall"),
    eyebrow="AlgoMozart · the classical style, after Wolfgang Amadeus Mozart",
    lede="Balanced tunes: a short musical question, then its answer. Choose a piano sonata, a serenade for strings or a courtly minuet.",
    canvas="A score being written on cream paper: melody, winds, inner parts and bass, the sonata's sections along the bottom",
    about="Every sound is a recording: piano; violin and cello sections, violas and double bass; flute, oboe, bassoon and French horn.",
    credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, oboe, bassoon, French horn; viola and flute as on the other algo tabs. Mozart's music is not quoted.",
)

PROC_PAGES["algopart"] = dict(
    title="AlgoPärt", script="part", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['dub', 'Long echo'], ['slowed', 'Slowed tape'], ['chorus', 'Chorus double'], ['plain', 'Plain']], grit="still|stone|bell"),
    eyebrow="AlgoPärt · tintinnabuli, after Arvo Pärt",
    lede="Two voices move together. One steps along the scale while the other plays only the three notes of one chord, like small bells. Phrases grow a note at a time out of silence.",
    canvas="A dark page with white ink: the melodic voice, the triad voice, the slower layers, the bell",
    about="Every sound is a recording: piano, solo violin, violin and cello sections, violas, double bass and hand chimes.",
    credits="Recordings: Salamander Grand Piano (CC BY 3.0); VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass; Versilian Studios VCSL (CC0) hand chimes; violin and viola as on the other algo tabs. Pärt's music is not quoted.",
)

PROC_PAGES["algosatie"] = dict(
    title="AlgoSatie", script="satie", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['slowed', 'Slowed tape'], ['radio', 'Radio'], ['double', 'Whisper double']], grit="clean|room|café"),
    eyebrow="AlgoSatie · plain, still music, after Erik Satie",
    lede="Slow, plain and still. Two soft chords rock back and forth under a long, gentle tune. Choose a gymnopédie, a gnossienne, or 'furniture music', a short loop meant to be half heard.",
    canvas="A plain score in black ink on white: tune, chords and bass, and nothing else",
    about="Every sound is a recording: piano; or concert harp, flute, oboe, clarinet, violins and pizzicato.",
    credits="Recordings: Salamander Grand Piano (CC BY 3.0); Versilian Studios VCSL (CC0) concert harp; VSCO 2 CE (Sam Gossner, CC0) oboe, violin section and pizzicato; flute and clarinet as on the other algo tabs. Satie's music is not quoted (the section markings are in his manner).",
)

PROC_PAGES["algostravinsky"] = dict(
    title="AlgoStravinsky", script="stravinsky", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['radio', 'Radio'], ['fuzz', 'Fuzz mic'], ['dub', 'Hall echo']], grit="clean|hall|ritual"),
    eyebrow="AlgoStravinsky · rhythm and colour, after Igor Stravinsky",
    lede="A lone bassoon, then stamping chords with accents where you don't expect them, then a wild dance that keeps changing its count. Or choose shimmering fairy-tale music, or a dry, witty suite.",
    canvas="A score in red and black: tunes, accents and colour, strings, and the bass with drums",
    about="Every sound is a recording: bassoon, clarinet, oboe, flute, French horn, trumpet, trombone, strings, harp, timpani and orchestral bass drum.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) bassoon, oboe, French horn, violin and cello sections, contrabass, pizzicato; Versilian Studios VCSL (CC0) concert harp; clarinet, flute, trumpet, trombone, timpani and percussion as on the other algo tabs. Stravinsky's music is not quoted.",
)

PROC_PAGES["algovivaldi"] = dict(
    title="AlgoVivaldi", script="vivaldi", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Church echo'], ['double', 'Whisper double']], grit="clean|room|nave"),
    eyebrow="AlgoVivaldi · the concerto, after Antonio Vivaldi",
    lede="The full band and a soloist take turns. The band keeps bringing back its opening tune while the soloist shows off in between. Pick the solo instrument: violin, flute, oboe, bassoon or cello.",
    canvas="A score being written on old paper: the soloist, two violin parts, violas and the bass with continuo on their own staves",
    about="Every sound is a recording: a solo violin, flute, oboe, bassoon or cello; violin and cello sections, violas, double bass, pizzicato violins and a Flemish harpsichord continuo.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, pizzicato, oboe, bassoon; Versilian Studios VCSL (CC0) Flemish harpsichord; violin, viola, flute and cello as on the other algo tabs. Vivaldi's music is not quoted.",
)

PROC_PAGES["algomingus"] = dict(
    title="AlgoMingus", script="mingus", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['bullet', 'Bullet mic'], ['shellac', '78 rpm'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a holler|a shout|a sermon"),
    eyebrow="AlgoMingus · the Jazz Workshop, after Charles Mingus",
    lede="Trumpet, sax and trombone play loose lines that overlap, then everyone improvises at once. The bass leads, and the tempo speeds up and drops back. Choose a gospel shout, a slow blues or a fight song.",
    canvas="Warm brown paper and brass inks: trumpet, tenor, trombone, piano, bass and drums",
    about="Every sound is a recording: double bass, piano, tenor saxophone, trombone, trumpet, drums and hand claps.",
    credits="Instruments as on the other algo tabs (Salamander Grand Piano, CC BY 3.0; the jazz and street-band horns, upright bass and drums). Mingus's compositions are not quoted.",
)

PROC_PAGES["algopenderecki"] = dict(
    title="AlgoPenderecki", script="penderecki", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="breath|a cry|a siren"),
    eyebrow="AlgoPenderecki · sound masses, after Krzysztof Penderecki",
    lede="A string orchestra used as pure sound. Dozens of neighbouring notes sound together, then widen, slide and stop dead. One control sets how thick the block of sound is.",
    canvas="A dark page with pale ink: violins, cellos, basses, pizzicato, voices and percussion",
    about="Every sound is a recording: violin, cello and double-bass sections, pizzicato, choir, tam-tam and orchestral percussion.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, pizzicato; choir and percussion as on the other algo tabs. Penderecki's scores are not quoted.",
)

PROC_PAGES["algoneilyoung"] = dict(
    title="AlgoNeilYoung", script="neilyoung", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'AM radio'], ['fuzz', 'Fuzz mic']], grit="high and lonesome|ragged|feedback"),
    eyebrow="AlgoNeilYoung · harvest and horse, after Neil Young",
    lede="Two moods. One is acoustic guitar, harmonica and a high, plaintive tune. The other is a slow, heavy stomp with a guitar solo of a few bent notes that ends in feedback. A violin stands in for the voice.",
    canvas="Prairie paper and rust ink: voice and solo, harmonica and steel, guitars and piano, bass, drums",
    about="Every sound is a recording: steel-string acoustic and distorted electric guitars, electric guitars, harmonica, pedal steel, piano, bass, drums, violin.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception) and distorted electric guitar (CC0); harmonica (Hohner Special 20) as on AlgoBeefheart; guitars, bass, drums, electric piano and organ as on the other algo tabs. Neil Young's songs are not quoted.",
)

PROC_PAGES["algocan"] = dict(
    title="AlgoCan", script="can", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Tape echo'], ['slowed', 'Slowed tape'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a chant|a murmur|Damo"),
    eyebrow="AlgoCan · krautrock, after Can",
    lede="One groove, played for a long time. The drums loop tightly, the bass stays on a note or two, and guitar and organ drift in and out. Now and then the tape cuts straight to another section.",
    canvas="Brown and amber, like a 1971 sleeve: guitar, keys, bass and drums",
    about="Every sound is a recording: drums, electric bass, electric guitars, organ and electric piano.",
    credits="Guitars, bass, drums, electric piano and organ as on the other algo tabs. Can's recordings are not quoted.",
)

PROC_PAGES["algotelevision"] = dict(
    title="AlgoTelevision", script="television", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['radio', 'Radio'], ['double', 'Whisper double'], ['bullet', 'Bullet mic']], grit="nervous|strained|Verlaine"),
    eyebrow="AlgoTelevision · twin guitars, after Television",
    lede="Two clean guitars play alternate notes of one riff, so it exists only when both are playing. Then a long solo climbs to a peak. One control sets how high and hard it climbs.",
    canvas="Black and white, like the Marquee Moon photograph: Verlaine, Lloyd, bass, drums",
    about="Every sound is a recording: electric guitars, electric bass and drums.",
    credits="Guitars, bass, drums, electric piano and organ as on the other algo tabs. Television's songs are not quoted.",
)

PROC_PAGES["algotalkingheads"] = dict(
    title="AlgoTalkingHeads", script="talkingheads", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['double', 'Whisper double'], ['radio', 'Radio'], ['bullet', 'Bullet mic'], ['plain', 'Plain']], grit="jittery|preaching|a big suit"),
    eyebrow="AlgoTalkingHeads · remain in light, after Talking Heads",
    lede="One chord for the whole song, and many small parts that lock together. The song changes as parts come and go. Choose Afrobeat funk, an early nervous song or bright synth-funk.",
    canvas="Bold primary colours on white: voices, guitars and horns, congas, bass, drums",
    about="Every sound is a recording: guitars, bass, drums, congas, hand percussion, trumpets, choir and synthesizer.",
    credits="Guitars, bass, drums, electric piano and organ as on the other algo tabs; congas and hand percussion as on AlgoFela; analog synthesizers from the Infinite State sample pack (Kenneth Reitz). Talking Heads' songs are not quoted.",
)

PROC_PAGES["algorem"] = dict(
    title="AlgoREM", script="rem", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['double', 'Whisper double'], ['radio', 'College radio'], ['plain', 'Plain'], ['chorus', 'Chorus double']], grit="mumbled|plaintive|Stipe"),
    eyebrow="AlgoREM · jangle, after R.E.M.",
    lede="A ringing guitar picks through open chords while the bass plays a second tune. A violin stands in for the voice. Choose an early song, a slower one with strings or a louder anthem.",
    canvas="Kudzu green and clay red on cream: voice, harmony, guitars, strings, bass, drums",
    about="Every sound is a recording: electric guitars, steel-string acoustic, bass, drums, violin section, violin and viola.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception); VSCO 2 CE violin section; guitars, bass, drums, electric piano and organ as on the other algo tabs. R.E.M.'s songs are not quoted.",
)

PROC_PAGES["algosmiths"] = dict(
    title="AlgoSmiths", script="smiths", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['chorus', 'Chorus double'], ['plain', 'Plain'], ['radio', 'Radio'], ['double', 'Whisper double']], grit="a croon|a sigh|Morrissey"),
    eyebrow="AlgoSmiths · jangle and croon, after the Smiths",
    lede="Layers of ringing guitar make one shimmering pattern instead of a solo. A busy bass runs underneath, and a cello stands in for the voice. Choose a jangle song, a ballad or a fast shuffle.",
    canvas="Duotone teal, like a sleeve photograph: voice, guitars, acoustic and strings, bass, drums",
    about="Every sound is a recording: electric guitars, steel-string acoustic, bass, drums, violin and cello sections.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception); VSCO 2 CE violin and cello sections; guitars, bass, drums, electric piano and organ as on the other algo tabs. The Smiths' songs are not quoted.",
)

PROC_PAGES["algoradiohead"] = dict(
    title="AlgoRadiohead", script="radiohead", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Tape echo'], ['slowed', 'Slowed tape'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="falsetto|fragile|paranoid"),
    eyebrow="AlgoRadiohead · from The Bends to In Rainbows",
    lede="Guitars pick through chords that turn from bright to dark, and quiet verses burst into noise. Or choose the electronic side: a drum machine counting in five and a gliding synth. A violin stands in for the voice.",
    canvas="Midnight blue with a red-orange accent: voice, guitars, keys and strings, bass, drums",
    about="Every sound is a recording: guitars, bass, drums, violins, electric piano, a drum machine and synthesizers.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception) and distorted electric guitar (CC0); VSCO 2 CE violin section; guitars, bass, drums, electric piano and organ as on the other algo tabs. Radiohead's songs are not quoted.",
)

PROC_PAGES["algopixies"] = dict(
    title="AlgoPixies", script="pixies", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a yelp|a scream|Black Francis"),
    eyebrow="AlgoPixies · loud-quiet-loud, after the Pixies",
    lede="Quiet, loud, quiet. The verse is just bass, a clean guitar and a light beat. Then the chorus hits with everything. Choose a surf-punk song, a fast screamer or a slow one.",
    canvas="Sepia and red, like a 4AD sleeve: voice and lead, guitars, bass, drums",
    about="Every sound is a recording: distorted electric guitar, electric guitars, bass, drums, muted trumpet.",
    credits="FreePats (freepats.zenvoid.org): distorted electric guitar (CC0); guitars, bass, drums, electric piano and organ as on the other algo tabs. The Pixies' songs are not quoted.",
)

PROC_PAGES["algoautechre"] = dict(
    title="AlgoAutechre", script="autechre", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Tape echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="processed|granular|glitched"),
    eyebrow="AlgoAutechre · generative rhythm, after Autechre",
    lede="Each drum sound repeats its own pattern, and the patterns are different lengths, so the beat keeps shifting. Choose warm and early, always changing, or broken and slow.",
    canvas="Black with orange and steel inks: sequencer, pad, bass, machines",
    about="Every sound is a recording of real electronic gear: a TR-808 drum machine, a string machine and synthesizers.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack: Moog Sub 37, Korg Monologue, Arturia MicroBrute, Make Noise 0-Coast; free for any use); Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain); Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); harmonium recorded by Donya Quick at Yale, cut key by key by cabled_mess (Freesound, CC0); Moog Minitaur and Korg Mono-Poly basses recorded by Modular Samples (Freesound, CC0); Unitra B-11 transistor organ (Karoryfer Samples, Caveman Cosmonaut, CC0); Roland TR-808 recorded from the machine (Michael Fischer, 1994, freeware). Autechre's recordings are not quoted.",
)

PROC_PAGES["algoaphex"] = dict(
    title="AlgoAphex", script="aphex", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['slowed', 'Slowed tape'], ['dub', 'Tape echo'], ['radio', 'Radio'], ['plain', 'Plain']], grit="childlike|warped|a grin"),
    eyebrow="AlgoAphex · ambient and drill, after Aphex Twin",
    lede="Soft, childlike tunes over warm synths, or the same calm over a drum break cut into tiny pieces. There are quiet piano pieces too. The Chop control sets how much of the beat is cut up.",
    canvas="Black with violet and cyan: melody, pads and piano, bass, beats",
    about="Every sound is a recording: a TR-808 drum machine, synthesizers and a string machine, or a grand piano for the piano pieces.",
    credits="Salamander Grand Piano (CC BY 3.0); Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack: Moog Sub 37, Korg Monologue, Arturia MicroBrute, Make Noise 0-Coast; free for any use); Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain); Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); harmonium recorded by Donya Quick at Yale, cut key by key by cabled_mess (Freesound, CC0); Moog Minitaur and Korg Mono-Poly basses recorded by Modular Samples (Freesound, CC0); Unitra B-11 transistor organ (Karoryfer Samples, Caveman Cosmonaut, CC0); Roland TR-808 recorded from the machine (Michael Fischer, 1994, freeware). Aphex Twin's recordings are not quoted.",
)

PROC_PAGES["algotyagaraja"] = dict(
    title="AlgoTyagaraja", script="raga", only="algotyagaraja", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoTyagaraja · Carnatic kritis, after Tyagaraja",
    lede="South Indian songs (kritis) in which each line returns more decorated than before, then the lead improvises. Choose a raga. The Sangatis control sets how many variations each line gets. A violin stands in for the singer.",
    canvas="Each part drawn as it sounds, in Tyagaraja's colours",
    about="Every sound is a recording: violin, dan tranh (zither), tabla and viola.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); other instruments as on the other algo tabs. Tyagaraja's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algofolk"] = dict(
    title="AlgoFolkways", script="folk", only="algofolk", pre=["jazz", "classic", "rock", "world"], labs=["classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['dub', 'Hall echo'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a holler|a hum|a call"),
    eyebrow="Folkways · play along with a 1939 field recording",
    lede="A field recording from the Lomaxes' 1939 trip, lined up to a beat so you can play along with keys, drums and turntables. Changing the tempo won't change the pitch. If the record sounds a little sharp or flat, use Fine tune.",
    canvas="The disc's bars as they play",
    about="The recording streams from its archive. Everything else is played on Soundstroll's own instruments.",
    credits="John A. Lomax and Ruby T. Lomax, Southern States Recording Trip, 1939, American Folklife Center, Library of Congress. Tempo measured from the recording; entries marked by ear on Soundstroll's Folkways page were catalogued from what is heard on the disc.",
    family="Folkways",
)

PROC_PAGES["algodikshitar"] = dict(
    title="AlgoDikshitar", script="raga", only="algodikshitar", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoDikshitar · Slow, stately kritis with heavy gamaka that trace the whole shape of a raga, after Muthuswami Dikshitar",
    lede="Slow, weighty South Indian songs where almost every note bends or shakes. Each section ends at double speed. Choose a raga. The Gamaka control sets how much the notes bend. A sitar stands in for the veena.",
    canvas="Each part drawn as it sounds, in Muthuswami Dikshitar's colours",
    about="Every sound is a recording: dan tranh (zither), violin and tabla.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); other instruments as on the other algo tabs. Muthuswami Dikshitar's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algoshankar"] = dict(
    title="AlgoShankar", script="raga", only="algoshankar", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoShankar · Alap, jor and jhala on sitar with tabla, and East-meets-West dialogues, after Ravi Shankar",
    lede="A full raga: a slow, free opening on sitar, then a pulse, then the tabla enters and it races to the end. Or hear the sitar with flute and strings. The Laya control sets how fast it climbs.",
    canvas="Each part drawn as it sounds, in Ravi Shankar's colours",
    about="Every sound is a recording: dan tranh (zither), tabla, flute, violins, cellos and violin.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); other instruments as on the other algo tabs. Ravi Shankar's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algoallauddin"] = dict(
    title="AlgoAllauddin", script="raga", only="algoallauddin", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoAllauddin · The sarod and his Maihar band, after Allauddin Khan",
    lede="The sarod asks and the drums answer, or a whole band of Indian and Western instruments plays a raga together. One control sets how much of the piece is question and answer. A sitar stands in for the sarod.",
    canvas="Each part drawn as it sounds, in Allauddin Khan's colours",
    about="Every sound is a recording: dan tranh (zither), tabla, violins, cellos, accordion, wine glasses, flute and piano.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh and wine glasses; tabla strokes from the Sonic Pi sample set (CC0); FreePats accordion (CC0); other instruments as on the other algo tabs. Allauddin Khan's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algovilayat"] = dict(
    title="AlgoVilayat", script="raga", only="algovilayat", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoVilayat · The singing sitar, after Vilayat Khan",
    lede="A sitar that sings, with long glides across several notes and pauses like breaths. Choose a raga. The Gayaki control sets how far each glide is pulled.",
    canvas="Each part drawn as it sounds, in Vilayat Khan's colours",
    about="Every sound is a recording: dan tranh (zither), tabla and accordion.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); FreePats accordion (CC0); other instruments as on the other algo tabs. Vilayat Khan's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algotansen"] = dict(
    title="AlgoTansen", script="raga", only="algotansen", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoTansen · Dhrupad in the Mughal court, after Tansen",
    lede="Dhrupad, the grave old court song of North India. It opens slowly without a beat, then the drum joins in a cycle of twelve. One control sets how often the song doubles its speed. A cello stands in for the singer.",
    canvas="Each part drawn as it sounds, in Tansen's colours",
    about="Every sound is a recording: cello, dan tranh (zither) and darbuka, frame drum, bells.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Tansen's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algobalamurali"] = dict(
    title="AlgoBalamurali", script="raga", only="algobalamurali", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoBalamurali · New ragas with only three or four notes, and new talas, after M. Balamuralikrishna",
    lede="Songs in ragas he invented with only three or four notes, played on viola and drum. The Odd tala control sets how much of the piece counts in fives and sevens instead of eights.",
    canvas="Each part drawn as it sounds, in M. Balamuralikrishna's colours",
    about="Every sound is a recording: viola, violin, dan tranh (zither) and tabla.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); other instruments as on the other algo tabs. M. Balamuralikrishna's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algozakir"] = dict(
    title="AlgoZakir", script="raga", only="algozakir", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoZakir · Tabla solos of theka, kaida and tihai, and tabla in an ensemble, after Zakir Hussain",
    lede="A tabla solo over a short repeating tune. One rhythm is turned over and over, gets faster, then lands exactly on the first beat. Or choose a percussion group. The Laya control sets how fast it climbs.",
    canvas="Each part drawn as it sounds, in Zakir Hussain's colours",
    about="Every sound is a recording: tabla, accordion, dan tranh (zither) and found objects.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and dan tranh; tabla strokes from the Sonic Pi sample set (CC0); FreePats accordion (CC0); other instruments as on the other algo tabs. Zakir Hussain's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algoshakti"] = dict(
    title="AlgoShakti", script="raga", only="algoshakti", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoShakti · Indo-jazz fusion, after Shakti (John McLaughlin)",
    lede="Guitar and violin race through long tunes together in counts of seven, nine or eleven, over Indian drums. The Unison control sets how much they play together and how much they trade solos.",
    canvas="Each part drawn as it sounds, in Shakti (John McLaughlin)'s colours",
    about="Every sound is a recording: acoustic guitar, violin, tabla and dan tranh (zither).",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); other instruments as on the other algo tabs. Shakti (John McLaughlin)'s recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algocharanjit"] = dict(
    title="AlgoCharanjit", script="raga", only="algocharanjit", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoCharanjit · Ten Ragas to a Disco Beat, after Charanjit Singh",
    lede="Ragas on a synthesizer over a disco beat and a squelching bass, years before acid house. Choose a raga. The Acid control sets how much the bass slides.",
    canvas="Each part drawn as it sounds, in Charanjit Singh's colours",
    about="Every sound is a recording: bass synth, Roland TR-808, lead synth and pad.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Charanjit Singh's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algoilaiyaraaja"] = dict(
    title="AlgoIlaiyaraaja", script="raga", only="algoilaiyaraaja", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoIlaiyaraaja · Film songs fusing Carnatic melody, Western counterpoint and folk rhythm, after Ilaiyaraaja",
    lede="South Indian film songs that meet Bach: one raga melody, with strings weaving their own tunes around it. The Counterpoint control sets how many of those extra tunes you hear.",
    canvas="Each part drawn as it sounds, in Ilaiyaraaja's colours",
    about="Every sound is a recording: violin, violins, cellos, flute, dan tranh (zither), tabla, electric bass and acoustic guitar.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh; tabla strokes from the Sonic Pi sample set (CC0); other instruments as on the other algo tabs. Ilaiyaraaja's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algordburman"] = dict(
    title="AlgoRDBurman", script="raga", only="algordburman", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoRDBurman · Bollywood psych and cabaret, after R. D. Burman",
    lede="Hindi film songs as psychedelic pop: fuzz guitar, sitar, Latin drums, brass, and bottles and combs used as instruments. One control sets how wild it gets. A muted trumpet stands in for the voice.",
    canvas="Each part drawn as it sounds, in R. D. Burman's colours",
    about="Every sound is a recording: distorted guitar, dan tranh (zither), electric bass, drums, hand percussion, trumpet, trombone, tenor sax, found objects, organ and harmon trumpet.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and dan tranh; other instruments as on the other algo tabs. R. D. Burman's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algorahman"] = dict(
    title="AlgoRahman", script="raga", only="algorahman", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoRahman · Layered film anthems, after A. R. Rahman",
    lede="Film songs that build one layer at a time: synths, beats, strings, hand drums, choir. The Layers control sets how much is stacked up by the last chorus.",
    canvas="Each part drawn as it sounds, in A. R. Rahman's colours",
    about="Every sound is a recording: pad, Roland TR-808, violins, cellos, choir, tabla, electric bass, flute, violin and sequencer.",
    credits="Tabla strokes from the Sonic Pi sample set (CC0); analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. A. R. Rahman's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algonusrat"] = dict(
    title="AlgoNusrat", script="raga", only="algonusrat", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a sargam|a call"),
    eyebrow="AlgoNusrat · Qawwali, after Nusrat Fateh Ali Khan",
    lede="Qawwali: harmonium, tabla and handclaps under a lead singer who climbs higher and faster while the group answers. The Ecstasy control sets how far it speeds up. A violin stands in for the singer.",
    canvas="Each part drawn as it sounds, in Nusrat Fateh Ali Khan's colours",
    about="Every sound is a recording: violin, choir, accordion, tabla, claps and cello.",
    credits="Tabla strokes from the Sonic Pi sample set (CC0); FreePats accordion (CC0); other instruments as on the other algo tabs. Nusrat Fateh Ali Khan's recordings and scores are not quoted.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algosnatam"] = dict(
    title="AlgoSnatam", script="kirtan", only="algosnatam", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a chant|a call"),
    eyebrow="AlgoSnatam · Sikh kirtan: mantras in call and response, after Snatam Kaur",
    lede="Sikh mantras sung softly in call and response: a breathy voice in long, gliding notes over the tanpura and the harmonium's drones, a violin answering, the tabla arriving late and quietly. The Devotion control sets how far it builds.",
    canvas="Each part drawn as it sounds, in Snatam Kaur's colours",
    about="Every sound is a recording: a soft soprano voice, harmonium with its drone stops, choir, tanpura (a sitar's open strings), tabla, finger cymbals and violin.",
    credits="Voice and choir: singers of VocalSet (Wilkins, Seetharaman, Wahl and Pardo, Northwestern University), as prepared by the epic-choir project (CC BY 4.0). Harmonium: the Euterpea Studio harmonium, Yale University, sampled by Evan Yerburgh (CC0), with its own drone reeds; tabla strokes from the Sonic Pi sample set (CC0); finger cymbals from the Versilian Community Sample Library (CC0); other instruments as on the other algo tabs. The texts are traditional; Snatam Kaur's recordings and melodies are not quoted, and titles are prefixed \"After\" to mark new pieces in the manner of the originals.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algokrishnadas"] = dict(
    title="AlgoKrishnaDas", script="kirtan", only="algokrishnadas", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a chant|a call"),
    eyebrow="AlgoKrishnaDas · Kirtan: chants that race and fall, after Krishna Das",
    lede="Chanting the names in call and response: a deep voice and harmonium, the whole hall singing back, starting slow and quickening to a frenzy before dropping to a quiet close. The Frenzy control sets how fast it races. A cello stands in for the singer.",
    canvas="Each part drawn as it sounds, in Krishna Das's colours",
    about="Every sound is a recording: cello, harmonium with its drone stops, choir, tabla and finger cymbals.",
    credits="Harmonium: the Euterpea Studio harmonium, Yale University, sampled by Evan Yerburgh (CC0), with its own drone reeds; tabla strokes from the Sonic Pi sample set (CC0); finger cymbals from the Versilian Community Sample Library (CC0); other instruments as on the other algo tabs. The texts are traditional; Krishna Das's recordings and melodies are not quoted, and titles are prefixed \"After\" to mark new pieces in the manner of the originals.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algojaiuttal"] = dict(
    title="AlgoJaiUttal", script="kirtan", only="algojaiuttal", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a chant|a call"),
    eyebrow="AlgoJaiUttal · Kirtan in a groove: reggae, funk and six-eight, after Jai Uttal",
    lede="Devotional chants over a band: electric bass, drums, guitar and dholak in reggae, funk, six-eight and ballad feels, the harmonium holding the raga. The Groove control sets how hard the band plays. A violin stands in for the singer.",
    canvas="Each part drawn as it sounds, in Jai Uttal's colours",
    about="Every sound is a recording: violin, harmonium with its drone stops, choir, electric bass, drum kit, acoustic guitar, tabla and finger cymbals.",
    credits="Harmonium: the Euterpea Studio harmonium, Yale University, sampled by Evan Yerburgh (CC0), with its own drone reeds; tabla strokes from the Sonic Pi sample set (CC0); finger cymbals from the Versilian Community Sample Library (CC0); other instruments as on the other algo tabs. The texts are traditional; Jai Uttal's recordings and melodies are not quoted, and titles are prefixed \"After\" to mark new pieces in the manner of the originals.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algonirmalsingh"] = dict(
    title="AlgoNirmalSingh", script="kirtan", only="algonirmalsingh", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'Radio']], grit="a drone|a chant|a call"),
    eyebrow="AlgoNirmalSingh · Gurbani kirtan in the old raga style, after Bhai Nirmal Singh Khalsa",
    lede="A shabad sung by two singers at the harmonium with tabla, in the raga the Guru Granth Sahib names for it: a short alap, the refrain (rahao) returning after each verse, changes of tala (partal) and a tihai to close. The Partal control sets how often the tala changes. A viola and a cello stand in for the singers.",
    canvas="Each part drawn as it sounds, in Bhai Nirmal Singh Khalsa's colours",
    about="Every sound is a recording: viola, cello, harmonium with its drone stops and tabla.",
    credits="Harmonium: the Euterpea Studio harmonium, Yale University, sampled by Evan Yerburgh (CC0), with its own drone reeds; tabla strokes from the Sonic Pi sample set (CC0); finger cymbals from the Versilian Community Sample Library (CC0); other instruments as on the other algo tabs. The texts are traditional; Bhai Nirmal Singh Khalsa's recordings and melodies are not quoted, and titles are prefixed \"After\" to mark new pieces in the manner of the originals.",
    family="Indian classical and South Asian",
)

PROC_PAGES["algostockhausen"] = dict(
    title="AlgoStockhausen", script="avant", only="algostockhausen", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoStockhausen · Electronic music in space, piano pieces in moments, overtone singing, after Karlheinz Stockhausen",
    lede="Electronic sounds that turn into notes and rhythms and move around you. There is also a piano piece and one long, glowing chord. The Space control sets how far the sounds travel from ear to ear.",
    canvas="Each part drawn as it sounds, in Karlheinz Stockhausen's colours",
    about="Every sound is a recording: sequencer, lead synth, bass synth, piano, orchestral percussion, tam-tam, found objects, choir and pad.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Karlheinz Stockhausen's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algocage"] = dict(
    title="AlgoCage", script="avant", only="algocage", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoCage · The prepared piano, music made by chance operations, and silence, after John Cage",
    lede="A piano with bolts and rubber between its strings, notes chosen by chance, and long silences. The Silence control sets how much of the time is left empty.",
    canvas="Each part drawn as it sounds, in John Cage's colours",
    about="Every sound is a recording: piano, found objects, darbuka, frame drum, bells and harp.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. John Cage's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algovarese"] = dict(
    title="AlgoVarese", script="avant", only="algovarese", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoVarese · Organized sound, after Edgard Varèse",
    lede="Blocks of brass and percussion that collide, with sirens rising and falling through them. Choose percussion only or the full mass of sound. The Sirens control sets how often they wail.",
    canvas="Each part drawn as it sounds, in Edgard Varèse's colours",
    about="Every sound is a recording: found objects, orchestral percussion, tam-tam, darbuka, frame drum, bells, drums, trumpet, trombone, tuba, french horn, violins, cellos, double bass (bowed), piano and chimes.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Edgard Varèse's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoschaeffer"] = dict(
    title="AlgoSchaeffer", script="avant", only="algoschaeffer", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoSchaeffer · Musique concrète, after Pierre Schaeffer",
    lede="Music made from everyday recordings: trains, saucepans, a piano with the start of each note cut off. One control sets how often a sound gets stuck in a loop, like a scratched record.",
    canvas="Each part drawn as it sounds, in Pierre Schaeffer's colours",
    about="Every sound is a recording: road and rail, found objects, darbuka, frame drum, bells, piano and tam-tam.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Pierre Schaeffer's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoschoenberg"] = dict(
    title="AlgoSchoenberg", script="avant", only="algoschoenberg", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoSchoenberg · Twelve-tone rows, Pierrot-style chamber music, and a chord of colours, after Arnold Schoenberg",
    lede="Every tune and chord comes from one ordering of all twelve notes, so no note feels like home. Choose a piano suite, an eerie half-spoken song or one chord that changes colour. A viola stands in for the voice.",
    canvas="Each part drawn as it sounds, in Arnold Schoenberg's colours",
    about="Every sound is a recording: piano, flute, clarinet, violin, cello, viola, oboe, bassoon, french horn, violins and cellos.",
    credits="Other instruments as on the other algo tabs. Arnold Schoenberg's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoxenakis"] = dict(
    title="AlgoXenakis", script="avant", only="algoxenakis", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoXenakis · Stochastic music, after Iannis Xenakis",
    lede="Music worked out with mathematics: sheets of sliding strings, clouds of plucked notes, patterns of drums. The Density control sets how thick the clouds are.",
    canvas="Each part drawn as it sounds, in Iannis Xenakis's colours",
    about="Every sound is a recording: violins, cellos, double bass (bowed), violins pizzicato, cellos pizzicato, darbuka, frame drum, bells, found objects, orchestral percussion and trombone.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Iannis Xenakis's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoligeti"] = dict(
    title="AlgoLigeti", script="avant", only="algoligeti", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoLigeti · Micropolyphony clouds, a hundred metronomes, and piano etudes, after György Ligeti",
    lede="Dozens of close voices moving at slightly different speeds, until they blur into a shimmering cloud. Or a crowd of metronomes running down. The Voices control sets how many there are.",
    canvas="Each part drawn as it sounds, in György Ligeti's colours",
    about="Every sound is a recording: violins, cellos, double bass (bowed), flute, clarinet, french horn, found objects, darbuka, frame drum, bells and piano.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. György Ligeti's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algomessiaen"] = dict(
    title="AlgoMessiaen", script="avant", only="algomessiaen", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoMessiaen · Birdsong, the modes of limited transposition, and Turangalîla colour, after Olivier Messiaen",
    lede="Birdsong turned into music, over glowing chords. Choose birds, a slow organ piece or a love song. The Birds control sets how many sing at once.",
    canvas="Each part drawn as it sounds, in Olivier Messiaen's colours",
    about="Every sound is a recording: flute, clarinet, piano, glockenspiel, marimba, pipe organ, violins, cellos, lead synth, vibraphone, chimes and tam-tam.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. Olivier Messiaen's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoives"] = dict(
    title="AlgoIves", script="avant", only="algoives", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoIves · Colliding marching bands, hymns and an unanswered question, after Charles Ives",
    lede="Several pieces of music at once: two marching bands colliding, a hymn in a fog, a trumpet that keeps asking the same question. The Collision control sets how badly they clash.",
    canvas="Each part drawn as it sounds, in Charles Ives's colours",
    about="Every sound is a recording: violins, cellos, trumpet, flute, clarinet, trombone, tuba, drums, orchestral percussion, piano and pipe organ.",
    credits="Other instruments as on the other algo tabs. Charles Ives's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoeldabh"] = dict(
    title="AlgoElDabh", script="avant", only="algoeldabh", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoElDabh · Early tape music from a zaar ceremony, and electronic sound, after Halim El-Dabh",
    lede="Some of the first tape music, made in Cairo in 1944 from a recorded ceremony. The Processing control sets how far the sound is echoed, slowed and changed.",
    canvas="Each part drawn as it sounds, in Halim El-Dabh's colours",
    about="Every sound is a recording: darbuka, frame drum, bells, found objects, dan tranh (zither), accordion, sequencer, lead synth, harmonium drone and flute.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo, dan tranh and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; FreePats accordion (CC0); analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), harmonium by Donya Quick, Moog Minitaur and Korg Mono-Poly basses by Modular Samples (Freesound, CC0); other instruments as on the other algo tabs. Halim El-Dabh's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algocarlos"] = dict(
    title="AlgoCarlos", script="avant", only="algocarlos", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoCarlos · Bach switched on, after Wendy Carlos",
    lede="Bach-style music on a synthesizer, each line with its own sound. Choose a two-part piece, a fugue or a fast concerto. The Timbre control sets how bright and buzzy the sounds are.",
    canvas="Each part drawn as it sounds, in Wendy Carlos's colours",
    about="Every sound is a recording: lead synth, bass synth, sequencer, soft synth and Roland TR-808.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. Wendy Carlos's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoderbyshire"] = dict(
    title="AlgoDerbyshire", script="avant", only="algoderbyshire", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoDerbyshire · The BBC Radiophonic Workshop, after Delia Derbyshire",
    lede="Electronic music built by hand from tape: a galloping bass, swooping tunes, and one struck lampshade turned into a whole scale. The Loops control sets how many tapes run at once.",
    canvas="Each part drawn as it sounds, in Delia Derbyshire's colours",
    about="Every sound is a recording: bass synth, lead synth, sequencer, soft synth, harmonium drone, mbira, found objects and Roland TR-808.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and mbira; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), harmonium by Donya Quick, Moog Minitaur and Korg Mono-Poly basses by Modular Samples (Freesound, CC0); other instruments as on the other algo tabs. Delia Derbyshire's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algooliveros"] = dict(
    title="AlgoOliveros", script="avant", only="algooliveros", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoOliveros · Deep listening, after Pauline Oliveros",
    lede="Long, slow notes in a huge echoing space. Each player listens to what the room gives back before joining in. The Stillness control sets how long the notes and silences last.",
    canvas="Each part drawn as it sounds, in Pauline Oliveros's colours",
    about="Every sound is a recording: accordion, trombone, cello, wine glasses, found objects and darbuka, frame drum, bells.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo, darbuka, frame drum, slit drum, finger cymbals, hand bells, gong and wine glasses; FreePats accordion (CC0); other instruments as on the other algo tabs. Pauline Oliveros's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algolamonte"] = dict(
    title="AlgoLaMonte", script="avant", only="algolamonte", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoLaMonte · Just-intonation drones held for a very long time, after La Monte Young",
    lede="Pure, carefully tuned notes held for so long that you start to hear sounds inside them. Or clouds of notes on a specially tuned piano. The Sustain control sets how long each note lasts.",
    canvas="Each part drawn as it sounds, in La Monte Young's colours",
    about="Every sound is a recording: organ, cellos, double bass (bowed), accordion, piano, harmonium drone and tenor sax.",
    credits="FreePats accordion (CC0); analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), harmonium by Donya Quick, Moog Minitaur and Korg Mono-Poly basses by Modular Samples (Freesound, CC0); other instruments as on the other algo tabs. La Monte Young's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algosubotnick"] = dict(
    title="AlgoSubotnick", script="avant", only="algosubotnick", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoSubotnick · Buchla sequencer music, after Morton Subotnick",
    lede="Patterns on an early synthesizer that bounce, burst and keep rewriting themselves. Choose a dance or something dark and slow. The Sequencer control sets how often the pattern changes.",
    canvas="Each part drawn as it sounds, in Morton Subotnick's colours",
    about="Every sound is a recording: sequencer, bass synth, lead synth, soft synth, Roland TR-808 and harmonium drone.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), harmonium by Donya Quick, Moog Minitaur and Korg Mono-Poly basses by Modular Samples (Freesound, CC0); other instruments as on the other algo tabs. Morton Subotnick's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algotakemitsu"] = dict(
    title="AlgoTakemitsu", script="avant", only="algotakemitsu", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoTakemitsu · Ma, after Toru Takemitsu",
    lede="Japanese flute and lute with a soft, colourful orchestra, and silence between the sounds. The Ma control sets how long those silences last. A flute and a Vietnamese zither stand in for the Japanese instruments.",
    canvas="Each part drawn as it sounds, in Toru Takemitsu's colours",
    about="Every sound is a recording: dan tranh (zither), flute, violins, cellos, harp, glockenspiel, french horn, clarinet, tam-tam and darbuka, frame drum, bells.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Toru Takemitsu's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoisangyun"] = dict(
    title="AlgoIsangYun", script="avant", only="algoisangyun", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="a whisper|a cry|a breath"),
    eyebrow="AlgoIsangYun · Korean court music in a Western orchestra, after Isang Yun",
    lede="Each long note is treated as something alive: it is approached, swelled, bent and finished with a flourish, as in Korean court music. The Ornament control sets how much each note is decorated.",
    canvas="Each part drawn as it sounds, in Isang Yun's colours",
    about="Every sound is a recording: cello, flute, oboe, clarinet, french horn, violins, cellos, piano, darbuka, frame drum, bells and tam-tam.",
    credits="Versilian Community Sample Library (VCSL, CC0): darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Isang Yun's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="the avant-garde",
)

PROC_PAGES["algoperotin"] = dict(
    title="AlgoPerotin", script="early", only="algoperotin", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoPerotin · Notre-Dame organum, after Pérotin",
    lede="Paris, around 1200. One voice holds each note of a chant for a very long time while three others dance above it. The Hocket control sets how often they split a tune between them, one note each.",
    canvas="Each part drawn as it sounds, in Pérotin's colours",
    about="Every sound is a recording: choir, pipe organ, cellos, viola, cello and chimes.",
    credits="Other instruments as on the other algo tabs. Pérotin's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algomonteverdi"] = dict(
    title="AlgoMonteverdi", script="early", only="algomonteverdi", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoMonteverdi · Madrigals with daring dissonance, the first opera, the agitated style, after Claudio Monteverdi",
    lede="Songs for voices around 1600, where clashing notes stand for strong feelings. Also here: early opera and battle music. The Dissonance control sets how often the voices clash.",
    canvas="Each part drawn as it sounds, in Claudio Monteverdi's colours",
    about="Every sound is a recording: choir, violin, viola, cello, harpsichord, acoustic guitar, double bass (bowed), trumpet, trombone, violins, cellos and pipe organ.",
    credits="Other instruments as on the other algo tabs. Claudio Monteverdi's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algogesualdo"] = dict(
    title="AlgoGesualdo", script="early", only="algogesualdo", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoGesualdo · Madrigals of shocking chromatic chords, after Carlo Gesualdo",
    lede="Songs for voices from around 1600, with chords that slide to places you don't expect. The Chromaticism control sets how far they slide.",
    canvas="Each part drawn as it sounds, in Carlo Gesualdo's colours",
    about="Every sound is a recording: choir, violin, viola, cello, cellos and pipe organ.",
    credits="Other instruments as on the other algo tabs. Carlo Gesualdo's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algohaydn"] = dict(
    title="AlgoHaydn", script="early", only="algohaydn", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoHaydn · The string quartet and symphony, after Joseph Haydn",
    lede="Tidy, good-humoured music that grows from a small idea, with jokes: a sudden loud chord, a false ending. The Wit control sets how many surprises you get.",
    canvas="Each part drawn as it sounds, in Joseph Haydn's colours",
    about="Every sound is a recording: violin, viola, cello, violins, cellos, double bass (bowed), flute, oboe, bassoon, french horn, trumpet and timpani.",
    credits="Other instruments as on the other algo tabs. Joseph Haydn's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algoberlioz"] = dict(
    title="AlgoBerlioz", script="early", only="algoberlioz", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoBerlioz · The huge Romantic orchestra, after Hector Berlioz",
    lede="A big, colourful orchestra follows one tune through a daydream, a march to the scaffold and a witches' dance. One control sets how big the orchestra gets.",
    canvas="Each part drawn as it sounds, in Hector Berlioz's colours",
    about="Every sound is a recording: violin, violins, cellos, double bass (bowed), flute, oboe, clarinet, bassoon, french horn, trumpet, trombone, tuba, timpani, orchestral percussion, chimes, harp and violins pizzicato.",
    credits="Other instruments as on the other algo tabs. Hector Berlioz's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algowagner"] = dict(
    title="AlgoWagner", script="early", only="algowagner", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoWagner · Unresolved chromatic longing, leitmotifs and the Ring orchestra, after Richard Wagner",
    lede="Chords that keep promising to settle and never do, under one endless melody. Choose longing, the slow rise of a single chord, or a ride with blazing brass. One control sets how long it puts off settling.",
    canvas="Each part drawn as it sounds, in Richard Wagner's colours",
    about="Every sound is a recording: violins, cellos, double bass (bowed), violin, cello, oboe, clarinet, bassoon, french horn, trumpet, trombone, tuba, harp and timpani.",
    credits="Other instruments as on the other algo tabs. Richard Wagner's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algoravel"] = dict(
    title="AlgoRavel", script="early", only="algoravel", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['radio', 'Radio']], grit="a chant|a lament|an aria"),
    eyebrow="AlgoRavel · Orchestration, after Maurice Ravel",
    lede="One tune over a steady snare drum, passed from instrument to instrument as it grows louder. Or a sunrise in flutes, harps and strings. The Crescendo control sets how big it gets.",
    canvas="Each part drawn as it sounds, in Maurice Ravel's colours",
    about="Every sound is a recording: flute, clarinet, bassoon, oboe, soprano sax, tenor sax, trumpet, french horn, trombone, violins, cellos, double bass (bowed), violins pizzicato, harp, glockenspiel, orchestral percussion and tam-tam.",
    credits="Other instruments as on the other algo tabs. Maurice Ravel's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="early and Romantic",
)

PROC_PAGES["algoellington"] = dict(
    title="AlgoEllington", script="jazz2", only="algoellington", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoEllington · Jungle style, after Duke Ellington",
    lede="A big band where every player has a voice of their own: growling brass, a low clarinet, saxophones answering trumpets. The Growl control sets how rough the brass gets.",
    canvas="Each part drawn as it sounds, in Duke Ellington's colours",
    about="Every sound is a recording: harmon trumpet, trumpet, trombone, clarinet, tenor sax, soprano sax, bass clarinet, piano, double bass, drums and electric guitar.",
    credits="Other instruments as on the other algo tabs. Duke Ellington's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algoparker"] = dict(
    title="AlgoParker", script="jazz2", only="algoparker", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoParker · Bebop, after Charlie Parker",
    lede="Bebop: very fast, long lines that dance around the chords. Choose a blues, a fast standard or a ballad. The Chromatic control sets how far the solos stray from the chords.",
    canvas="Each part drawn as it sounds, in Charlie Parker's colours",
    about="Every sound is a recording: soprano sax, trumpet, piano, double bass and drums.",
    credits="Other instruments as on the other algo tabs. Charlie Parker's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algoarmstrong"] = dict(
    title="AlgoArmstrong", script="jazz2", only="algoarmstrong", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoArmstrong · The jazz soloist, after Louis Armstrong",
    lede="A trumpet that swings, with clarinet and trombone weaving around it. Choose a fast stomp, a showpiece opening with a blues, or a ballad. The Swing control sets how far the trumpet lays back behind the beat.",
    canvas="Each part drawn as it sounds, in Louis Armstrong's colours",
    about="Every sound is a recording: trumpet, clarinet, trombone, piano, acoustic guitar, tuba, drums and harmon trumpet.",
    credits="Other instruments as on the other algo tabs. Louis Armstrong's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algosunra"] = dict(
    title="AlgoSunRa", script="jazz2", only="algosunra", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoSunRa · Arkestra space music, after Sun Ra",
    lede="A big band between swing and outer space: chants, piles of percussion, organ and synthesizer. One control sets how far out it goes.",
    canvas="Each part drawn as it sounds, in Sun Ra's colours",
    about="Every sound is a recording: organ, lead synth, bass synth, piano, tenor sax, trumpet, trombone, bass clarinet, flute, hand percussion, darbuka, frame drum, bells, drums, tam-tam, choir and double bass.",
    credits="Versilian Community Sample Library (VCSL, CC0): darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. Sun Ra's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algoornette"] = dict(
    title="AlgoOrnette", script="jazz2", only="algoornette", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoOrnette · Free jazz, after Ornette Coleman",
    lede="A bluesy tune in unison, then solos that follow the tune and not a set of chords. Or two quartets at once, one in each ear. The Freedom control sets how far the solos wander.",
    canvas="Each part drawn as it sounds, in Ornette Coleman's colours",
    about="Every sound is a recording: soprano sax, trumpet, double bass, drums, bass clarinet, harmon trumpet and drums 2.",
    credits="Other instruments as on the other algo tabs. Ornette Coleman's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algomonk"] = dict(
    title="AlgoMonk", script="jazz2", only="algomonk", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoMonk · Angular riffs, crushed notes, odd silences and stride piano, after Thelonious Monk",
    lede="Crooked tunes, crunchy notes and pauses in odd places. Choose a blues, a dark ballad or solo piano. The Angularity control sets how crooked it gets.",
    canvas="Each part drawn as it sounds, in Thelonious Monk's colours",
    about="Every sound is a recording: piano, tenor sax, double bass and drums.",
    credits="Other instruments as on the other algo tabs. Thelonious Monk's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algogillespie"] = dict(
    title="AlgoGillespie", script="jazz2", only="algogillespie", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoGillespie · Afro-Cuban jazz, after Dizzy Gillespie & Chano Pozo",
    lede="A Cuban rhythm on congas under a big band, then a section that swings, and a trumpet reaching for its highest notes. The Clave control sets how tightly the drums hold the Cuban pattern.",
    canvas="Each part drawn as it sounds, in Dizzy Gillespie & Chano Pozo's colours",
    about="Every sound is a recording: trumpet, trombone, tenor sax, soprano sax, piano, double bass, hand percussion, drums and harmon trumpet.",
    credits="Other instruments as on the other algo tabs. Dizzy Gillespie & Chano Pozo's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algomulatu"] = dict(
    title="AlgoMulatu", script="jazz2", only="algomulatu", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoMulatu · Ethio-jazz, after Mulatu Astatke",
    lede="Ethiopian scales on vibraphone and horns over a heavy, rolling groove. Choose a scale. The Groove control sets how heavy it is.",
    canvas="Each part drawn as it sounds, in Mulatu Astatke's colours",
    about="Every sound is a recording: vibraphone, organ, trumpet, tenor sax, electric bass, drums, hand percussion, piano and electric guitar.",
    credits="Other instruments as on the other algo tabs. Mulatu Astatke's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algojobim"] = dict(
    title="AlgoJobim", script="jazz2", only="algojobim", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoJobim · Bossa nova, after Antônio Carlos Jobim",
    lede="Bossa nova: a soft tune over rich guitar chords and a gentle, off-beat rhythm. Choose bossa nova or a slow samba song. The Harmony control sets how rich the chords are.",
    canvas="Each part drawn as it sounds, in Antônio Carlos Jobim's colours",
    about="Every sound is a recording: acoustic guitar, flute, piano, double bass, drums, harmon trumpet and violins.",
    credits="Other instruments as on the other algo tabs. Antônio Carlos Jobim's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algopiazzolla"] = dict(
    title="AlgoPiazzolla", script="jazz2", only="algopiazzolla", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoPiazzolla · Nuevo tango, after Astor Piazzolla",
    lede="Tango with a hard, uneven beat of 3 + 3 + 2, then a slow, tender song in the middle. The Drive control sets how hard it hits. An accordion stands in for the bandoneon.",
    canvas="Each part drawn as it sounds, in Astor Piazzolla's colours",
    about="Every sound is a recording: accordion, violin, piano, acoustic guitar, double bass, cello and darbuka, frame drum, bells.",
    credits="Versilian Community Sample Library (VCSL, CC0): darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; FreePats accordion (CC0); other instruments as on the other algo tabs. Astor Piazzolla's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algolespaul"] = dict(
    title="AlgoLesPaul", script="jazz2", only="algolespaul", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['shellac', '78 rpm'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a scat|a holler|a croon"),
    eyebrow="AlgoLesPaul · Multitrack overdubs, after Les Paul",
    lede="One guitarist recorded again and again until he is a whole orchestra, with some parts sped up to an impossible pace. The Overdubs control sets how many guitars are stacked.",
    canvas="Each part drawn as it sounds, in Les Paul's colours",
    about="Every sound is a recording: electric guitar, double bass, drums, harmon trumpet and piano.",
    credits="Other instruments as on the other algo tabs. Les Paul's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="jazz and the Americas",
)

PROC_PAGES["algojamesbrown"] = dict(
    title="AlgoJamesBrown", script="groove", only="algojamesbrown", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoJamesBrown · Funk, after James Brown",
    lede="Every instrument plays a short, tight pattern that lands on the first beat of the bar. One chord can last for minutes. One control adds the soft extra taps between the beats. The voice is left out.",
    canvas="Each part drawn as it sounds, in James Brown's colours",
    about="Every sound is a recording: drums, electric bass, rhythm guitar, electric guitar, trumpet, tenor sax, trombone, organ and harmon trumpet.",
    credits="Other instruments as on the other algo tabs. James Brown's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algopfunk"] = dict(
    title="AlgoPFunk", script="groove", only="algopfunk", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoPFunk · P-Funk, after Parliament-Funkadelic",
    lede="A sliding, wobbling synth bass under a slow, heavy groove, with chants, horns and a long wah guitar solo. One control sets how loose and strange it gets.",
    canvas="Each part drawn as it sounds, in Parliament-Funkadelic's colours",
    about="Every sound is a recording: bass synth, drums, electric piano, rhythm guitar, lead guitar, choir, trumpet, tenor sax, trombone, lead synth and organ.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. Parliament-Funkadelic's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algohendrix"] = dict(
    title="AlgoHendrix", script="groove", only="algohendrix", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoHendrix · The electric guitar as sound, after Jimi Hendrix",
    lede="Wah guitar riffs, blues bends, a delicate ballad, or pure feedback. The Feedback control sets how often notes are held until they howl.",
    canvas="Each part drawn as it sounds, in Jimi Hendrix's colours",
    about="Every sound is a recording: lead guitar, distorted guitar, electric guitar, electric bass and drums.",
    credits="Other instruments as on the other algo tabs. Jimi Hendrix's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algobeatles"] = dict(
    title="AlgoBeatles", script="groove", only="algobeatles", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoBeatles · The studio as an instrument, after The Beatles",
    lede="The studio as an instrument: a pop song with strings, backwards guitar and tape loops, or an orchestra rising from its lowest note to its highest. The Studio control sets how much tape trickery you hear.",
    canvas="Each part drawn as it sounds, in The Beatles's colours",
    about="Every sound is a recording: violins, cellos, violin, cello, viola, acoustic guitar, electric guitar, electric bass, drums, piano, dan tranh (zither), flute, trumpet, found objects, french horn, harmon trumpet and organ.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and dan tranh; other instruments as on the other algo tabs. The Beatles's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algozappa"] = dict(
    title="AlgoZappa", script="groove", only="algozappa", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoZappa · Complex rock, after Frank Zappa",
    lede="Fast, tangled tunes played together by marimba, sax and guitar, cut off by a march or a burst of noise. The Complexity control sets how tangled it gets.",
    canvas="Each part drawn as it sounds, in Frank Zappa's colours",
    about="Every sound is a recording: marimba, vibraphone, tenor sax, soprano sax, trombone, trumpet, lead guitar, electric guitar, electric bass, drums, piano, found objects, harmon trumpet and organ.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo; other instruments as on the other algo tabs. Frank Zappa's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algosabbath"] = dict(
    title="AlgoSabbath", script="groove", only="algosabbath", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoSabbath · Heavy metal, after Black Sabbath",
    lede="Slow, heavy riffs on a sinister interval, with rain and a tolling bell, then a sudden fast section. The Weight control sets how slow and heavy it is.",
    canvas="Each part drawn as it sounds, in Black Sabbath's colours",
    about="Every sound is a recording: distorted guitar, lead guitar, electric bass, drums, darbuka, frame drum, bells, found objects and harmon trumpet.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Black Sabbath's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algombv"] = dict(
    title="AlgoMBV", script="groove", only="algombv", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoMBV · Shoegaze, after My Bloody Valentine",
    lede="A wall of guitars that bends in and out of tune, with a soft voice buried inside it. The Glide control sets how far it bends. A soft synth stands in for the voice.",
    canvas="Each part drawn as it sounds, in My Bloody Valentine's colours",
    about="Every sound is a recording: distorted guitar, rhythm guitar, electric guitar, electric bass, drums, soft synth, pad and cello.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. My Bloody Valentine's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algomeshuggah"] = dict(
    title="AlgoMeshuggah", script="groove", only="algomeshuggah", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['radio', 'Radio'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="a shout|a scream|a grunt"),
    eyebrow="AlgoMeshuggah · Djent, after Meshuggah",
    lede="The cymbals keep a plain count of four while the guitars and kick drum repeat a riff of an odd length. They drift apart and meet again many bars later. One control sets how long and odd the riff is.",
    canvas="Each part drawn as it sounds, in Meshuggah's colours",
    about="Every sound is a recording: distorted guitar, lead guitar, electric bass, drums and pad.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Meshuggah's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="funk, rock and metal",
)

PROC_PAGES["algotubby"] = dict(
    title="AlgoTubby", script="beats", only="algotubby", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoTubby · Dub, after King Tubby",
    lede="Dub: a reggae track remixed live. Instruments drop out and come back, and single hits fly off into echo. The Echo control sets how often that happens and how long it lasts.",
    canvas="Each part drawn as it sounds, in King Tubby's colours",
    about="Every sound is a recording: drums, electric bass, rhythm guitar, organ, accordion, trumpet, trombone, found objects and piano.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo; FreePats accordion (CC0); other instruments as on the other algo tabs. King Tubby's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algoperry"] = dict(
    title="AlgoPerry", script="beats", only="algoperry", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoPerry · Black Ark psychedelic dub, after Lee “Scratch” Perry",
    lede="Slow, hazy dub, thick with odd percussion and echo, as if heard from the next room. The Haze control sets how thick it gets.",
    canvas="Each part drawn as it sounds, in Lee “Scratch” Perry's colours",
    about="Every sound is a recording: drums, electric bass, rhythm guitar, organ, darbuka, frame drum, bells, found objects, hand percussion, piano, flute and harmon trumpet.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Lee “Scratch” Perry's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algobombsquad"] = dict(
    title="AlgoBombSquad", script="beats", only="algobombsquad", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoBombSquad · Walls of samples, after Public Enemy & the Bomb Squad",
    lede="Sirens, horn stabs, guitar squeals and a funk beat stacked on top of each other, each looping at its own length. The Density control sets how many layers you hear.",
    canvas="Each part drawn as it sounds, in Public Enemy & the Bomb Squad's colours",
    about="Every sound is a recording: drums, Roland TR-808, found objects, trumpet, trombone, tenor sax, distorted guitar, lead synth, bass synth, piano and darbuka, frame drum, bells.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. Public Enemy & the Bomb Squad's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algodilla"] = dict(
    title="AlgoDilla", script="beats", only="algodilla", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoDilla · Unquantized drunk drums and chopped records across six eras, after J Dilla",
    lede="Drums played by hand, a little early and a little late, over chopped-up soul. Choose an era, from soft electric piano loops to short, restless beats. The Drunk control sets how far the drums lean.",
    canvas="Each part drawn as it sounds, in J Dilla's colours",
    about="Every sound is a recording: Roland TR-808, drums, electric piano, bass synth, violins, piano, vibraphone and harmon trumpet.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. J Dilla's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algoautomata"] = dict(
    title="Automata", script="beats", only="algoautomata", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    eyebrow="Automata · Compositions by rule from each family of the library, and a mashup of them all",
    lede="An automaton makes a composer's choices: the key, the tune, the tempo, and which sections come in what order. It works in one style or mixes them all. Every performance is new.",
    canvas="Each part drawn as it sounds, the theme in whichever hand holds it",
    about="Every sound is a recording: piano, harmonium drone, marimba, vibraphone, harpsichord, cello, viola, sitar, tabla, electric piano, Roland TR-808, bass synth, sequencer, tenor sax, double bass, drums, electric and acoustic guitars, violins, harp, flute, muted trumpet, gamelan sarons, tam-tam, hand drums, percussion, mbira, balafon and Hammond organ.",
    credits="Sitar: Dr. Narayan Bhagawan Raikar (CC0). Tabla: Sonic Pi (CC0). Gamelan: Casa da M\u00fasica Javanese Gamelan Sample Library (Digit\u00f3pia), CC BY 3.0. Balafon: Hugo Kant (CC BY 3.0). Analog synthesizers recorded from the hardware by Modular Samples (public domain) and the Moog Minitaur by Modular Samples (CC0). Roland TR-808 (Michael Fischer, freeware). Harmonium: Donya Quick, cut by cabled_mess (Freesound, CC0). No recording or score by any artist is quoted; the techniques are borrowed, the notes are new.",
    family="automata",
)

PROC_PAGES["algoopus"] = dict(
    title="Magnum opus", script="beats", only="algoopus", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    eyebrow="Magnum opus · A long composition built on a real structure in mathematics or astronomy",
    lede="A long piece built on a real pattern: the orbits of seven distant planets, the golden ratio, or Kepler's music of the planets. Each has five acts that build to a climax. The computer wrote many versions and kept the best.",
    canvas="Each voice drawn as it sounds: the thread, the patterns, the harmony, the low voices and the rhythm",
    about="Every sound is a recording: harmonium drone, cello, cellos, French horn, harp, marimba, vibraphone, gamelan saron, glockenspiel, chimes, choir, tam-tam, drums, percussion, violins, harpsichord, piano, hand drums, flute, oboe, viola, timpani, tuba and wine glasses.",
    credits="TRAPPIST-1 orbital periods: Agol et al. 2021 (Planetary Science Journal). Kepler, Harmonices Mundi (1619), Book V. Gamelan: Casa da M\u00fasica Javanese Gamelan Sample Library (Digit\u00f3pia), CC BY 3.0. Harmonium: Donya Quick, cut by cabled_mess (Freesound, CC0). Wine glasses: spectral9 (Freesound, CC0).",
    family="automata",
)

PROC_PAGES["algolab"] = dict(
    title="Experiments", script="beats", only="algolab", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    eyebrow="Experiments · What music does to a listener, built from the research",
    lede="Four experiments in how music affects us: tension and release, a slow drift toward rest, the rhythm that most makes you want to move, and the moments that give people chills. Each step is named as it plays.",
    canvas="Each part drawn as it sounds; the section names say what each passage is testing",
    about="Every sound is a recording: cellos, violins, viola, solo violin, flute, oboe, harp, choir, timpani, tam-tam, harmonium drone, string machine pad, drums, marimba, vibraphone, mbira, piano, electric bass, electric piano and French horn. The binaural beat is made by playing the same harmonium recording slightly sharper in one ear.",
    credits="Witek, Clarke, Wallentin, Kringelbach and Vuust (2014), Syncopation, body-movement and pleasure in groove music, PLoS ONE. Sloboda (1991), Music structure and emotional response. Grewe, Nagel, Kopiez and Altenm\u00fcller (2007), Listening to music as a re-creative process. Huron (2006), Sweet Anticipation. Shepard (1964), Circularity in judgments of relative pitch. Longuet-Higgins and Lee (1984), The rhythmic interpretation of monophonic music. Harmonium: Donya Quick, cut by cabled_mess (Freesound, CC0).",
    family="automata",
)

PROC_PAGES["algoflylo"] = dict(
    title="AlgoFlyLo", script="beats", only="algoflylo", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoFlyLo · Electronic jazz, after Flying Lotus",
    lede="Jazz chords on electric piano and harp, cut up into stuttering hip-hop beats. The Glitch control sets how much the beat stutters.",
    canvas="Each part drawn as it sounds, in Flying Lotus's colours",
    about="Every sound is a recording: Roland TR-808, drums, electric piano, harp, double bass, bass synth, violins, pad and soft synth.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Flying Lotus's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algomadvillain"] = dict(
    title="AlgoMadvillain", script="beats", only="algomadvillain", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoMadvillain · Short strange loops under dusty boom-bap, no choruses, after Madvillain",
    lede="Short, dusty loops from odd places over loose drums. There is no chorus: each loop just cuts to the next. The Switches control sets how soon.",
    canvas="Each part drawn as it sounds, in Madvillain's colours",
    about="Every sound is a recording: drums, organ, vibraphone, violins, harmon trumpet, piano, double bass, flute, toy piano and found objects.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo; other instruments as on the other algo tabs. Madvillain's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algoshabazz"] = dict(
    title="AlgoShabazz", script="beats", only="algoshabazz", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoShabazz · Afrofuturist hip-hop, after Shabazz Palaces",
    lede="Sparse, off-centre drums, a thumb piano and a deep bass that comes and goes. The Space control sets how much is left out.",
    canvas="Each part drawn as it sounds, in Shabazz Palaces's colours",
    about="Every sound is a recording: Roland TR-808, darbuka, frame drum, bells, mbira, balafon, bass synth, pad, harmon trumpet and found objects.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo, balafon, darbuka, frame drum, slit drum, finger cymbals, hand bells, gong and mbira; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Shabazz Palaces's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algosophie"] = dict(
    title="AlgoSophie", script="beats", only="algosophie", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoSophie · Hyper-real synthesis, after SOPHIE",
    lede="Synthetic sounds that feel like rubber, metal and bubbles, hitting hard and bending wildly. The Hyper control sets how far they bend.",
    canvas="Each part drawn as it sounds, in SOPHIE's colours",
    about="Every sound is a recording: Roland TR-808, lead synth, bass synth, sequencer, soft synth, pad, string machine and found objects.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. SOPHIE's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algomoroder"] = dict(
    title="AlgoMoroder", script="beats", only="algomoroder", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoMoroder · Sequenced disco, after Giorgio Moroder",
    lede="A synth bass pulses without stopping over a steady dance beat, with a tune floating above. The Sequence control sets how long the bass pattern is.",
    canvas="Each part drawn as it sounds, in Giorgio Moroder's colours",
    about="Every sound is a recording: bass synth, Roland TR-808, string machine, lead synth, soft synth, pad and sequencer.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Giorgio Moroder's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algoatkins"] = dict(
    title="AlgoAtkins", script="beats", only="algoatkins", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoAtkins · Detroit electro and techno, after Juan Atkins",
    lede="Early Detroit techno: drum machines, robotic rhythms and synth chords from an imagined future. The Futurism control sets how many layers pile up.",
    canvas="Each part drawn as it sounds, in Juan Atkins's colours",
    about="Every sound is a recording: Roland TR-808, bass synth, sequencer, string machine, lead synth, soft synth and pad.",
    credits="Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware), Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain), Mecate string machine samples by Anode Labs (CC BY 4.0, trimmed and re-encoded); other instruments as on the other algo tabs. Juan Atkins's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algoantipop"] = dict(
    title="AlgoAntipop", script="beats", only="algoantipop", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Dub echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="a toast|a rhyme|a chant"),
    eyebrow="AlgoAntipop · Abstract hip-hop, after Antipop Consortium",
    lede="Hip-hop made of clicks, blips and scraps of piano, a little off the beat. The Abstraction control sets how scattered it gets.",
    canvas="Each part drawn as it sounds, in Antipop Consortium's colours",
    about="Every sound is a recording: Roland TR-808, found objects, sequencer, soft synth, bass synth, piano, darbuka, frame drum, bells and lead synth.",
    credits="Versilian Community Sample Library (VCSL, CC0): anvils, ratchets, flexatone, brake drum, siren, didgeridoo and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack), Unitra B-11 transistor organ (Karoryfer Samples, CC0), Roland TR-808 (Michael Fischer, freeware); other instruments as on the other algo tabs. Antipop Consortium's recordings and scores are not quoted; titles are prefixed \"After\" to mark them as new pieces in the manner of the originals.",
    family="dub, hip-hop and electronic",
)

PROC_PAGES["algosupanggah"] = dict(
    title="AlgoSupanggah", script="globe", only="algosupanggah", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['radio', 'Radio'], ['double', 'Whisper double']], grit="a call|a mawwal|a chant"),
    eyebrow="AlgoSupanggah · Gamelan made new, after Rahayu Supanggah",
    lede="A Javanese gamelan in its own tuning, with gongs marking the end of each cycle. Choose a traditional form, or a newer piece with sudden silences. The Irama control sets how far the cycle slows down.",
    canvas="Each part drawn as it sounds, in Rahayu Supanggah's colours",
    about="Every sound is a recording: balafon, vibraphone, glockenspiel, darbuka, frame drum, bells, tam-tam, dan tranh (zither), flute, violin, chimes and marimba.",
    credits="Versilian Community Sample Library (VCSL, CC0): balafon, dan tranh and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; other instruments as on the other algo tabs. Rahayu Supanggah's recordings and scores are not quoted.",
    family="gamelan and the Arabic orchestra",
)

PROC_PAGES["algoabdelwahab"] = dict(
    title="AlgoAbdelWahab", script="globe", only="algoabdelwahab", pre=["jazz", "classic", "rock", "world"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['plain', 'Plain'], ['radio', 'Radio'], ['double', 'Whisper double']], grit="a call|a mawwal|a chant"),
    eyebrow="AlgoAbdelWahab · The Arabic orchestra, after Mohammed Abdel Wahab",
    lede="A grand Arabic orchestra: one melody, which each player decorates in their own way. There is a solo improvisation too, and a tango. The Western control sets how much Western colour is mixed in.",
    canvas="Each part drawn as it sounds, in Mohammed Abdel Wahab's colours",
    about="Every sound is a recording: dan tranh (zither), violin, violins, cellos, double bass (bowed), flute, darbuka, frame drum, bells, accordion, hand percussion, piano and harp.",
    credits="Versilian Community Sample Library (VCSL, CC0): dan tranh and darbuka, frame drum, slit drum, finger cymbals, hand bells, gong; FreePats accordion (CC0); other instruments as on the other algo tabs. Mohammed Abdel Wahab's recordings and scores are not quoted.",
    family="gamelan and the Arabic orchestra",
)

def _credit_update(c):
    """recordings swapped in after the credits were written (Noel's three CC0/public-domain packs, December 2026)"""
    for a, b in (("Analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack: Moog Sub 37, Korg Monologue, Arturia MicroBrute, Make Noise 0-Coast; free for any use)",
                  "Analog synthesizers recorded from the hardware by Modular Samples (Korg Minilogue, Jen SX-2000, Arturia MicroBrute, Elektronika EM-25 string machine; public domain) and Kenneth Reitz (Infinite State sample pack, Moog Sub 37; free for any use)"),
                 ("analog synthesizers recorded from the hardware (Kenneth Reitz, Infinite State sample pack)",
                  "analog synthesizers recorded from the hardware (Modular Samples, public domain; Kenneth Reitz, Infinite State sample pack)"),
                 ("Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain); ", ""),
                 (", Solina String Ensemble recorded by MFbay (Wikimedia Commons, public domain)", ""),
                 ("FreePats Finger Bass YR (CC0)", "five-string electric bass \u201cdarkblack\u201d (CC0)"),
                 ("FreePats bass (CC0)", "five-string electric bass \u201cdarkblack\u201d (CC0)")):
        c = c.replace(a, b)
    if "balafon" in c and "Hugo Kant" not in c: c = c.rstrip() + " Balafon: Hugo Kant (hugokant.com/samples/balafon, CC BY 3.0), one velocity layer, trimmed and re-encoded."
    if "wine glasses" in c and "spectral9" not in c: c = c.rstrip() + " Wine glasses: spectral9 (Freesound, CC0)."
    if "OpenAIR" not in c: c = c.rstrip() + " Rooms (the Room dial): measured spaces from the OpenAIR library (public domain; the Spokane Woman\u2019s Club hall CC BY) and an EMT 140 plate impulse response by Greg Hopkins (CC BY)."
    return c


for _pg in PROC_PAGES.values():
    if _pg.get("credits"):
        if "melodica" in _pg.get("lede", "") and _pg.get("script") == "beats":
            _pg["about"] = _pg.get("about", "").replace("accordion", "melodica"); _pg["credits"] = _pg["credits"].rstrip() + " Melodica: fese (Freesound, CC BY 4.0, https://freesound.org/people/fese/sounds/23033/ and the seven notes beside it), trimmed and re-encoded."
        if "dan tranh" in _pg.get("about", "") + _pg.get("credits", "") and "guzheng" not in _pg["credits"]:
            _pg["credits"] = _pg["credits"].rstrip() + " Dan tranh low strings: a guzheng recorded by Pufermufin (Freesound, CC0)."
        if _pg.get("script") == "beats" and "balafon" not in _pg["credits"]: _pg["credits"] = _pg["credits"].rstrip() + " Balafon: Hugo Kant (hugokant.com/samples/balafon, CC BY 3.0), one velocity layer, trimmed and re-encoded."
        if _pg.get("script") == "raga":
            _pg["about"] = _pg.get("about", "").replace("dan tranh (zither)", "sitar")
            c = _pg["credits"].replace("Versilian Community Sample Library (VCSL, CC0): dan tranh and ", "Versilian Community Sample Library (VCSL, CC0): ").replace("didgeridoo and dan tranh", "and didgeridoo").replace("siren, and didgeridoo", "siren and didgeridoo")
            import re as _re
            c = _re.sub(r"Versilian Community Sample Library \(VCSL, CC0\): dan tranh[;.]\s*", "", c)
            _pg["credits"] = c.rstrip() + " Sitar: Dr. Narayan Bhagawan Raikar (CC0)."
        if _pg.get("script") == "jazz2" and "soprano sax" in _pg.get("about", ""):
            _pg["about"] = _pg["about"].replace("soprano sax", "alto sax"); _pg["credits"] = _pg["credits"].rstrip() + " Alto saxophone: Karoryfer Weresax (CC0)."
        if _pg.get("only") == "algosupanggah":
            _pg["about"] = _pg.get("about", "").replace("balafon, vibraphone, glockenspiel", "sarons (demung, barung and peking) from a Javanese gamelan")
            _pg["credits"] = _pg["credits"].replace("(VCSL, CC0): balafon, dan tranh", "(VCSL, CC0): dan tranh").rstrip() + " Gamelan: Casa da M\u00fasica Javanese Gamelan Sample Library (Digit\u00f3pia; recordings Pedro Augusto and Rui Penha), CC BY 3.0, https://freesound.org/people/Digitopia_CdM/packs/16058/; trimmed and re-encoded."
        _pg["credits"] = _credit_update(_pg["credits"])

@bp.route("/<any(algoriley, algoreich, algokraft, algomiles, algocoltrane, algoeno, algohead, algowaits, algohorse, algofela, algokingsunny, algobeefheart, algovelvet, algobach, algobartok, algobeethoven, algochopin, algodebussy, algomozart, algopart, algosatie, algostravinsky, algovivaldi, algomingus, algopenderecki, algoneilyoung, algocan, algotelevision, algotalkingheads, algorem, algosmiths, algoradiohead, algopixies, algoautechre, algoaphex, algotyagaraja, algodikshitar, algoshankar, algoallauddin, algovilayat, algotansen, algobalamurali, algozakir, algoshakti, algocharanjit, algoilaiyaraaja, algordburman, algorahman, algonusrat, algostockhausen, algocage, algovarese, algoschaeffer, algoschoenberg, algoxenakis, algoligeti, algomessiaen, algoives, algoeldabh, algocarlos, algoderbyshire, algooliveros, algolamonte, algosubotnick, algotakemitsu, algoisangyun, algoperotin, algomonteverdi, algogesualdo, algohaydn, algoberlioz, algowagner, algoravel, algoellington, algoparker, algoarmstrong, algosunra, algoornette, algomonk, algogillespie, algomulatu, algojobim, algopiazzolla, algolespaul, algojamesbrown, algopfunk, algohendrix, algobeatles, algozappa, algosabbath, algombv, algomeshuggah, algotubby, algoperry, algobombsquad, algodilla, algoautomata, algoopus, algolab, algoflylo, algomadvillain, algoshabazz, algosophie, algomoroder, algoatkins, algoantipop, algosupanggah, algoabdelwahab, mixstroll, algosnatam, algokrishnadas, algojaiuttal, algonirmalsingh):name>")
def proc_music(name):
    """AlgoRiley and AlgoReich: process music engines on recorded instruments (all in the browser)."""
    return render_template("darwin/proc.html", page=PROC_PAGES[name])


@bp.route("/algo")
def algo_music_moved():
    return redirect("/darwin/algoglass", code=301)


@bp.route("/algogenesis")
def algo_gallery():
    from .algogenesis.worlds import CONCEPTS, LIVE
    ensure_algo()
    ensure_genesis()
    return render_template("darwin/algogenesis_gallery.html", concepts=CONCEPTS, live=LIVE)


@bp.route("/algogenesis/coast")
def algo_page():
    ensure_algo()
    return render_template("darwin/algogenesis.html")


# Other art styles for the Coast: the same world at the same moment, through a skin script that redraws it.
# slug -> (title, Google font family to add, extra CSS, skin version)
COAST_SKINS = {
    "folkpop": ("Folk Pop", "family=Shrikhand&", "FOLKPOP_CSS", 1),
    "dream": ("Dream", "family=Cormorant+Garamond:ital,wght@1,300;1,400&", "DREAM_CSS", 4),
}


@bp.route("/algogenesis/<any(folkpop, dream):skin>")
def algo_page_skin(skin):
    ensure_algo()
    return render_template("darwin/algogenesis.html", style=skin, panel_src=f"/darwin/algogenesis/{skin}/panel",
                           page_title=f"Algogenesis · {COAST_SKINS[skin][0]}")


@bp.route("/algogenesis/<any(folkpop, dream):skin>/panel")
def algo_panel_skin(skin):
    """The Coast panel with a skin: the same panel file, with the skin script, its font and its CSS put in."""
    ensure_algo()
    title, font, css_name, ver = COAST_SKINS[skin]
    html = open(ALGO_PANEL, encoding="utf-8").read().replace("__ALGO_API__", "/darwin/api/algo")
    html = html.replace("<title>Algogenesis</title>", f"<title>Algogenesis · {title}</title>")
    html = html.replace("family=Righteous&", "family=Righteous&" + font)
    html = html.replace("</style>", globals()[css_name] + "\n</style>", 1)
    i = html.index('<script src="/static/darwin/algo/panel.js')
    html = html[:i] + f'<script src="/static/darwin/algo/skins/{skin}.js?v={ver}"></script>\n' + html[i:]
    r = make_response(html)
    r.headers["Content-Type"] = "text/html; charset=utf-8"
    return r


@bp.route("/algogenesis/devotional")
@bp.route("/algogenesis/devotional/panel")
def algo_devotional_moved():
    """The devotional-print version became the folk-pop version (2026-11-18): old links land on it."""
    q = request.query_string.decode()
    return redirect(request.path.replace("/devotional", "/folkpop") + ("?" + q if q else ""), code=301)


# the Dream Coast: night glass keys, lavender light, a thin italic serif
DREAM_CSS = """
  :root { --orange: #8b84c4; --rim: #2a2648; --cream: #e4dfff; --ink: #0b0a1c; --gold: #b9b2ff; }
  html, body { background: #0b0a1c; }
  .key { background: radial-gradient(circle at 35% 30%, #4a4380 0, #241f4a 45%, #120e26 100%); box-shadow: 0 0 1.2vmin rgba(150,140,255,.35); }
  #card { border-color: #8b84c4; box-shadow: 0 0 0 .2vmin #4a4380, 0 0 4vmin rgba(150,140,255,.25), 0 2vmin 5vmin rgba(0,0,0,.6); }
  #card h2 { font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 400; color: #3a3560; letter-spacing: .04em; }
  #card .x { background: #b9b2ff; }
  .veil { font-family: "Cormorant Garamond", Georgia, serif; font-style: italic; font-weight: 300; letter-spacing: .08em; text-shadow: 0 0 12px rgba(160,150,255,.8); }
"""

# the keys and cards in pop colours, lettered fat and round like the nameplate
FOLKPOP_CSS = """
  :root { --orange: #e8338b; --rim: #151215; --cream: #fffaf0; --ink: #151215; --gold: #ffd21f; }
  html, body { background: #4b2380; }
  .key { background: radial-gradient(circle at 35% 30%, #fff7b0 0, #ffd21f 35%, #f58a1f 75%, #e8322b 100%); }
  #card { border-color: #e8338b; box-shadow: 0 0 0 .35vmin #ffd21f, 0 0 0 .7vmin #18b5b0, 0 2vmin 5vmin rgba(0,0,0,.55); }
  #card h2 { font-family: "Shrikhand", "Righteous", sans-serif; color: #e8338b; letter-spacing: .02em; }
  #card .x { background: #ffd21f; }
  .veil { font-family: "Shrikhand", "Righteous", sans-serif; text-shadow: 0 3px 0 #151215; }
"""


@bp.route("/algogenesis/<slug>")
def algo_world_page(slug):
    from .algogenesis.worlds import concept, world_class
    c = concept(slug)
    if c is None:
        abort(404)
    meta = world_class(slug).meta() if c["live"] else None
    if c["live"]:
        ensure_genesis()
    return render_template("darwin/algogenesis_world.html", c=c, meta=meta)


@bp.route("/algogenesis/<slug>/panel")
def algo_world_panel(slug):
    from .algogenesis.worlds import concept
    c = concept(slug)
    if c is None or not c["live"]:
        abort(404)
    ensure_genesis()
    html = open(os.path.join(ROOT, "static", "darwin", "algo", "cabinet.html"), encoding="utf-8").read()
    html = html.replace("__ALGO_API__", f"/darwin/api/algo/w/{slug}").replace("__ALGO_WORLD__", slug)
    r = make_response(html)
    r.headers["Content-Type"] = "text/html; charset=utf-8"
    return r


@bp.route("/api/algo/w/<slug>/live")
def api_algo_world_live(slug):
    from .algogenesis import genesis_cloud as G
    from .algogenesis.worlds import LIVE
    if slug not in LIVE:
        abort(404)
    try:
        ensure_genesis()
    except Exception:
        pass
    d = G.read_live(slug)
    if d is None:
        return jsonify({"standby": True, "note": "the world is being created"})
    try:
        age = (datetime.now(timezone.utc) - datetime.fromisoformat(d["written_at"])).total_seconds()
    except Exception:
        age = 0
    d["age_s"] = round(age, 1)
    d["stale"] = age > 20
    return jsonify(d)


_dial_last = {}


def _dial_post(key, specs):
    """A visitor turns a dial. Light rate limit per address, so one hand cannot spin a world."""
    from .algogenesis import controls
    body = request.get_json(silent=True) or {}
    dial, value = body.get("key"), body.get("value")
    if dial not in {d["key"] for d in specs}:
        return jsonify({"error": "no such dial"}), 400
    try:
        value = float(value)
    except (TypeError, ValueError):
        return jsonify({"error": "bad value"}), 400
    ip = (request.headers.get("X-Forwarded-For") or request.remote_addr or "?").split(",")[0].strip()
    now = time.time()
    if now - _dial_last.get((ip, key), 0) < 1.2:
        return jsonify({"ok": False, "note": "a moment between turns"}), 429
    _dial_last[(ip, key)] = now
    controls.write(key, dial, value)
    return jsonify({"ok": True, "key": dial, "value": max(-1.0, min(1.0, value))})


@bp.route("/api/algo/dial", methods=["POST"])
def api_algo_dial():
    from .algogenesis.engine import World as CoastWorld
    return _dial_post("coast", CoastWorld.DIALS)


@bp.route("/api/algo/w/<slug>/dial", methods=["POST"])
def api_algo_world_dial(slug):
    from .algogenesis.worlds import LIVE, world_class
    if slug not in LIVE:
        abort(404)
    return _dial_post(slug, world_class(slug).DIALS)


@bp.route("/api/algo/w/<slug>/meta")
def api_algo_world_meta(slug):
    from .algogenesis.worlds import LIVE, world_class
    if slug not in LIVE:
        abort(404)
    return jsonify(world_class(slug).meta())


@bp.route("/api/algo/w/<slug>/history")
def api_algo_world_history(slug):
    from .algogenesis import genesis_cloud as G
    return jsonify(G.read_live(slug + ":history") or {"history": []})


@bp.route("/api/algo/w/<slug>/chronicle")
def api_algo_world_chronicle(slug):
    from .algogenesis import genesis_cloud as G
    return jsonify(G.recent_journal(slug, min(int(request.args.get("n", 60)), 500)))


@bp.route("/algogenesis/panel")
def algo_panel():
    """The panel itself: full screen, no chrome. The same file is served by the on-site runner."""
    ensure_algo()
    html = open(ALGO_PANEL, encoding="utf-8").read().replace("__ALGO_API__", "/darwin/api/algo")
    r = make_response(html)
    r.headers["Content-Type"] = "text/html; charset=utf-8"
    return r


@bp.route("/api/algo/live")
def api_algo_live():
    from .algogenesis import cloud
    try:
        ensure_algo()
    except Exception:
        pass
    d = cloud.read_live()
    if d is None:
        return jsonify({"standby": True, "note": "the world is being created"})
    try:
        age = (datetime.now(timezone.utc) - datetime.fromisoformat(d["written_at"])).total_seconds()
    except Exception:
        age = 0
    d["age_s"] = round(age, 1)
    d["stale"] = age > 20
    return jsonify(d)


@bp.route("/api/algo/meta")
def api_algo_meta():
    from .algogenesis.engine import World as CoastWorld
    return jsonify({"title": "The Coast", "dials": CoastWorld.DIALS})


@bp.route("/api/algo/terrain")
def api_algo_terrain():
    from .algogenesis import cloud, engine as E
    with store.engine().connect() as c:
        row = c.execute(sa.select(store.algo_checkpoints.c.blob).order_by(store.algo_checkpoints.c.id.desc())
                        .limit(1)).first()
    if row is None:
        return jsonify({"standby": True})
    return jsonify(E.from_bytes(row[0]).terrain_payload())


@bp.route("/api/algo/history")
def api_algo_history():
    from .algogenesis import cloud
    return jsonify(cloud.read_history())


# ── the Coast's fossil archive: every kind that has ever lived ─────────────
def _fossil_row(r, day):
    d = store.loads(r.data, {}) or {}
    return {"sid": int(r.sid), "kind": r.kind, "name": r.name, "parent": r.parent, "born": round(r.born / day, 1),
            "gone": None if r.gone is None else round(r.gone / day, 1), "peak": int(r.peak or 0),
            "peak_day": None if r.peak_tick is None else round(r.peak_tick / day, 1), "gen": int(r.gen or 0),
            "look": d.get("look"), "zone": d.get("zone")}


def _fossil_now(day):
    """The archive's own clock: the latest moment it has heard of (it is written every minute)."""
    F = store.algo_fossils
    with store.engine().connect() as c:
        r = c.execute(sa.select(sa.func.max(F.c.born), sa.func.max(F.c.gone), sa.func.max(F.c.peak_tick))
                      .where(F.c.world == "coast")).first()
    v = max([x for x in (r or []) if x is not None] or [0])
    return round(v / day, 1)


@bp.route("/api/algo/fossils")
def api_algo_fossils():
    from .algogenesis.engine import DAY
    F = store.algo_fossils
    kind, status = request.args.get("kind", "all"), request.args.get("status", "all")
    sort, q = request.args.get("sort", "peak"), (request.args.get("q") or "").strip()[:40]
    notable = request.args.get("notable") == "1"
    offset = max(0, request.args.get("offset", type=int, default=0))
    limit = min(120, max(1, request.args.get("limit", type=int, default=60)))
    base = F.c.world == "coast"
    cond = [base]
    if kind in ("animal", "plant", "fungus"):
        cond.append(F.c.kind == kind)
    if status == "living":
        cond.append(F.c.gone.is_(None))
    elif status == "gone":
        cond.append(F.c.gone.isnot(None))
    if notable:
        cond.append(F.c.peak >= 8)
    if q:
        cond.append(F.c.name.ilike(f"%{q}%"))
    order = {"oldest": [F.c.born.asc()], "newest": [F.c.born.desc()],
             "lost": [F.c.gone.is_(None), F.c.gone.desc()]}.get(sort, [F.c.peak.desc(), F.c.born.asc()])
    with store.engine().connect() as c:
        total = c.execute(sa.select(sa.func.count()).select_from(F).where(*cond)).scalar() or 0
        rows = c.execute(sa.select(F).where(*cond).order_by(*order, F.c.sid).offset(offset).limit(limit)).all()
        by = c.execute(sa.select(F.c.kind, F.c.gone.is_(None), sa.func.count(), sa.func.sum(sa.case((F.c.peak >= 8, 1), else_=0)))
                       .where(base).group_by(F.c.kind, F.c.gone.is_(None))).all()
    counts = {"all": 0, "animal": 0, "plant": 0, "living": 0, "gone": 0, "notable": 0}
    for k, alive, n, nn in by:
        counts["all"] += n; counts[k] = counts.get(k, 0) + n; counts["living" if alive else "gone"] += n
        counts["notable"] += int(nn or 0)
    return jsonify({"total": int(total), "offset": offset, "counts": counts, "now_day": _fossil_now(DAY),
                    "items": [_fossil_row(r, DAY) for r in rows]})


@bp.route("/api/algo/fossils/<int:sid>")
def api_algo_fossil(sid):
    from .algogenesis import cloud
    from .algogenesis.engine import DAY
    F = store.algo_fossils
    with store.engine().connect() as c:
        r = c.execute(sa.select(F).where(F.c.world == "coast", F.c.sid == sid)).first()
        if r is None:
            abort(404)
        out = _fossil_row(r, DAY)
        chain, p, guard = [], r.parent, 0          # its ancestors, back to the first of its line
        while p is not None and guard < 30:
            a = c.execute(sa.select(F).where(F.c.world == "coast", F.c.sid == p)).first()
            if a is None:
                chain.append({"sid": int(p), "name": None})
                break
            chain.append(_fossil_row(a, DAY)); p, guard = a.parent, guard + 1
        kids_q = sa.select(F).where(F.c.world == "coast", F.c.parent == sid)
        n_kids = c.execute(sa.select(sa.func.count()).select_from(kids_q.subquery())).scalar() or 0
        kids = c.execute(kids_q.order_by(F.c.peak.desc(), F.c.born.asc()).limit(18)).all()
        C = store.algo_chronicle
        notes = c.execute(sa.select(C.c.day, C.c.text).where(C.c.text.ilike(f"%{r.name}%")).order_by(C.c.id.asc()).limit(6)).all()
    events = []
    try:
        events = [e for e in (cloud.read_history() or {}).get("events", []) if r.name in e.get("text", "")][-8:]
    except Exception:
        pass
    out.update({"now_day": _fossil_now(DAY), "ancestors": chain, "children": [_fossil_row(k, DAY) for k in kids], "n_children": int(n_kids),
                "journal": [{"day": d, "text": t} for d, t in notes],
                "events": [{"day": e.get("day"), "kind": e.get("kind"), "text": e.get("text")} for e in events]})
    return jsonify(out)


@bp.route("/api/algo/chronicle")
def api_algo_chronicle():
    from .algogenesis import cloud
    return jsonify(cloud.recent_chronicle(min(int(request.args.get("n", 60)), 500)))


# ── live world ───────────────────────────────────────────────────────────
@bp.route("/api/world/frames")
def api_world_frames():
    since = request.args.get("since", type=int, default=-1)
    return jsonify(world_live.frames(since))


@bp.route("/api/world/history")
def api_world_history():
    return jsonify(world_live.history(max(1, min(int(request.args.get("limit", 400)), 2000))))


# ── open lab ─────────────────────────────────────────────────────────────
@bp.route("/api/assess", methods=["POST"])
def api_assess():
    goal = ((request.get_json(silent=True) or {}).get("goal") or "").strip()[:2000]
    if not goal:
        return jsonify({"error": "Describe what you want Darwin to discover."}), 400
    out = {"routing": openlab.route(goal)}
    if is_owner() and (request.get_json(silent=True) or {}).get("llm"):
        out["assessment"] = openlab.assess_llm(goal)
    S.append("openlab.request", {"goal": goal[:500], "lab": out["routing"]["lab"],
                                 "llm": "assessment" in out}, provenance={"requester": requester_id(),
                                                                           "owner": is_owner()})
    return jsonify(out)


# ── experiments ──────────────────────────────────────────────────────────
def _today_public_cpu():
    start = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0).isoformat()
    with S.engine().connect() as c:
        rows = c.execute(sa.select(S.experiments.c.cost, S.experiments.c.max_cpu_s, S.experiments.c.status).where(
            (S.experiments.c.owner == False) & (S.experiments.c.created_at >= start))).all()  # noqa: E712
    used = 0.0
    for cost, cap, st in rows:
        if st in ("queued", "running"):
            used += cap or 0
        else:
            used += (S.loads(cost, {}) or {}).get("cpu_s", 0)
    return used


@bp.route("/api/experiments", methods=["POST"])
def api_create():
    body = request.get_json(silent=True) or {}
    owner = is_owner()
    limits = costs.OWNER_LIMITS if owner else costs.PUBLIC_LIMITS
    raw = body.get("config") or {}
    seed = raw.get("seed")
    if seed in (None, "", 0):
        seed = random.SystemRandom().randint(1, 2 ** 31 - 1)
    raw = {k: v for k, v in raw.items() if k != "seed_genomes"}   # memory seeds come only from Discovery Memory
    cfg = core.Config.from_dict({**raw, "seed": int(seed)})
    errs = cfg.validate(limits)
    budget = float(body.get("budget_usd") or 0.10)
    if budget <= 0:
        errs.append("budget must be positive")
    if not owner and budget > 0.10:
        errs.append("visitors can run the $0.10 preset; larger budgets need the owner passphrase")
    if owner and budget > 10:
        errs.append("$100 and $1,000 budgets are not enabled on this deployment (one shared vCPU)")
    rid = requester_id()
    if not owner:
        since = (datetime.now(timezone.utc) - timedelta(hours=1)).isoformat()
        with S.engine().connect() as c:
            recent = c.execute(sa.select(sa.func.count()).select_from(S.experiments).where(
                (S.experiments.c.requester == rid) & (S.experiments.c.created_at >= since))).scalar()
            queued = c.execute(sa.select(sa.func.count()).select_from(S.experiments).where(
                S.experiments.c.status.in_(["queued", "running"]) &
                sa.or_(S.experiments.c.source.is_(None), S.experiments.c.source.notin_(SYSTEM_SOURCES)))).scalar()
        if recent >= limits["per_ip_per_hour"]:
            errs.append(f"limit reached: {limits['per_ip_per_hour']} experiments per hour per visitor")
        if queued >= limits["max_queue"]:
            errs.append("the queue is full; try again when the current experiments finish")
        if _today_public_cpu() + limits["max_cpu_s"] > limits["daily_cpu_s"]:
            errs.append("today's shared public compute allowance is used up; it resets at 00:00 UTC")
    if errs:
        S.append("budget.denied" if any("limit" in e or "budget" in e or "allowance" in e or "queue" in e
                                        for e in errs) else "experiment.rejected",
                 {"errors": errs}, provenance={"requester": rid, "owner": owner})
        return jsonify({"errors": errs}), 400
    max_cpu = min(limits["max_cpu_s"], budget / costs.COMPUTE_RATES["usd_per_vcpu_second"])
    title = (body.get("title") or "").strip()[:120] or f"Life Lab · {cfg.objective}"
    goal = (body.get("goal") or "").strip()[:1000] or None
    with S.engine().begin() as c:
        exp_id = c.execute(S.experiments.insert().values(
            created_at=S.now(), kind="evolve", lab="life", title=title, goal=goal, objective=cfg.objective,
            config=S.canon(cfg.to_dict()), seed=cfg.seed, status="queued", owner=owner, requester=rid,
            budget_usd=budget, max_cpu_s=max_cpu, stop_requested=False, source="owner" if owner else "visitor",
            progress=S.canon({"phase": "queued"}))).inserted_primary_key[0]
        S.append("experiment.created", {"title": title, "goal": goal, "config": cfg.to_dict(),
                                        "budget_usd": budget, "max_cpu_s": round(max_cpu, 2),
                                        "world": cfg.world},
                 experiment_id=exp_id, provenance={"requester": rid, "owner": owner}, conn=c)
    ensure_worker()
    return jsonify({"id": exp_id, "label": S.fmt_exp(exp_id), "url": f"/darwin/experiment/{exp_id}"})


def _exp_or_404(exp_id):
    with S.engine().connect() as c:
        row = c.execute(sa.select(S.experiments).where(S.experiments.c.id == exp_id)).mappings().first()
    if not row:
        abort(404)
    return dict(row)


@bp.route("/api/experiments/<int:exp_id>")
def api_experiment(exp_id):
    ensure_worker()
    e = _exp_or_404(exp_id)
    with S.engine().connect() as c:
        gens = [json.loads(s) for (s,) in c.execute(sa.select(S.generations.c.stats).where(
            S.generations.c.experiment_id == exp_id).order_by(S.generations.c.gen))]
        pos = None
        if e["status"] == "queued":
            pos = c.execute(sa.select(sa.func.count()).select_from(S.experiments).where(
                (S.experiments.c.status == "queued") & (S.experiments.c.id < exp_id))).scalar()
        replays = [dict(r) for r in c.execute(sa.select(S.experiments.c.id, S.experiments.c.status,
                                                        S.experiments.c.summary).where(
            S.experiments.c.replay_of == exp_id).order_by(S.experiments.c.id)).mappings()]
        llm = c.execute(sa.select(sa.func.coalesce(sa.func.sum(S.llm_calls.c.cost_usd), 0.0)).where(
            S.llm_calls.c.experiment_id == exp_id)).scalar()
    cfg = json.loads(e["config"])
    spec = life.get_spec(cfg.get("world"))
    disp = [[n, float(spec.LOW[spec.idx[n]]), float(spec.HIGH[spec.idx[n]])] for n in spec.body]
    return jsonify({
        "world": spec.version, "world_description": spec.description, "display_genes": disp,
        "source": e.get("source"),
        "id": exp_id, "label": S.fmt_exp(exp_id), "kind": e["kind"], "replay_of": e["replay_of"],
        "title": e["title"], "goal": e["goal"], "status": e["status"], "queue_position": pos,
        "created_at": e["created_at"], "started_at": e["started_at"], "finished_at": e["finished_at"],
        "stop_reason": e["stop_reason"], "config": cfg, "seed": e["seed"],
        "train_seeds": core.Config.from_dict(cfg).train_seed_list(),
        "holdout_seeds": core.Config.from_dict(cfg).holdout_seed_list(),
        "budget_usd": e["budget_usd"], "max_cpu_s": e["max_cpu_s"], "owner_run": bool(e["owner"]),
        "progress": S.loads(e["progress"], {}), "summary": S.loads(e["summary"], {}),
        "cost": {**(S.loads(e["cost"], {}) or {}), "llm_usd_billed": llm},
        "code_version": e["code_version"], "environment": S.loads(e["environment"], {}),
        "digest": e["result_digest"], "generations": gens,
        "claims": [{"id": cl["label"], "statement": cl["statement"], "status": cl["status"],
                    "history": [{"ts": h["ts"], "status": h["status"], "reason": h["reason"]} for h in cl["history"]]}
                   for cl in S.all_claims(exp_id)],
        "replays": [{"id": r["id"], "label": S.fmt_exp(r["id"]), "status": r["status"],
                     "result": (S.loads(r["summary"], {}) or {}).get("replay")} for r in replays],
        "can_stop": e["status"] in ("queued", "running") and (is_owner() or e["requester"] == requester_id()),
    })


@bp.route("/api/experiments/<int:exp_id>/stop", methods=["POST"])
def api_stop(exp_id):
    e = _exp_or_404(exp_id)
    if not (is_owner() or e["requester"] == requester_id()):
        return jsonify({"error": "only the person who started an experiment, or the owner, can stop it"}), 403
    with S.engine().begin() as c:
        if e["status"] == "queued":
            c.execute(S.experiments.update().where(S.experiments.c.id == exp_id).values(
                status="stopped", stop_reason="cancelled before start", finished_at=S.now()))
        else:
            c.execute(S.experiments.update().where(S.experiments.c.id == exp_id).values(stop_requested=True))
        S.append("experiment.stop_requested", {"status_at_request": e["status"]}, experiment_id=exp_id,
                 provenance={"requester": requester_id(), "owner": is_owner()}, conn=c)
    return jsonify({"ok": True})


@bp.route("/api/experiments/<int:exp_id>/replay", methods=["POST"])
def api_replay(exp_id):
    e = _exp_or_404(exp_id)
    if e["kind"] != "evolve" or e["status"] not in ("completed", "stopped"):
        return jsonify({"error": "only finished evolution experiments can be replayed"}), 400
    owner = is_owner()
    if not owner:
        lim = costs.PUBLIC_LIMITS
        if not _limit("replay:" + requester_id(), 2, 3600):
            return jsonify({"error": "limit reached: 2 replays per hour per visitor"}), 429
        if _today_public_cpu() + lim["max_cpu_s"] > lim["daily_cpu_s"]:
            return jsonify({"error": "today's shared public compute allowance is used up"}), 429
    with S.engine().begin() as c:
        rid = c.execute(S.experiments.insert().values(
            created_at=S.now(), kind="replay", replay_of=exp_id, lab=e["lab"], title=f"Replay of {S.fmt_exp(exp_id)}",
            objective=e["objective"], config=e["config"], seed=e["seed"], status="queued", owner=owner,
            requester=requester_id(), budget_usd=e["budget_usd"],
            max_cpu_s=(e["max_cpu_s"] or 60) * 1.5, stop_requested=False,
            progress=S.canon({"phase": "queued"}))).inserted_primary_key[0]
        S.append("replay.requested", {"replay_experiment": S.fmt_exp(rid)}, experiment_id=exp_id, conn=c,
                 provenance={"requester": requester_id(), "owner": owner})
    ensure_worker()
    return jsonify({"id": rid, "label": S.fmt_exp(rid), "url": f"/darwin/experiment/{rid}"})


@bp.route("/api/experiments/<int:exp_id>/candidates")
def api_candidates(exp_id):
    gen = request.args.get("gen", type=int)
    q = sa.select(S.candidates).where(S.candidates.c.experiment_id == exp_id)
    if gen is not None:
        q = q.where(S.candidates.c.gen == gen)
    with S.engine().connect() as c:
        rows = c.execute(q.order_by(S.candidates.c.fitness.desc()).limit(400)).mappings().all()
    return jsonify([_cand(r) for r in rows])


def _cand(r, spec=None):
    d = dict(r)
    for k in ("parents", "params", "genome", "fitness_seeds"):
        d[k] = S.loads(d[k], [])
    if isinstance(d["genome"], list):
        spec = spec or (life.NEURAL if len(d["genome"]) == life.NEURAL.G else life.LINEAR)
        d["genome_named"] = life.genome_summary(d["genome"], spec)
    return d


@bp.route("/api/experiments/<int:exp_id>/lineage/<cid>")
def api_lineage(exp_id, cid):
    """Ancestry of one candidate, walking parent links back to generation 0."""
    nodes, edges, frontier, seen = {}, [], [cid], set()
    with S.engine().connect() as c:
        while frontier and len(nodes) < 400:
            batch = [x for x in frontier if x not in seen]
            seen.update(batch)
            if not batch:
                break
            rows = c.execute(sa.select(S.candidates).where((S.candidates.c.experiment_id == exp_id) &
                                                            (S.candidates.c.cid.in_(batch)))).mappings().all()
            frontier = []
            for r in rows:
                d = _cand(r)
                nodes[d["cid"]] = {k: d[k] for k in ("cid", "gen", "island", "operator", "fitness", "params", "root")}
                for p in d["parents"]:
                    edges.append([p, d["cid"]])
                    frontier.append(p)
    if cid not in nodes:
        abort(404)
    return jsonify({"nodes": list(nodes.values()), "edges": edges})


@bp.route("/api/experiments/<int:exp_id>/episode/<cid>")
def api_episode(exp_id, cid):
    """Time Machine: re-simulate one recorded candidate on a recorded seed and return frames.
    This is a deterministic re-run from stored genome + seed + conditions, not a recording."""
    if not _limit("episode:" + requester_id(), 30, 600):
        return jsonify({"error": "slow down: 30 re-simulations per 10 minutes"}), 429
    e = _exp_or_404(exp_id)
    with S.engine().connect() as c:
        r = c.execute(sa.select(S.candidates).where((S.candidates.c.experiment_id == exp_id) &
                                                    (S.candidates.c.cid == cid))).mappings().first()
    if not r:
        abort(404)
    d = _cand(r)
    cfg = core.Config.from_dict(json.loads(e["config"]))
    spec = life.get_spec(cfg.world)
    which = request.args.get("seed", "train")
    seeds = cfg.holdout_seed_list() if which == "holdout" else cfg.train_seed_list()
    seed = seeds[0]
    cond = core.conditions_at(cfg, d["gen"])
    cond = life.Conditions(**{**cond.to_dict(), "reproduction": cfg.objective == "thrive"})
    rng = np.random.default_rng(seed)
    M = cfg.cohort * 4 if cfg.objective == "thrive" else cfg.cohort
    sim = life.LifeSim(rng, 1, M, cond, spec)
    start = rng.random((cfg.cohort, 2)) * life.ARENA
    sim.place(0, np.repeat(np.array(d["genome"])[None, :], cfg.cohort, 0), positions=start)
    frames = []
    for t in range(cfg.ticks):
        if cfg.objective == "survive":
            sim.cond = life.famine(cond, t, cfg.ticks)
        sim.step()
        if t % 2 == 0:
            a = sim.alive[0]
            fa = sim.favail[0]
            frames.append({"t": sim.tick,
                           "c": np.stack([np.flatnonzero(a), np.round(sim.px[0][a] * 10), np.round(sim.py[0][a] * 10),
                                          np.round(np.clip(sim.energy[0][a], 0, 999))], 1).astype(int).tolist(),
                           "f": np.stack([np.round(sim.fx[0][fa] * 10), np.round(sim.fy[0][fa] * 10),
                                          sim.ftype[0][fa]], 1).astype(int).tolist(),
                           "h": np.stack([np.round(sim.hx[0] * 10), np.round(sim.hy[0] * 10)], 1).astype(int).tolist()})
        if not sim.alive.any():
            break
    score = {"forage": float(sim.energy_gathered[0] / cfg.cohort),
             "survive": float(life.endurance(sim, cfg.cohort, cfg.ticks)[0]),
             "thrive": float(sim.alive[0].sum() / cfg.cohort)}[cfg.objective]
    return jsonify({"cid": cid, "seed": seed, "seed_set": which, "conditions": cond.to_dict(), "frames": frames,
                    "size": d["genome_named"]["size"], "pref": d["genome_named"]["pref"],
                    "score": round(score, 6), "recorded_score": (d["fitness_seeds"] or [None])[0] if which == "train" else None,
                    "hazard_radius": life.HAZARD_RADIUS, "genome": d["genome_named"]})


# ── ledger, claims, history ──────────────────────────────────────────────
@bp.route("/api/ledger")
def api_ledger():
    before = request.args.get("before", type=int)
    typ = request.args.get("type", "").strip()
    exp = request.args.get("experiment", type=int)
    q = sa.select(S.events)
    if before:
        q = q.where(S.events.c.id < before)
    if typ:
        q = q.where(S.events.c.type.like(typ.replace("*", "%") if "*" in typ else typ + "%"))
    if exp:
        q = q.where(S.events.c.experiment_id == exp)
    with S.engine().connect() as c:
        rows = c.execute(q.order_by(S.events.c.id.desc()).limit(100)).mappings().all()
        total = c.execute(sa.select(sa.func.count()).select_from(S.events)).scalar()
        spent = c.execute(sa.select(S.events.c.cost_kind, sa.func.sum(S.events.c.cost_usd)).group_by(
            S.events.c.cost_kind)).all()
    out = []
    for r in rows:
        d = dict(r)
        d["payload"] = S.loads(d["payload"], {})
        d["provenance"] = S.loads(d["provenance"], {})
        d["experiment"] = S.fmt_exp(d["experiment_id"]) if d["experiment_id"] else None
        out.append(d)
    return jsonify({"events": out, "total": total, "spent": {k or "none": v for k, v in spent}})


@bp.route("/api/ledger/verify")
def api_ledger_verify():
    if not _limit("verify", 6, 60):
        return jsonify({"error": "verification is rate limited"}), 429
    return jsonify(S.verify_chain())


@bp.route("/api/claims")
def api_claims():
    return jsonify([{"id": c["label"], "experiment": S.fmt_exp(c["experiment_id"]) if c["experiment_id"] else None,
                     "experiment_id": c["experiment_id"], "kind": c["kind"], "statement": c["statement"],
                     "status": c["status"], "evidence": c["evidence"],
                     "history": [{"ts": h["ts"], "status": h["status"], "reason": h["reason"]} for h in c["history"]]}
                    for c in S.all_claims()])


# ── snapshots ────────────────────────────────────────────────────────────
@bp.route("/api/snapshots", methods=["POST"])
def api_snapshot_create():
    if not is_owner() and not _limit("snap:" + requester_id(), 3, 3600):
        return jsonify({"error": "limit reached: 3 snapshots per hour per visitor"}), 429
    snap = snapshot.build()
    with S.engine().begin() as c:
        sid = c.execute(S.snapshots.insert().values(created_at=snap["created_at"],
                                                    data=snapshot.redact(json.dumps(snap, default=str)))).inserted_primary_key[0]
        S.append("snapshot.created", {"snapshot": S.fmt_snap(sid), "totals": snap["totals"],
                                      "warnings": snap["warnings"]}, conn=c,
                 provenance={"requester": requester_id(), "owner": is_owner()})
    return jsonify({"id": sid, "label": S.fmt_snap(sid), "zip": f"/darwin/snapshots/{sid}.zip"})


def _snap(sid):
    with S.engine().connect() as c:
        d = c.execute(sa.select(S.snapshots.c.data).where(S.snapshots.c.id == sid)).scalar()
    if d is None:
        abort(404)
    return json.loads(d)


@bp.route("/snapshots/<int:sid>.zip")
def snapshot_zip(sid):
    snap = _snap(sid)
    with S.engine().connect() as c:
        rows = [dict(r) for r in c.execute(sa.select(S.events).where(
            S.events.c.ts <= snap["created_at"]).order_by(S.events.c.id)).mappings()]
    data = snapshot.package(snap, rows)
    return Response(data, mimetype="application/zip", headers={
        "Content-Disposition": f'attachment; filename="DARWIN_SNAPSHOT_{S.fmt_snap(sid)}.zip"'})


@bp.route("/snapshots/<int:sid>.md")
def snapshot_md(sid):
    return Response(snapshot.render_md(_snap(sid)), mimetype="text/markdown; charset=utf-8")


@bp.route("/api/snapshots/<int:sid>/compare")
def api_snapshot_compare(sid):
    other = request.args.get("with", type=int)
    with S.engine().connect() as c:
        if other is None:
            other = c.execute(sa.select(S.snapshots.c.id).where(S.snapshots.c.id < sid).order_by(
                S.snapshots.c.id.desc()).limit(1)).scalar()
    if other is None:
        return jsonify({"error": "no earlier snapshot to compare with"}), 404
    a, b = sorted([other, sid])
    out = snapshot.compare(_snap(a), _snap(b))
    out["from_id"], out["to_id"] = S.fmt_snap(a), S.fmt_snap(b)
    return jsonify(out)


# ── Phase 2: Intelligence (benchmarks) and Memory ────────────────────────
@bp.route("/intelligence")
def intelligence_page():
    ensure_worker()
    from . import bench2, curriculum
    return render_template("darwin/intelligence.html", problems=suite.problems(), suite_version=suite.SUITE2,
                           world=suite.WORLD, contestants=bench2.CONTESTANTS, final_uses=bench.final_uses(),
                           params=bench2.PARAMS, run_id=request.args.get("run", type=int),
                           cycle_hours=schedule.CYCLE_HOURS, practice=curriculum.PRACTICE_PER_CYCLE,
                           fresh_n=suite.FRESH_PER_CYCLE, fresh_reps=suite.FRESH_REPLICATES,
                           dist=suite.DISTRIBUTION, fresh_cal=suite.FRESH_CALIBRATION_N,
                           series=request.args.get("series", type=int))


def _has_series2_run():
    with S.engine().connect() as c:
        rows = c.execute(sa.select(S.experiments.c.config).where(S.experiments.c.kind == "benchmark")).scalars().all()
    return any((S.loads(r, {}) or {}).get("series") == 2 for r in rows)


def _bench_run(exp_id=None, series=None):
    with S.engine().connect() as c:
        q = sa.select(S.experiments).where(S.experiments.c.kind == "benchmark")
        if exp_id:
            e = c.execute(q.where(S.experiments.c.id == exp_id)).mappings().first()
        else:
            e = None
            for row in c.execute(q.order_by(S.experiments.c.id.desc()).limit(40)).mappings():
                cs = (S.loads(row["config"], {}) or {}).get("series", 1)
                if series is None or cs == series or (series == 1 and cs != 2):
                    e = row
                    break
        if not e:
            return None
        rows = c.execute(sa.select(S.bench_results).where(S.bench_results.c.experiment_id == e["id"]).order_by(
            S.bench_results.c.id)).mappings().all()
    return {"id": e["id"], "label": S.fmt_exp(e["id"]), "title": e["title"], "status": e["status"],
            "created_at": e["created_at"], "finished_at": e["finished_at"], "progress": S.loads(e["progress"], {}),
            "stop_reason": e["stop_reason"], "config": S.loads(e["config"], {}),
            "summary": (S.loads(e["summary"], {}) or {}).get("benchmark"), "code_version": e["code_version"],
            "series": (S.loads(e["config"], {}) or {}).get("series", 1),
            "cells": [{"problem": r["problem"], "group": r["split"], "contestant": r["contestant"],
                       "replicate": r["replicate"], "normalized": r["normalized"], "score": r["score"],
                       "evaluations": r["evaluations"], "cpu_s": r["cpu_s"], "detail": S.loads(r["detail"], {})}
                      for r in rows]}


@bp.route("/api/benchmark")
def api_benchmark():
    from . import bench2
    h2 = bench2.history()
    series = request.args.get("series", type=int) or (2 if h2 or _has_series2_run() else 1)
    run = _bench_run(request.args.get("run", type=int), series=None if request.args.get("run") else series)
    return jsonify({"series": series, "run": run,
                    "history": h2 if series == 2 else bench.history("holdout"),
                    "versions": bench2.versions() if series == 2 else bench.versions("holdout"),
                    "learned_model": memory.model_info(),
                    "contestants": bench2.CONTESTANTS if series == 2 else bench.CONTESTANTS,
                    "runs": _bench_runs(), "memory_size": len(memory.entries(suite.WORLD, active_only=True)),
                    "final_uses": bench.final_uses(),
                    "standing": [{"id": c["label"], "kind": c["kind"], "statement": c["statement"], "status": c["status"],
                                  "history": [{"ts": h["ts"], "status": h["status"], "reason": h["reason"]}
                                              for h in c["history"]]}
                                 for c in S.all_claims() if (c["kind"] or "").startswith("standing:")]})


def _bench_runs(limit=60):
    with S.engine().connect() as c:
        rows = c.execute(sa.select(S.experiments.c.id, S.experiments.c.title, S.experiments.c.status,
                                   S.experiments.c.created_at, S.experiments.c.config).where(
            S.experiments.c.kind == "benchmark").order_by(S.experiments.c.id.desc()).limit(limit)).all()
    return [{"id": i, "label": S.fmt_exp(i), "title": t, "status": st, "created_at": ts,
             "series": (S.loads(cf, {}) or {}).get("series", 1),
             "split": "cycle" if (S.loads(cf, {}) or {}).get("series") == 2 else (S.loads(cf, {}) or {}).get("split")}
            for i, t, st, ts, cf in rows]


@bp.route("/api/benchmark/run", methods=["POST"])
def api_benchmark_run():
    """Owner-only: dev benchmarks any time; the final never-seen set, recorded and counted."""
    if not is_owner():
        return jsonify({"error": "owner only"}), 403
    split = (request.get_json(silent=True) or {}).get("split", "dev")
    if split not in ("dev", "final"):
        return jsonify({"error": "only dev and final can be run on demand; holdout runs daily on its own"}), 400
    with S.engine().begin() as c:
        busy = c.execute(sa.select(sa.func.count()).select_from(S.experiments).where(
            (S.experiments.c.kind == "benchmark") & S.experiments.c.status.in_(["queued", "running"]))).scalar()
        if busy:
            return jsonify({"error": "a benchmark is already queued or running"}), 409
        eid = schedule.queue_benchmark(split, S.now()[:10], c, requester="owner", source=split)
    ensure_worker()
    return jsonify({"id": eid, "label": S.fmt_exp(eid), "url": f"/darwin/intelligence?run={eid}"})


@bp.route("/memory")
def memory_page():
    st = memory.stats()
    ents = memory.entries()
    for e in ents:
        e["label"] = S.fmt_mem(e["id"])
        e["uses"], e["helped"] = st.get(e["id"], (0, 0))
        near = suite.protected_near(e["objective"], e["conditions"] or {})
        e["nearest_protected"] = {"problem": near[0], "distance": round(near[1], 3)} if near else None
        e["summary"] = life.genome_summary(e["genome"], life.get_spec(e["world"]))
    model = memory.model_info()
    with S.engine().connect() as c:
        excluded = c.execute(sa.select(sa.func.count()).select_from(S.events).where(
            S.events.c.type == "memory.excluded")).scalar()
    return render_template("darwin/memory.html", entries=list(reversed(ents)), failures=memory.failures_list(),
                           failure_counts=memory.failure_counts(), excluded=excluded, leak=suite.LEAK_DISTANCE,
                           fmt_mem=S.fmt_mem, model=model, retire_uses=memory.RETIRE_MIN_USES,
                           retire_rate=memory.RETIRE_MAX_RATE)


from .weblab import pages as _weblab_pages  # noqa: E402,F401  (Web Lab routes)
