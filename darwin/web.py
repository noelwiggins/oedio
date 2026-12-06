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
        lede="Three of Terry Riley's processes, played on recorded instruments. In C: a steady pulse and a book of short "
             "patterns; every player repeats each pattern for as long as they like and moves on in their own time, never "
             "straying far from the others, until everyone reaches the end. The time-lag accumulator: a modal organ "
             "ostinato and drone while a soprano sax improvises into two tape loops that stack its phrases into canons. "
             "New Albion: a piano retuned in just intonation, ringing under the pedal. The patterns are written here by "
             "rule, not taken from Riley's scores; the processes are his.",
        canvas="The pattern book with each player standing over the pattern they are playing; the tape loops; the retuned strings",
        about="Choose the instruments and the players are dealt among them; a player's instrument changes at their next pattern.",
        credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); Versilian Studios VCSL and VSCO 2 CE "
                "(marimba, vibraphone, glockenspiel, Renaissance and pipe organs, saxello, tenor saxophone, clarinet, flute; CC0); "
                "University of Iowa Musical Instrument Samples (violin, cello)."),
    "algoreich": dict(
        title="AlgoReich", recorder=dict(modes=[("plain", "Plain"), ("double", "Whisper double"), ("chorus", "Chorus double"), ("radio", "Tape speech")], grit="clean|tape|worn"), script="reich", eyebrow="AlgoReich · music as a gradual process, after Steve Reich",
        lede="Four of Steve Reich's processes, played on recorded instruments. Phase: two players repeat one pattern and one "
             "slowly pulls ahead until they meet again. Clapping: one rhythm, and after each section the second player moves "
             "one beat on. Build-up: a pattern assembled a beat at a time out of silence, a second player building it a few "
             "beats away, voices picking out the melodies that result. Pulses: a cycle of eleven chords that pulse and "
             "breathe. The processes are Reich's; every pattern and chord here is written by rule.",
        canvas="The process drawn as it runs: rings turning out of phase, the clapping grid, the pattern building, the chord cycle breathing",
        about="Choose the instruments and each process takes its players from them: pianos or marimbas phase, claps clap, voices and clarinets breathe.",
        credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); Versilian Studios VCSL and VSCO 2 CE "
                "(marimba, vibraphone, glockenspiel, claps, clarinet, flute, organ; CC0); University of Iowa Musical "
                "Instrument Samples (violin, cello)."),
    "algokraft": dict(
        title="AlgoKraft", recorder=dict(modes=[("radio", "Radio"), ("chorus", "Chorus double"), ("double", "Whisper double"), ("plain", "Plain")], grit="clean|wired|machine"), script="kraft", studio=True, eyebrow="AlgoKraft · man, machine and music, after Kraftwerk",
        lede="Three ways Kraftwerk built a track in the 1970s. Autobahn: a long drive, a synth bass bouncing on the octave, "
             "a plain motor beat, slow major chords, a tune repeated like a hook, flute verses and cars passing. "
             "Trans-Europe Express: a rail journey, metal clatter on the joints, a riff walking down a minor scale, one "
             "chord shape sliding in parallel, and a whistle and a new key at every station. Neon Lights: a slow glow of "
             "sequencer arpeggios, a sung line and flickers of light. The ways of building are theirs; every bass line, "
             "riff, chord sequence and melody here is written by rule from the seed.",
        canvas="The track drawn as it plays: the motorway at dusk with passing cars, the train's lit windows and its stations, a ring of neon tubes",
        about="The electronic instruments are modelled the way the 1970s circuits worked (drifting oscillators, a four-pole "
              "resonant filter, a rhythm unit's analogue voices); the flute, glockenspiel, vibraphone and piano "
              "are recordings. Switch an instrument off and its part passes to the next in line.",
        credits="Recordings: VSCO 2 CE flute and Versilian Studios glockenspiel and vibraphone (CC0); Salamander Grand Piano "
                "(Alexander Holm, CC BY 3.0). Kraftwerk's records "
                "are not sampled or quoted."),
}


PROC_PAGES["algomiles"] = dict(
    title="AlgoMiles", recorder=dict(modes=[("plain", "Plain"), ("chorus", "Chorus double"), ("dub", "Echo"), ("radio", "Radio")], grit="close|room|smoke"), script="miles", pre=["jazz"], lab="jazz", eyebrow="AlgoMiles · classic and electric, after Miles Davis",
    lede="Build performances the way Miles Davis's bands did. The classic quintet and sextet of the late 1950s: a modal "
         "form, a songbook ballad with the trumpet in a Harmon mute, a blues; walking bass, a light piano, ride cymbal; head, "
         "solos, head. The electric bands of 1969–75: a pedal with chords drifting over it, a dark minor vamp with a bass "
         "ostinato and congas, a one-chord funk groove with the trumpet through echo and a wah pedal. Every head, riff and "
         "solo is written by rule from the seed, played on recordings of the instruments his bands used.",
    canvas="The lead sheet with the bar being played and the notes of each instrument; for the electric bands, notes thrown out around the pedal",
    about="Switch an instrument off and it stops at once; its solo passes to the next player in that role or to the lead, and with no keyboard the band plays without one. The trumpet is open or in a Harmon mute.",
    credits="Recordings: VSCO 2 CE trumpet (open, Harmon and straight mutes; CC0); Versilian Studios VCSL tenor saxophone, saxello and hand percussion (CC0); University of Iowa Musical Instrument Samples (soprano saxophone, bass clarinet); Salamander Grand Piano (Alexander Holm, CC BY 3.0); jRhodes3d electric piano (Jeff Learman, samples CC BY); Karoryfer Black And Green Guitars and Meatbass double bass (CC0); FreePats Finger Bass YR (CC0); Virtuosity Drums (CC0); VSCO 2 CE flute (CC0).")
PROC_PAGES["algocoltrane"] = dict(
    title="AlgoColtrane", recorder=dict(modes=[("plain", "Plain"), ("chorus", "Chorus double"), ("double", "Whisper double"), ("radio", "Radio")], grit="close|room|fire"), script="coltrane", pre=["jazz"], lab="jazz", eyebrow="AlgoColtrane · from changes or the songbook, after John Coltrane",
    lede="Build a jazz performance in John Coltrane's manner. Start from chord transitions (a cycle of major thirds, ii–V–I "
         "through the keys, blues, modal, rhythm changes, a pedal point), from a song in the American songbook, or from a chart "
         "you type, and put any of them through the Coltrane substitution. Then choose the era: early hard bop with sheets of "
         "sound and trading fours, the classic quartet with quartal piano and rolling triplet drums, or the late free music. "
         "The heads are new melodies written by rule over the changes; nothing is copied from his records.",
    canvas="The lead sheet as played, the current bar lit, substituted chords in green, and every instrument's notes",
    about="Type your own chord transitions in the Chart box and press Play this chart: the band switches to them at the next bar. Add a bass clarinet, flute or trumpet for a second horn.",
    credits="Recordings: VSCO 2 CE trumpet (open, Harmon and straight mutes; CC0); Versilian Studios VCSL tenor saxophone, saxello and hand percussion (CC0); University of Iowa Musical Instrument Samples (soprano saxophone, bass clarinet); Salamander Grand Piano (Alexander Holm, CC BY 3.0); jRhodes3d electric piano (Jeff Learman, samples CC BY); Karoryfer Black And Green Guitars and Meatbass double bass (CC0); FreePats Finger Bass YR (CC0); Virtuosity Drums (CC0); VSCO 2 CE flute (CC0).")


