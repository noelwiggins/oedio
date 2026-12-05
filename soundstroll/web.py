"""Soundstroll (soundstroll.com): pick an artist from the library, play their ideas in a pachinko cabinet, mash them up
in the Studio. Served by the Oedio app: on the Railway URL under /soundstroll, and on soundstroll.com at the root
(HostRouter rewrites the path, so the same routes answer both)."""
from datetime import datetime
from flask import Blueprint, abort, jsonify, render_template, request

from darwin.web import PROC_PAGES, asset
from .catalog import ARTISTS, BY_SLUG

bp = Blueprint("soundstroll", __name__, url_prefix="/soundstroll")
HOSTS = {"soundstroll.com", "www.soundstroll.com"}


class HostRouter:
    """WSGI middleware: a request for soundstroll.com/x is answered as /soundstroll/x (static files stay where they are)."""
    def __init__(self, app):
        self.app = app

    def __call__(self, environ, start_response):
        host = (environ.get("HTTP_X_FORWARDED_HOST") or environ.get("HTTP_HOST") or "").split(":")[0].lower()
        if host in HOSTS:
            environ["soundstroll.host"] = True
            path = environ.get("PATH_INFO", "/")
            if not (path.startswith("/static/") or path.startswith("/soundstroll")):
                environ["PATH_INFO"] = "/soundstroll" + (path if path != "/" else "/")
        return self.app(environ, start_response)


def u(path="/"):
    """A link inside Soundstroll, right for whichever address the page was reached by."""
    return path if request.environ.get("soundstroll.host") else "/soundstroll" + path


@bp.context_processor
def _ctx():
    return {"u": u, "asset": asset, "year": datetime.now().year, "artists": ARTISTS, "catalog": [_public(a) for a in ARTISTS]}


@bp.after_request
def _headers(resp):
    if not request.environ.get("soundstroll.host"):
        resp.headers["X-Robots-Tag"] = "noindex, nofollow"     # the copy under /soundstroll on the Oedio address
    return resp


def _public(a):
    keep = ("slug", "name", "years", "country", "genres", "moods", "techniques", "instruments", "color", "blurb")
    return {k: a[k] for k in keep}


@bp.route("/")
def home():
    return render_template("soundstroll/home.html", page_id="home")


@bp.route("/artists")
def library():
    return render_template("soundstroll/library.html", page_id="library", q=request.args.get("q", ""))


@bp.route("/api/artists.json")
def api_artists():
    return jsonify([_public(a) for a in ARTISTS])


@bp.route("/play/<slug>")
def play(slug):
    a = BY_SLUG.get(slug) or abort(404)
    page = None if a["engine"] == "glass" else PROC_PAGES[a["engine"]]
    i = ARTISTS.index(a)
    return render_template("soundstroll/stage.html", page_id="play", artist=a, page=page, glass=page is None,
                           prev=ARTISTS[i - 1], next=ARTISTS[(i + 1) % len(ARTISTS)])


@bp.route("/studio")
def studio():
    return render_template("soundstroll/stage.html", page_id="studio", artist=None, page=PROC_PAGES["mixstroll"], glass=False,
                           studio=True)