PROC_PAGES["algoeno"] = dict(
    title="AlgoEno", recorder=dict(modes=[("dub", "Long echo"), ("slowed", "Slowed tape"), ("chorus", "Chorus double"), ("plain", "Plain")], grit="still|drift|haze"), script="eno", eyebrow="AlgoEno · music that makes itself, after Brian Eno",
    lede="Brian Eno's generative and ambient systems, one album at a time. Pick an album and the player runs that album's "
         "system with its kind of instruments: loops of different lengths drifting in and out of phase (Music for Airports, "
         "Thursday Afternoon), two phrases in a long tape echo (Discreet Music), guitar notes stacked in a tape loop (Evening "
         "Star), a piano ringing into a long echo (The Plateaux of Mirror), drones and landscapes (On Land), pedal-steel "
         "swells (Apollo), a single wandering line (Neroli), falling piano over strings (Lux), mutating bells (Reflection). "
         "The systems are his; the notes are chosen by rule from the seed. It never repeats.",
    canvas="Soft fields of colour, one for each note, fading as it fades; loop systems drawn as rings with their playheads",
    about="Recorded instruments (piano, electric piano, vibraphone, marimba, glockenspiel, guitar, violin, cello, tam-tam) "
          "with synthesizers modelled as circuits (the soft Synthi voice, pads, drones) and landscapes made from filtered noise, "
          "as Eno's own records mixed them.",
    credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); jRhodes3d electric piano (Jeff Learman, CC BY); "
            "Versilian Studios vibraphone, marimba, glockenspiel (CC0); Karoryfer Black And "
            "Green Guitars (CC0); University of Iowa violin and cello; VSCO 2 CE tam-tam (CC0). Eno's records are not sampled or quoted.")


PROC_PAGES["algohead"] = dict(
    title="AlgoHead", recorder=dict(modes=[("chorus", "Chorus double"), ("double", "Whisper double"), ("radio", "AM radio"), ("plain", "Plain")], grit="clean|warm|wild"), script="dead", pre=["jazz"], labs=["jazz", "dead"], eyebrow="AlgoHead · songs, jams and segues, after the Grateful Dead",
    lede="Build a show the way the Grateful Dead did. Songs on country, folk and rock changes sung in three-part harmony, "
         "with a pedal steel and a guitar solo; long modal jams on two-chord vamps that climb to a peak and drift away; the "
         "Bo Diddley beat; riffs in seven and ten; two drummers playing against each other; and Drums and Space, free sound "
         "without a beat. In a show each piece runs into the next (a segue, written >), the new key chosen to share the most "
         "notes with the last. The ways of playing are theirs: the lead guitar running lines through the mode, the rhythm "
         "guitar in high inversions, the bass playing counter-melodies. Every song, melody and solo is written by rule from "
         "the seed, and the titles are made up; nothing is taken from their records.",
    canvas="An oil-and-water light show, one pool of colour for each instrument swelling with what it plays; the set list with its segues",
    about="Recorded guitars, bass, piano, drums, percussion, timpani and tam-tam, with a tonewheel organ and the drone "
          "modelled as circuits. Two drum kits, left and right. Choosing 1968–70 brings in the organ in place of the piano.",
    credits="Recordings: Karoryfer Black And Green Guitars (CC0); FreePats Finger Bass YR (CC0); Salamander Grand Piano (Alexander "
            "Holm, CC BY 3.0); Virtuosity Drums (CC0); Versilian Studios VCSL hand percussion (CC0); "
            "VSCO 2 CE timpani and tam-tam (CC0). The Grateful Dead's records are not sampled or quoted.")


PROC_PAGES["mixstroll"] = dict(
    title="MixStroll", script="mix", pre=["jazz", "miles", "coltrane", "dead", "kraft", "reich", "riley", "eno", "waits", "horse", "fela", "kingsunny", "beefheart", "velvet", "classic", "vivaldi", "bach", "mozart", "beethoven", "chopin", "debussy", "satie", "bartok", "stravinsky", "part", "rock", "mingus", "penderecki", "neilyoung", "can", "television", "talkingheads", "rem", "smiths", "radiohead", "pixies", "autechre", "aphex"], labs=["mix"], mix=True,
    recorder=dict(modes=[("plain", "Plain"), ("gravel", "Gravel"), ("bullet", "Bullet mic"), ("shellac", "78 rpm"), ("radio", "AM radio"), ("fuzz", "Fuzz mic"), ("double", "Whisper double"), ("slowed", "Slowed tape"), ("chorus", "Chorus double"), ("dub", "Dub echo")], grit="light|heavy|wrecked"),
    eyebrow="MixStroll · every algo engine in one performance",
    lede="Run up to four of the algo engines at once, locked to one clock, and mash them up: Kraftwerk's machines under "
         "Miles Davis's trumpet, the Grateful Dead jamming over Terry Riley's In C, Coltrane blowing over Steve Reich's "
         "phases, Tom Waits's junkyard under Sparklehorse's toy piano. Pick an engine for each layer, give each layer the roles it should play (drums, bass, harmony, lead), and "
         "choose which layer leads the harmony: the others bend their notes to its chords and scale. Save combinations as "
         "scenes and crossfade between them over a few bars.",
    canvas="Each layer's own picture, side by side, with the harmony they share",
    about="Every engine plays its own instruments; the instrument panel shows those of the layers in play. Saved sessions replay "
          "exactly, scene changes and fades included.",
    credits="The recordings of every algo tab (see each tab for its credits). No recordings of the musicians are sampled or quoted.")


PROC_PAGES["algowaits"] = dict(
    title="AlgoWaits", script="waits", pre=["jazz"],
    recorder=dict(modes=[("gravel", "Gravel"), ("bullet", "Bullet mic"), ("shellac", "78 rpm"), ("plain", "Plain")], grit="a rasp|gravel|a cement mixer"), labs=["jazz", "waits"],
    eyebrow="AlgoWaits · Tom Waits's songs, early and late",
    lede="Write songs the way Tom Waits did, in his two periods. Early (1973–80): the late-night piano ballad on Tin Pan Alley "
         "changes, the tune on tenor saxophone over a two-feel bass and brushes, a muted trumpet answering, strings at the bridge and rubato at every "
         "phrase's end; and the nighthawk blues, a tenor saxophone talking in syllables over a walking bass. Late (1983–2011): "
         "the junkyard stomp of brake drums, anvil and marimba with the tune hollered on trumpet; the cabaret waltz or tango after "
         "Kurt Weill, with oom-pah tuba and a lament in the bass; the sideshow march for a street band; the parlor ballad on a "
         "tired upright and a pump organ. Every song, melody and solo is written by rule from the seed and the titles are made "
         "up; nothing is taken from his records.",
    canvas="Early, a wet street under a streetlight with the title in neon; late, a junkyard under a bare bulb, each object shaking when struck",
    about="Recorded instruments throughout: grand and upright pianos, double bass, tuba, trombone, trumpets, saxophone, clarinets, "
          "strings, organ, marimba, glockenspiel, guitar, drums and a junkyard of struck metal and wood. There are no synthetic voices: the horns and strings carry "
          "the songs' melodies, and the voice recorder puts your own voice through a gravel, bullet-mic or 78 rpm treatment.",
    credits="Recordings: VSCO 2 CE tenor trombone, tuba, trumpet and upright piano (Versilian Studios, CC0); VCSL brake drums, anvil, "
            "cowbells, ratchet, slapstick, woodblock, cymbals, tambourine, bass drum, rope snare, tenor sax and percussion (CC0); "
            "Salamander Grand Piano (Alexander Holm, CC BY 3.0); Karoryfer Meatbass and guitars (CC0); Virtuosity Drums (CC0); "
            "University of Iowa bass clarinet; VSCO 2 strings (CC0). Tom Waits's records are "
            "not sampled or quoted.")


PROC_PAGES["algohorse"] = dict(
    title="AlgoHorse", script="horse", pre=["jazz"], labs=["jazz", "horse"],
    recorder=dict(modes=[("radio", "AM radio"), ("fuzz", "Fuzz mic"), ("double", "Whisper double"), ("slowed", "Slowed tape"), ("plain", "Plain")], grit="a hush|worn|blown out"),
    eyebrow="AlgoHorse · toy lullabies, fuzz and tape, after Sparklehorse",
    lede="Write songs the way Mark Linkous did as Sparklehorse, from the four-track records of 1995–99 to the wider ones of "
         "2001–10. Whispered lullabies in three or four on a toy piano, a finger-picked strumstick and a pump-organ drone, "
         "the melody sighing downward; short fuzz rockers on two or three power chords with a break of feedback; country "
         "waltzes on pedal steel; wide-screen ballads with piano and strings; and fragments of a music box heard through "
         "a worn tape between the songs. Major keys darkened by chords borrowed from the minor (the minor four, the flat "
         "seven). Every song, melody and riff is written by rule from the seed and the titles are made up; nothing is "
         "taken from his records.",
    canvas="A four-track cassette deck in a dark room: the reels turn and wobble with the tape, four meters show the four tracks, fireflies drift when the toys play",
    about="Recorded instruments only: a toy piano, glockenspiel and a toy box of shakers, wind chimes and a toy train whistle; "
          "a strumstick and a bowed psaltery; pump organ, upright and grand piano; pedal steel, clean and fuzz guitars; "
          "double and electric bass; drums; cello and violin. No synthetic voices: the melody is carried by the psaltery, "
          "steel, fuzz guitar or toy piano, and the voice recorder puts your own voice through AM radio, fuzz mic, whisper "
          "double or slowed tape. The Tape control puts a four-track cassette (wow, flutter, worn top, hiss) on the mix.",
    credits="Recordings: toy piano by Kurt James Werner (CCRMA, Stanford; CC BY 3.0); VCSL strumstick, bowed psaltery, small "
            "shaker, wind chimes and toy train whistle (Versilian Studios, CC0); Versilian Studios glockenspiel (CC0); VSCO 2 "
            "CE upright piano (CC0); Salamander Grand Piano (Alexander Holm, CC BY 3.0); VCSL Renaissance organ (CC0); "
            "Karoryfer Black And Green Guitars (CC0); FreePats Finger Bass YR (CC0); Virtuosity Drums (CC0); University of Iowa "
            "violin and cello. Sparklehorse's records are not sampled or quoted.")


PROC_PAGES["algofela"] = dict(
    title="AlgoFela", script="fela", pre=["jazz"], labs=["jazz", "fela"],
    recorder=dict(modes=[("chorus", "Chorus double"), ("radio", "AM radio"), ("double", "Whisper double"), ("plain", "Plain")], grit="light|full|crowded"),
    eyebrow="AlgoFela · Afrobeat, after Fela Anikulapo Kuti",
    lede="Build Afrobeat the way Fela Kuti and his bands did, from Koola Lobitos to Africa 70 and Egypt 80. The groove "
         "assembles part by part: drums with sixteenth-note hi-hat and a shifting kick, a bass ostinato, the tenor "
         "guitar's two muted notes going round, the rhythm guitar's chops, shekere, clips and congas, the electric piano. "
         "Every part repeats its own short cycle and they lock together over a one- or two-chord Dorian vamp. Then the "
         "horns: a riff theme in unison and octaves, stabs under long saxophone and keyboard solos, a break, call and "
         "response, the theme again and a hit to end. Every riff and solo is written by rule from the seed; nothing is "
         "taken from his records.",
    canvas="A club stage at night: each section of the band stands under its own light, brighter as it plays; a woven band of pattern across the top",
    about="Recorded instruments only: drums, electric bass, two electric guitars, hand percussion (congas, cabasa for the "
          "shekere, claves for the clips), electric piano, trumpet, tenor sax, trombone and bass clarinet (standing in "
          "for the baritone sax). No synthetic voices: the trumpet sings the calls and the horns answer; the voice "
          "recorder lets you be the lead or the chorus.",
    credits="Recordings: VSCO 2 CE trumpet and trombone (CC0); University of Iowa tenor sax and bass clarinet; jRhodes3d "
            "electric piano (CC0); Karoryfer Black And Green Guitars (CC0); FreePats bass (CC0); Virtuosity Drums (CC0); "
            "VCSL congas, bongos, agogo bells, claves, cabasa and cowbells (Versilian Studios, CC0). Fela Kuti's records "
            "are not sampled or quoted.")

PROC_PAGES["algokingsunny"] = dict(
    title="AlgoKingSunny", script="kingsunny", pre=["jazz"], labs=["jazz", "kingsunny"],
    recorder=dict(modes=[("dub", "Dub echo"), ("chorus", "Chorus double"), ("radio", "AM radio"), ("plain", "Plain")], grit="light|deep|endless"),
    eyebrow="AlgoKingSunny · jùjú, after King Sunny Adé",
    lede="Play jùjú the way King Sunny Adé's bands did, from the Green Spot Band of the late 1960s to the African Beats "
         "of the 1980s. A web of electric guitars, each with its own small part: a picked tenor-guitar ostinato from "
         "highlife and palm-wine guitar, an offbeat rhythm chop, a lead calling in long lines and answered in thirds, and "
         "in the later band a Hawaiian pedal steel sliding between them. The talking drum speaks in low, mid and high "
         "tones with glides, the way it imitates Yoruba, calling to the band and answering it. Songs in major keys on "
         "highlife changes run together as a medley, each in a new key, joined by talking-drum bridges, with a dub "
         "section of echo in the middle. Every line is written by rule from the seed; the titles are made up.",
    canvas="An indigo cloth of resist-dyed circles: each guitar part is a ring that pulses as it plays, and the talking drum's pitch is drawn along the bottom, gliding as it speaks",
    about="Recorded instruments only: electric guitars (tenor, rhythm and lead), pedal steel, a talking drum made from real "
          "frame-drum and bongo strokes whose pitch is bent as they sound (as the player squeezes the drum), electric "
          "bass, drums, hand percussion (agogo bells, cabasa for the shekere, congas) and vibraphone. No synthetic "
          "voices: the lead guitar and steel carry the calls; the voice recorder adds dub echo and a chorus double.",
    credits="Recordings: Karoryfer Black And Green Guitars (CC0); VCSL frame drums, bongos, congas, agogo bells, cabasa "
            "and cowbells (Versilian Studios, CC0); FreePats bass (CC0); Virtuosity Drums (CC0); Versilian Studios "
            "vibraphone (CC0). King Sunny Adé's records are not sampled or quoted.")


PROC_PAGES["algobeefheart"] = dict(
    title="AlgoBeefheart", script="beefheart", pre=["jazz"], labs=["jazz", "beefheart"],
    recorder=dict(modes=[("gravel", "Gravel"), ("bullet", "Bullet mic"), ("shellac", "78 rpm"), ("slowed", "Slowed tape"), ("plain", "Plain")], grit="growl|howl|roar"),
    eyebrow="AlgoBeefheart · knots, cut-ups and the bent blues, after Captain Beefheart",
    lede="Make music the way Captain Beefheart (Don Van Vliet) and his Magic Band did, from Safe as Milk to Doc at the "
         "Radar Station. Each instrument plays its own short phrase and repeats it, often in a cycle of a different length "
         "from the others (seven against nine against the bar's sixteen), so the parts slip against each other and meet "
         "only now and then. A piece is a handful of blocks, each in its own meter and often its own tempo, sewn together "
         "with no transitions, revisited out of order and sometimes cut off mid-bar. Underneath is the Delta blues: slide "
         "guitar, harmonica, boogie bass; bent by tritones, sevenths and minor ninths. The drums are composed like another "
         "melody, the marimba answers the guitars, and free saxophone and bass clarinet squall over the top. Every line is "
         "written by rule from the seed and the titles are made up; nothing is taken from his records.",
    canvas="A painter's canvas: every note lays down a gestural stroke in its instrument's colour that slowly sinks into the ground; on the right, each part's cycle turns as a ring of its own length, and the cut-up plan runs along the bottom",
    about="Recorded instruments only: two electric guitars (the lead bending with a slide), electric bass, drums, marimba, "
          "a Hohner blues harmonica, soprano and tenor sax, bass clarinet, and on Clear Spot trumpet and trombone. No "
          "synthetic voices: his voice is left out, and the voice recorder puts your own through a growl or a bullet mic.",
    credits="Recordings: Versilian Studios VCSL Hohner Special 20 harmonica and marimba (CC0); Karoryfer Black And Green "
            "Guitars (CC0); FreePats bass (CC0); Virtuosity Drums (CC0); University of Iowa Musical Instrument Samples "
            "(soprano and tenor saxophone, bass clarinet); VSCO 2 CE trumpet and trombone (CC0). Captain Beefheart's "
            "records are not sampled or quoted.")


PROC_PAGES["algovelvet"] = dict(
    title="AlgoVelvet", script="velvet", pre=["jazz"], labs=["jazz", "velvet"],
    recorder=dict(modes=[("plain", "Plain"), ("double", "Whisper double"), ("fuzz", "Fuzz mic"), ("slowed", "Slowed tape"), ("chorus", "Chorus double")], grit="light|loud|white heat"),
    eyebrow="AlgoVelvet · drones, pounders, noise and quiet, after the Velvet Underground",
    lede="Make songs the way the Velvet Underground did, from the banana album to Loaded. John Cale's viola, strung like a "
         "guitar and played through an amp, saws a drone of root and fifth under the song, as he had in La Monte Young's "
         "Theatre of Eternal Music; Lou Reed's \"ostrich\" guitar has every string tuned to one note. Two or three chords "
         "are hammered on every eighth by piano, guitar and bass, and the songs speed up as they go. Maureen Tucker plays "
         "standing, with mallets on the floor tom and bass drum and almost no cymbals. On White Light/White Heat everything "
         "goes through the fuzz and a jam rides three chords until it falls apart; the third album turns quiet and close; "
         "Loaded is rock and roll with a backbeat. Every line is written by rule from the seed and the titles are made up; "
         "nothing is taken from their records.",
    canvas="A wall of crinkled silver foil with a light show thrown on it: each part a pool of coloured light that swells as it plays, the drone a band of light that never goes out, a white strobe on the drums when the noise is up",
    about="Recorded instruments only: a viola (a recorded viola section, played as one droning instrument and driven through "
          "an amp model), two electric guitars, electric bass, drums played with the toms and bass drum, tambourine, piano, "
          "a chamber organ through the fuzz (standing in for Cale's Vox Continental) and glockenspiel (for the celesta). "
          "No synthetic voices: the sung line is played on guitar, viola or bells; the voice recorder is for your own "
          "voice, talk-sung or doubled.",
    credits="Recordings: VSCO 2 CE viola section and tambourine (Sam Gossner, Versilian Studios, CC0); Karoryfer Black And "
            "Green Guitars (CC0); FreePats bass (CC0); Virtuosity Drums (CC0); Salamander Grand Piano (Alexander Holm, CC BY "
            "3.0); Versilian Studios VCSL chamber organ and glockenspiel (CC0). The Velvet Underground's records are not "
            "sampled or quoted.")


PROC_PAGES["algobach"] = dict(
    title="AlgoBach", script="bach", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Church echo'], ['double', 'Whisper double']], grit="clean|room|nave"),
    eyebrow="AlgoBach · counterpoint, after Johann Sebastian Bach",
    lede="Make music the way Johann Sebastian Bach made it. In an invention a short subject in one hand is answered by the other an octave lower, spun down sequences of fifths, carried to the dominant and the relative key and home again. In a fugue three voices enter one by one with the same subject, each going on with a countersubject against the next, through episodes and middle entries to a pedal point and the final cadence. In a chorale a hymn tune is set in four parts, each voice moving as little as it can, with a pause at every line's end; in a prelude a single broken-chord figure carries a long chain of harmonies. Every subject and tune is written by rule from the seed.",
    canvas="A score being written on parchment: one staff per voice, notes appearing as they sound and drifting left, bar lines and the sections along the bottom",
    about="Recorded instruments only: a Flemish harpsichord, a pipe organ, or a small baroque band of violin, flute, oboe, viola, bassoon and cello.",
    credits="Recordings: Versilian Studios VCSL Flemish harpsichord (CC0); VSCO 2 CE oboe and bassoon (Sam Gossner, CC0); pipe organ, violin, flute and cello as on the other algo tabs. Bach's music is not quoted.",
)

PROC_PAGES["algobartok"] = dict(
    title="AlgoBartók", script="bartok", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['radio', 'Field recording'], ['double', 'Whisper double'], ['dub', 'Night echo']], grit="clean|field|night"),
    eyebrow="AlgoBartók · folk music and night sounds, after Béla Bartók",
    lede="Make music the way Béla Bartók heard it, in folk song and in the night. Night music holds a cluster of close notes in the high strings at the edge of hearing; out of it come little calls (trills, chirps, flecks of bells, a pizzicato tick) and, in the middle, a lonely chant. The folk dance limps in 2+2+3 over a drone of open fifths, a fiddle tune in the folk modes (Lydian, Dorian, the 'acoustic' scale with its raised fourth and flat seventh) full of grace notes, the piano struck like a drum, faster and faster. The mirror canon answers a tune a bar later with itself upside down, building to a climax placed at the golden section. Everything is written by rule from the seed.",
    canvas="A score on stone-grey paper: the tune, its mirror, the night sounds and the drone",
    about="Recorded instruments only: solo violin, violin and cello sections, violas, double bass, pizzicato, piano, glockenspiel, flute, clarinet and timpani.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, pizzicato; Salamander Grand Piano (CC BY 3.0); violin, viola, glockenspiel, flute, clarinet and timpani as on the other algo tabs. Bartók's music is not quoted.",
)

PROC_PAGES["algobeethoven"] = dict(
    title="AlgoBeethoven", script="beethoven", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Hall echo'], ['shellac', '78 rpm']], grit="clean|hall|storm"),
    eyebrow="AlgoBeethoven · music from a motif, after Ludwig van Beethoven",
    lede="Make music the way Ludwig van Beethoven built it: from a motif of three to five notes. In the symphony the whole orchestra hurls it and holds it on a fermata, passes it from violins to violas to cellos as it piles into a crescendo, lets a horn call open a lyrical second theme, then cuts the motif down to its last two notes and drives them up a sequence over diminished sevenths, drops to a sudden hush and builds again, before a coda that hammers the tonic chord. The piano sonata opens with slow, heavy dotted chords and breaks into an Allegro over a rumbling octave tremolo; the Adagio is a string hymn, varied in eighths, then sixteenths over pizzicato. Every motif is written by rule from the seed.",
    canvas="A score being written on grey paper: the motif and themes, the winds and chords, the inner strings and the bass with timpani",
    about="Recorded instruments only: violin and cello sections, violas, double basses, oboe, clarinet, French horn, trumpet, timpani and piano.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, oboe, French horn, pizzicato; Salamander Grand Piano (CC BY 3.0); clarinet, trumpet, timpani and viola as on the other algo tabs. Beethoven's music is not quoted.",
)

PROC_PAGES["algochopin"] = dict(
    title="AlgoChopin", script="chopin", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Salon echo'], ['shellac', '78 rpm']], grit="clean|salon|night"),
    eyebrow="AlgoChopin · the piano, after Frédéric Chopin",
    lede="Make piano music the way Frédéric Chopin wrote it. In a nocturne the left hand rolls wide arpeggios across two octaves under a singing right-hand line in the bel canto style, more ornamented each time it returns (turns, leaning appoggiaturas, a cascade of fast notes squeezed into one beat), the time breathing with rubato, an agitated middle section, a quiet coda over a held bass. A waltz swings oom-pah-pah under a lilting tune; a mazurka throws its accent onto the second or third beat, with a dotted lilt, the folk sharpened fourth and a drone of open fifths; a prelude holds one idea, a tolling repeated note under slow chords. Every tune is written by rule from the seed.",
    canvas="A score written in gold and pale blue on a night-blue page: the right hand, the tolling note and the left hand",
    about="Recorded instruments only: a concert grand piano (or an upright, if you prefer).",
    credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0). Chopin's music is not quoted.",
)

PROC_PAGES["algodebussy"] = dict(
    title="AlgoDebussy", script="debussy", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['dub', 'Long echo'], ['chorus', 'Chorus double'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="clear|mist|haze"),
    eyebrow="AlgoDebussy · harmony as colour, after Claude Debussy",
    lede="Make music the way Claude Debussy made it, with chords as colours rather than steps toward a cadence. In the piano prelude whole ninth and seventh chords slide in parallel over a pedal note held in the bass, a pentatonic tune sings in octaves above, the middle section dissolves into the whole-tone scale (augmented chords and runs with no pull toward any key), and the opening returns and fades. The arabesque sets harp arpeggios drifting by thirds under a flute; the faun begins with a flute alone in free time and opens into muted strings, harp glissandi and a horn's answer. Every chord path and tune is written by rule from the seed.",
    canvas="A score drifting over pale water: melody, colour and pedal staves, soft bands of colour moving behind them",
    about="Recorded instruments only: piano, concert harp, flute, oboe, French horn, violin and cello sections and violas.",
    credits="Recordings: Salamander Grand Piano (CC BY 3.0); Versilian Studios VCSL (CC0) concert harp; VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, oboe, French horn; flute and viola as on the other algo tabs. Debussy's music is not quoted.",
)

PROC_PAGES["algomozart"] = dict(
    title="AlgoMozart", script="mozart", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['double', 'Whisper double'], ['dub', 'Hall echo']], grit="clean|room|hall"),
    eyebrow="AlgoMozart · the classical style, after Wolfgang Amadeus Mozart",
    lede="Make music the way Wolfgang Amadeus Mozart made it. A piano sonata movement in sonata form: a first theme in balanced phrases (a four-bar question ending on the dominant, a four-bar answer that begins the same way and closes on the tonic) over an Alberti bass, a transition of running scales, a gentler second theme in the dominant, closing cadences, a development that tosses the first theme through minor keys, and the recapitulation with everything home. A serenade puts the tune in the violins over murmuring violas; a minuet and trio is a courtly dance in three with a trio for oboe, bassoon and horns. Every theme is written by rule from the seed.",
    canvas="A score being written on cream paper: melody, winds, inner parts and bass, the sonata's sections along the bottom",
    about="Recorded instruments only: piano; violin and cello sections, violas and double bass; flute, oboe, bassoon and French horn.",
    credits="Recordings: Salamander Grand Piano (Alexander Holm, CC BY 3.0); VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, oboe, bassoon, French horn; viola and flute as on the other algo tabs. Mozart's music is not quoted.",
)

PROC_PAGES["algopart"] = dict(
    title="AlgoPärt", script="part", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['dub', 'Long echo'], ['slowed', 'Slowed tape'], ['chorus', 'Chorus double'], ['plain', 'Plain']], grit="still|stone|bell"),
    eyebrow="AlgoPärt · tintinnabuli, after Arvo Pärt",
    lede="Make music the way Arvo Pärt has since 1976, in the style he calls tintinnabuli ('little bells'): two kinds of voice bound together, a melodic voice that moves by step through the scale and a triad voice that only plays the notes of the tonic chord, the one nearest the melody note above or below. Phrases grow by one note at a time out of silence and back into it. In the mensuration canon five string layers play the same falling scale pattern, each at half the speed of the one above and an octave lower, a bell tolling in threes; the piece ends when the slowest arrives. In Mirrors a violin steps outward from a central note over a piano rising through the triad. Everything is written by rule from the seed.",
    canvas="A dark page with white ink: the melodic voice, the triad voice, the slower layers, the bell",
    about="Recorded instruments only: piano, solo violin, violin and cello sections, violas, double bass and hand chimes.",
    credits="Recordings: Salamander Grand Piano (CC BY 3.0); VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass; Versilian Studios VCSL (CC0) hand chimes; violin and viola as on the other algo tabs. Pärt's music is not quoted.",
)

PROC_PAGES["algosatie"] = dict(
    title="AlgoSatie", script="satie", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['slowed', 'Slowed tape'], ['radio', 'Radio'], ['double', 'Whisper double']], grit="clean|room|café"),
    eyebrow="AlgoSatie · plain, still music, after Erik Satie",
    lede="Make music the way Erik Satie made it: plain and still. In a gymnopédie the left hand swings, in a slow three, between a low bass note and a soft seventh chord, two chords rocking back and forth, while a long modal tune falls gently above and never quite resolves. A gnossienne has no bar lines: one harmony held a long while, a winding tune with an augmented second, its sections marked with the kind of odd instructions Satie wrote to his players. Furniture music (musique d'ameublement) was meant to be half heard, like the wallpaper: a short loop played again and again without change. Choose piano, or the orchestral colours Debussy gave two of the Gymnopédies. Every tune is written by rule from the seed.",
    canvas="A plain score in black ink on white: tune, chords and bass, and nothing else",
    about="Recorded instruments only: piano; or concert harp, flute, oboe, clarinet, violins and pizzicato.",
    credits="Recordings: Salamander Grand Piano (CC BY 3.0); Versilian Studios VCSL (CC0) concert harp; VSCO 2 CE (Sam Gossner, CC0) oboe, violin section and pizzicato; flute and clarinet as on the other algo tabs. Satie's music is not quoted (the section markings are in his manner).",
)

PROC_PAGES["algostravinsky"] = dict(
    title="AlgoStravinsky", script="stravinsky", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['radio', 'Radio'], ['fuzz', 'Fuzz mic'], ['dub', 'Hall echo']], grit="clean|hall|ritual"),
    eyebrow="AlgoStravinsky · rhythm and colour, after Igor Stravinsky",
    lede="Make music the way Igor Stravinsky made it, from rhythm and colour. The Rite opens with a bassoon alone at the top of its range, singing a modal folk-like tune as other winds enter one by one with their own lines; then a stamping chord in two keys at once is hammered in even eighths with its accents thrown irregularly by the horns and timpani; then a dance in constantly changing meters, the whole orchestra stabbing. Magic murmurs in the octatonic scale (alternating half and whole steps) beneath harp shimmer, opens into a broad horn tune and ends in a stretched hymn. The neoclassical suite is baroque-style music played dry and staccato with wrong notes on purpose. Everything is written by rule from the seed.",
    canvas="A score in red and black: tunes, accents and colour, strings, and the bass with drums",
    about="Recorded instruments only: bassoon, clarinet, oboe, flute, French horn, trumpet, trombone, strings, harp, timpani and orchestral bass drum.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) bassoon, oboe, French horn, violin and cello sections, contrabass, pizzicato; Versilian Studios VCSL (CC0) concert harp; clarinet, flute, trumpet, trombone, timpani and percussion as on the other algo tabs. Stravinsky's music is not quoted.",
)

PROC_PAGES["algovivaldi"] = dict(
    title="AlgoVivaldi", script="vivaldi", pre=["jazz", "classic"], labs=["jazz", "classic"],
    recorder=dict(modes=[['plain', 'Plain'], ['chorus', 'Chorus double'], ['dub', 'Church echo'], ['double', 'Whisper double']], grit="clean|room|nave"),
    eyebrow="AlgoVivaldi · the concerto, after Antonio Vivaldi",
    lede="Make concertos the way Antonio Vivaldi made them. In an Allegro the full band states a ritornello (hammered repeated notes, a rising arpeggio, a running scale, the bass drumming eighths) and the soloist answers with virtuoso figuration over a chain of falling fifths that carries the music to a new key; the ritornello returns there in fragments, and so on round the related keys until it closes the movement whole. A Largo gives the soloist a singing, ornamented line over pizzicato strings; a Storm sets tremolo strings against racing scales. Choose the soloist: violin, flute, oboe, bassoon or cello. Every theme is written by rule from the seed.",
    canvas="A score being written on old paper: the soloist, two violin parts, violas and the bass with continuo on their own staves",
    about="Recorded instruments only: a solo violin, flute, oboe, bassoon or cello; violin and cello sections, violas, double bass, pizzicato violins and a Flemish harpsichord continuo.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, pizzicato, oboe, bassoon; Versilian Studios VCSL (CC0) Flemish harpsichord; violin, viola, flute and cello as on the other algo tabs. Vivaldi's music is not quoted.",
)

PROC_PAGES["algomingus"] = dict(
    title="AlgoMingus", script="mingus", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['bullet', 'Bullet mic'], ['shellac', '78 rpm'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a holler|a shout|a sermon"),
    eyebrow="AlgoMingus · the Jazz Workshop, after Charles Mingus",
    lede="Make music the way Charles Mingus made it in his Jazz Workshop: the band learned the parts by ear, so the trumpet, tenor saxophone and trombone play loose lines that overlap and drift off the beat against each other; then everyone improvises at once, as in New Orleans and the Holiness churches he heard as a boy. The bass leads from the bottom, walking hard, then stepping out alone. Tempos move: a section speeds up into a shout chorus, then drops to half time. Choose a gospel shout with trombone and sax calling and answering over hand claps, a slow minor blues elegy for tenor, or a fight song that opens with the bass alone.",
    canvas="Warm brown paper and brass inks: trumpet, tenor, trombone, piano, bass and drums",
    about="Recorded instruments only: double bass, piano, tenor saxophone, trombone, trumpet, drums and hand claps.",
    credits="Instruments as on the other algo tabs (Salamander Grand Piano, CC BY 3.0; the jazz and street-band horns, upright bass and drums). Mingus's compositions are not quoted.",
)

PROC_PAGES["algopenderecki"] = dict(
    title="AlgoPenderecki", script="penderecki", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Hall echo'], ['slowed', 'Slowed tape'], ['plain', 'Plain'], ['radio', 'Radio']], grit="breath|a cry|a siren"),
    eyebrow="AlgoPenderecki · sound masses, after Krzysztof Penderecki",
    lede="Make music the way Krzysztof Penderecki made it around 1960, when he treated the string orchestra as a source of sound rather than melody: clusters filling every semitone in a band that widens and narrows, glissandi that slide the whole mass up or down, the highest note each instrument can reach, a field of single pizzicato notes scattered over the whole range, long silences and blocks that stop dead. Or the dark, slow chromatic harmony of his later works for strings and voices. Choose sound masses, pointillist, or a late lament; the cluster width sets how many neighbouring semitones the strings fill.",
    canvas="A dark page with pale ink: violins, cellos, basses, pizzicato, voices and percussion",
    about="Recorded instruments only: violin, cello and double-bass sections, pizzicato, choir, tam-tam and orchestral percussion.",
    credits="Recordings: VSCO 2 CE (Sam Gossner, CC0) violin and cello sections, contrabass, pizzicato; choir and percussion as on the other algo tabs. Penderecki's scores are not quoted.",
)

PROC_PAGES["algoneilyoung"] = dict(
    title="AlgoNeilYoung", script="neilyoung", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['double', 'Whisper double'], ['radio', 'AM radio'], ['fuzz', 'Fuzz mic']], grit="high and lonesome|ragged|feedback"),
    eyebrow="AlgoNeilYoung · harvest and horse, after Neil Young",
    lede="Make music the way Neil Young makes it, in his two moods. Country-folk: an acoustic guitar strummed in open chords, a harmonica on a neck rack answering the voice between lines, a pedal steel sighing in the gaps, brushed drums, three or four chords and a high, plaintive melody. Crazy Horse: a slow, heavy stomp, two distorted guitars, bass and drums that barely change, then a long solo of very few notes, bent, held and repeated, getting louder rather than faster, ending in feedback. Or a hymn-like piano ballad. A violin stands in for the voice; sing over it with the recorder.",
    canvas="Prairie paper and rust ink: voice and solo, harmonica and steel, guitars and piano, bass, drums",
    about="Recorded instruments only: steel-string acoustic and distorted electric guitars, electric guitars, harmonica, pedal steel, piano, bass, drums, violin.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception) and distorted electric guitar (CC0); harmonica (Hohner Special 20) as on AlgoBeefheart; guitars, bass, drums, electric piano and organ as on the other algo tabs. Neil Young's songs are not quoted.",
)

PROC_PAGES["algocan"] = dict(
    title="AlgoCan", script="can", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Tape echo'], ['slowed', 'Slowed tape'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a chant|a murmur|Damo"),
    eyebrow="AlgoCan · krautrock, after Can",
    lede="Make music the way Can made it in Cologne: one groove, played for a long time. Jaki Liebezeit's drums lock into a tight, repeating funk loop, a machine with a human pulse; Holger Czukay's bass stays on one or two notes; Michael Karoli's guitar plays spidery fragments; Irmin Schmidt's organ stabs and drones. Parts come in one at a time and drop out again. Czukay edited the band's long jams on tape, so a section can be cut off mid-bar and spliced straight into the next. Choose a groove, a floating piece of cymbal shimmer and held organ, or a frenzied jam over a pounding motorik beat.",
    canvas="Brown and amber, like a 1971 sleeve: guitar, keys, bass and drums",
    about="Recorded instruments: drums, electric bass, electric guitars, organ and electric piano.",
    credits="Guitars, bass, drums, electric piano and organ as on the other algo tabs. Can's recordings are not quoted.",
)

PROC_PAGES["algotelevision"] = dict(
    title="AlgoTelevision", script="television", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['plain', 'Plain'], ['radio', 'Radio'], ['double', 'Whisper double'], ['bullet', 'Bullet mic']], grit="nervous|strained|Verlaine"),
    eyebrow="AlgoTelevision · twin guitars, after Television",
    lede="Make music the way Tom Verlaine and Richard Lloyd made it at CBGB in New York: two clean, trebly guitars that interlock, each playing alternate notes of one figure, so the riff exists only between them; clipped chords on the off-beat; a melodic bass; drums that drive. Then the long solo: over a two-chord vamp, a lead line that climbs, repeats notes in faster and faster rhythms and keeps rising toward a peak before falling back into the song. Choose an epic, a song or a fast punk song; the solo control sets how high and hard it climbs.",
    canvas="Black and white, like the Marquee Moon photograph: Verlaine, Lloyd, bass, drums",
    about="Recorded instruments: electric guitars, electric bass and drums.",
    credits="Guitars, bass, drums, electric piano and organ as on the other algo tabs. Television's songs are not quoted.",
)

PROC_PAGES["algotalkingheads"] = dict(
    title="AlgoTalkingHeads", script="talkingheads", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['double', 'Whisper double'], ['radio', 'Radio'], ['bullet', 'Bullet mic'], ['plain', 'Plain']], grit="jittery|preaching|a big suit"),
    eyebrow="AlgoTalkingHeads · remain in light, after Talking Heads",
    lede="Make music the way Talking Heads made it, above all on Remain in Light, where they learned from Fela Kuti's Afrobeat: one chord for the whole song, and the band as a machine of small parts. Each guitar takes a few cells of a sixteenth-note grid, so the parts interlock; congas fill the gaps; the bass locks to the kick; the song changes by parts entering and leaving, with chants, call-and-response and horns. Or an early nervous song on a clipped bass riff, or synth-funk with a bright hook over a disco beat. A muted trumpet stands in for the voice.",
    canvas="Bold primary colours on white: voices, guitars and horns, congas, bass, drums",
    about="Recorded instruments: electric guitars, bass, drums, congas and hand percussion, muted trumpet, trumpet, choir; a modelled lead synth for the synth-funk hook.",
    credits="Guitars, bass, drums, electric piano and organ as on the other algo tabs; congas and hand percussion as on AlgoFela. Talking Heads' songs are not quoted.",
)

PROC_PAGES["algorem"] = dict(
    title="AlgoREM", script="rem", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['double', 'Whisper double'], ['radio', 'College radio'], ['plain', 'Plain'], ['chorus', 'Chorus double']], grit="mumbled|plaintive|Stipe"),
    eyebrow="AlgoREM · jangle, after R.E.M.",
    lede="Make music the way R.E.M. made it in Athens, Georgia: Peter Buck's Rickenbacker picked through open chords in steady eighths, the top strings ringing over the changes, never a strummed wall; Mike Mills's bass as a second melody moving against the guitar; Bill Berry's straight, driving drums; a mumbled melody high above, answered by a harmony in the chorus. Choose an early jangle song, a minor-key mandolin song with strings (an acoustic guitar picks the mandolin's part), or a louder anthem. A violin stands in for the voice and a viola for the harmony.",
    canvas="Kudzu green and clay red on cream: voice, harmony, guitars, strings, bass, drums",
    about="Recorded instruments: electric guitars, steel-string acoustic, bass, drums, violin section, violin and viola.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception); VSCO 2 CE violin section; guitars, bass, drums, electric piano and organ as on the other algo tabs. R.E.M.'s songs are not quoted.",
)

PROC_PAGES["algosmiths"] = dict(
    title="AlgoSmiths", script="smiths", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['chorus', 'Chorus double'], ['plain', 'Plain'], ['radio', 'Radio'], ['double', 'Whisper double']], grit="a croon|a sigh|Morrissey"),
    eyebrow="AlgoSmiths · jangle and croon, after the Smiths",
    lede="Make music the way the Smiths made it in Manchester: Johnny Marr's guitar picks chords one string at a time with the open strings ringing (added ninths, suspended notes), several guitar parts layered into one shimmering pattern instead of a solo, an acoustic strummed underneath; Andy Rourke's bass runs busily between the chord tones; a long, crooned melody floats over the bar lines, higher and slower than the band. Choose a jangle song, a ballad with strings, or a fast rockabilly shuffle. A cello stands in for the voice.",
    canvas="Duotone teal, like a sleeve photograph: voice, guitars, acoustic and strings, bass, drums",
    about="Recorded instruments: electric guitars, steel-string acoustic, bass, drums, violin and cello sections.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception); VSCO 2 CE violin and cello sections; guitars, bass, drums, electric piano and organ as on the other algo tabs. The Smiths' songs are not quoted.",
)

PROC_PAGES["algoradiohead"] = dict(
    title="AlgoRadiohead", script="radiohead", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Tape echo'], ['slowed', 'Slowed tape'], ['double', 'Whisper double'], ['plain', 'Plain']], grit="falsetto|fragile|paranoid"),
    eyebrow="AlgoRadiohead · from The Bends to In Rainbows",
    lede="Make music the way Radiohead make it: guitars that pick through chords instead of strumming, keeping one top note while the harmony moves underneath; major-key songs that turn to chords borrowed from the minor; a quiet verse that bursts into distorted guitar. Then the electronic records made by a rock band: a drum machine in 5/4, pads and electric piano, a melody sung through an ondes Martenot (a gliding lead synth here), strings rubbing in clusters; and two guitars picking against each other in 7/4. A violin stands in for the voice.",
    canvas="Midnight blue with a red-orange accent: voice, guitars, keys and strings, bass, drums",
    about="Recorded instruments: electric, acoustic and distorted guitars, bass, drums, violin section and violin, electric piano; modelled drum machine, pad and ondes-like lead for the electronic pieces.",
    credits="FreePats (freepats.zenvoid.org): steel-string acoustic guitar (GPL with the FreePats sample exception) and distorted electric guitar (CC0); VSCO 2 CE violin section; guitars, bass, drums, electric piano and organ as on the other algo tabs. Radiohead's songs are not quoted.",
)

PROC_PAGES["algopixies"] = dict(
    title="AlgoPixies", script="pixies", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['fuzz', 'Fuzz mic'], ['bullet', 'Bullet mic'], ['radio', 'Radio'], ['plain', 'Plain']], grit="a yelp|a scream|Black Francis"),
    eyebrow="AlgoPixies · loud-quiet-loud, after the Pixies",
    lede="Make music the way the Pixies made it in Boston: loud-quiet-loud. A verse with only Kim Deal's simple, melodic bass hook, a clean guitar and a light beat; then the chorus hits with distorted guitars, crash cymbals and a scream; then back down. Joey Santiago's lead plays surf-style single notes, tremolo picking and bends; the chords jump by odd steps (I to the flat II, I to the flat VI) instead of the usual ones. Choose a surf-punk song, a fast screamer or a slow hanging song. A muted trumpet stands in for the voice.",
    canvas="Sepia and red, like a 4AD sleeve: voice and lead, guitars, bass, drums",
    about="Recorded instruments: distorted electric guitar, electric guitars, bass, drums, muted trumpet.",
    credits="FreePats (freepats.zenvoid.org): distorted electric guitar (CC0); guitars, bass, drums, electric piano and organ as on the other algo tabs. The Pixies' songs are not quoted.",
)

PROC_PAGES["algoautechre"] = dict(
    title="AlgoAutechre", script="autechre", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['dub', 'Tape echo'], ['radio', 'Radio'], ['slowed', 'Slowed tape'], ['plain', 'Plain']], grit="processed|granular|glitched"),
    eyebrow="AlgoAutechre · generative rhythm, after Autechre",
    lede="Make music the way Autechre make it: as a system. Each drum voice is a Euclidean pattern, a number of hits spread as evenly as possible over a number of steps, and each voice has its own length, so they drift against each other and the bar never quite repeats; every few bars one voice gains or loses a hit or rotates. In the later pieces the timing slips off the grid by small, growing amounts. Cold chords in stacked fourths and clusters on a pad, a pinging sequencer, a bass that answers the kick. Choose warm and early, mutating, or fractured and slow.",
    canvas="Black with orange and steel inks: sequencer, pad, bass, machines",
    about="Modelled electronic instruments, as Autechre's are: drum machine, pad, sequencer and bass synth.",
    credits="All voices are synthesised in the browser. Autechre's recordings are not quoted.",
)

PROC_PAGES["algoaphex"] = dict(
    title="AlgoAphex", script="aphex", pre=["jazz", "classic", "rock"], labs=["jazz", "classic", "rock"],
    recorder=dict(modes=[['slowed', 'Slowed tape'], ['dub', 'Tape echo'], ['radio', 'Radio'], ['plain', 'Plain']], grit="childlike|warped|a grin"),
    eyebrow="AlgoAphex · ambient and drill, after Aphex Twin",
    lede="Make music the way Richard D. James makes it as Aphex Twin. Ambient works: warm, detuned pads and a soft, childlike melody over a gentle machine beat. Drill'n'bass: a breakbeat cut into tiny slices and re-sequenced every bar, snare rolls that speed up into buzzes, under a calm, sad melody that ignores the chaos. Or a Drukqs-style piano piece: slow, rippling minor arpeggios, the tempo drifting. The chop control sets how much of each bar is cut up.",
    canvas="Black with violet and cyan: melody, pads and piano, bass, beats",
    about="Modelled electronic instruments (drum machine, pads, synths) for the electronic pieces; the recorded grand piano for the piano pieces.",
    credits="Salamander Grand Piano (CC BY 3.0); synths and drums synthesised in the browser. Aphex Twin's recordings are not quoted.",
)

@bp.route("/<any(algoriley, algoreich, algokraft, algomiles, algocoltrane, algoeno, algohead, algowaits, algohorse, algofela, algokingsunny, algobeefheart, algovelvet, algobach, algobartok, algobeethoven, algochopin, algodebussy, algomozart, algopart, algosatie, algostravinsky, algovivaldi, algomingus, algopenderecki, algoneilyoung, algocan, algotelevision, algotalkingheads, algorem, algosmiths, algoradiohead, algopixies, algoautechre, algoaphex, mixstroll):name>")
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
