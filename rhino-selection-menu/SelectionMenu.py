"""
SelectionMenu.py  -  Rhino 7 (Windows / Mac), IronPython 2.7 + Eto

Shows a small window with commands (ExtrudeSrf, Scale2D, ...) next to the
cursor whenever objects are selected. The buttons depend on what is selected
(surface, polysurface, curve, mesh, SubD).

The command is a toggle: run it once -> ON, run it again -> OFF.

The file is kept pure ASCII on purpose, in case _-RunPythonScript reads it
with a different encoding than the editor does. Greek labels are written as
backslash-u escapes.

    _-RunPythonScript "C:\\path\\to\\SelectionMenu.py"
"""
import Rhino
# First thing the file does, so the command line shows the script was
# actually read (a wrong path fails without any message).
Rhino.RhinoApp.WriteLine("SelectionMenu: loading version 8")
try:
    import scriptcontext as sc
    import Eto.Forms as forms
    import Eto.Drawing as drawing
    from Rhino.Geometry import Brep, Extrusion, Curve, Mesh
except Exception:
    import traceback
    Rhino.RhinoApp.WriteLine("SelectionMenu: import error:\n" + traceback.format_exc())
    raise

try:
    from Rhino.Geometry import SubD
except ImportError:
    SubD = None


# ================================ SETTINGS ================================

# Buttons per row.
COLUMNS = 3

# Show the window ONLY while this key is held during selection:
# None (always), "shift", "ctrl" or "alt".
REQUIRE_MODIFIER = None

# Selection commands (SelAll, SelCrv, SelLast, Invert, ...) that may open the
# menu. Selections made inside any other command are ignored, so the window
# does not pop up while picking objects for e.g. Move.
ALLOWED_COMMAND_PREFIXES = ("Sel", "Invert")

# The menu. Each section: (type, title, [(button text, macro), ...])
# Types: "surface", "polysurface", "curve", "mesh", "subd", "common".
# "common" is always shown. A macro is what you would type on the command
# line ("_" prefix so it works in every Rhino language). Titles may be plain
# English text, e.g. "Surface".
MENU = [
    ("surface", u"\u0395\u03c0\u03b9\u03c6\u03ac\u03bd\u03b5\u03b9\u03b1", [  # Surface
        ("ExtrudeSrf", "_ExtrudeSrf"),
        ("OffsetSrf", "_OffsetSrf"),
        ("Flip", "_Flip"),
        ("Rebuild", "_Rebuild"),
        ("Split", "_Split"),
        ("Trim", "_Trim"),
        ("Join", "_Join"),
        ("DupBorder", "_DupBorder"),
        ("ExtractIsocurve", "_ExtractIsocurve"),
    ]),
    ("polysurface", u"\u03a0\u03bf\u03bb\u03c5\u03b5\u03c0\u03b9\u03c6\u03ac\u03bd\u03b5\u03b9\u03b1 / \u03a3\u03c4\u03b5\u03c1\u03b5\u03cc", [  # Polysurface / Solid
        ("ExtrudeSrf", "_ExtrudeSrf"),
        ("Cap", "_Cap"),
        ("FilletEdge", "_FilletEdge"),
        ("Shell", "_Shell"),
        ("BooleanUnion", "_BooleanUnion"),
        ("BooleanDifference", "_BooleanDifference"),
        ("BooleanSplit", "_BooleanSplit"),
        ("Explode", "_Explode"),
        ("DupEdge", "_DupEdge"),
    ]),
    ("curve", u"\u039a\u03b1\u03bc\u03c0\u03cd\u03bb\u03b7", [  # Curve
        ("ExtrudeCrv", "_ExtrudeCrv"),
        ("Offset", "_Offset"),
        ("Revolve", "_Revolve"),
        ("Loft", "_Loft"),
        ("Sweep1", "_Sweep1"),
        ("Sweep2", "_Sweep2"),
        ("PlanarSrf", "_PlanarSrf"),
        ("Pipe", "_Pipe"),
        ("Join", "_Join"),
        ("Explode", "_Explode"),
        ("Rebuild", "_Rebuild"),
        ("FilletCorners", "_FilletCorners"),
        ("Project", "_Project"),
        ("CurveBoolean", "_CurveBoolean"),
    ]),
    ("mesh", u"Mesh", [
        ("MeshToNURB", "_MeshToNURB"),
        ("ReduceMesh", "_ReduceMesh"),
        ("QuadRemesh", "_QuadRemesh"),
        ("Weld", "_Weld"),
        ("Unweld", "_Unweld"),
        ("FillMeshHoles", "_FillMeshHoles"),
        ("MeshBooleanUnion", "_MeshBooleanUnion"),
    ]),
    ("subd", u"SubD", [
        ("ToNURBS", "_ToNURBS"),
        ("Crease", "_Crease"),
        ("RemoveCrease", "_RemoveCrease"),
        ("InsertEdge", "_InsertEdge"),
    ]),
    ("common", u"\u0393\u03b5\u03bd\u03b9\u03ba\u03ac", [  # General
        ("Move", "_Move"),
        ("Copy", "_Copy"),
        ("Rotate", "_Rotate"),
        ("Scale", "_Scale"),
        ("Scale1D", "_Scale1D"),
        ("Scale2D", "_Scale2D"),
        ("Mirror", "_Mirror"),
        ("Array", "_Array"),
        ("ArrayPolar", "_ArrayPolar"),
        ("Orient", "_Orient"),
        ("Group", "_Group"),
        ("Hide", "_Hide"),
        ("Lock", "_Lock"),
        ("Delete", "_Delete"),
    ]),
]

# Write what the script is doing to the command line (for troubleshooting).
DEBUG = False

# ==========================================================================

STICKY_KEY = "SelectionMenu.state"
# Bump when the script changes, so running a new copy replaces an older one
# that is still active instead of just switching it off.
VERSION = 8


def _log(msg):
    # print() does not reach the command line once the script has finished,
    # so event handlers must write through RhinoApp. While the script itself
    # runs, print() also shows in the EditPythonScript output pane.
    text = "SelectionMenu: " + msg
    Rhino.RhinoApp.WriteLine(text)
    try:
        print(text)
    except Exception:
        pass


def _debug(msg):
    if DEBUG:
        _log(msg)


def _kind_of(obj):
    geo = obj.Geometry
    if isinstance(geo, Brep):
        return "surface" if geo.Faces.Count == 1 else "polysurface"
    if isinstance(geo, Extrusion):
        return "polysurface" if geo.CapCount > 0 else "surface"
    if isinstance(geo, Curve):
        return "curve"
    if isinstance(geo, Mesh):
        return "mesh"
    if SubD is not None and isinstance(geo, SubD):
        return "subd"
    return None


def _modifier_ok():
    if not REQUIRE_MODIFIER:
        return True
    flag = {
        "shift": forms.Keys.Shift,
        "ctrl": forms.Keys.Control,
        "alt": forms.Keys.Alt,
    }.get(REQUIRE_MODIFIER.lower())
    if flag is None:
        return True
    return forms.Keyboard.Modifiers.HasFlag(flag)


def _selection_allowed(st):
    # Outside of any command (plain click / window selection) -> allowed.
    # Inside a command only the selection commands (SelAll, ...) count.
    if not st["cmd_stack"]:
        return True
    name = st["cmd_stack"][-1] or ""
    return any(name.startswith(p) for p in ALLOWED_COMMAND_PREFIXES)


def _close_form(st):
    form = st["form"]
    st["form"] = None
    if form is not None:
        try:
            form.Close()
        except Exception:
            pass


def _clamp_to_screen(form):
    try:
        loc, size = form.Location, form.Size
        area = forms.Screen.FromPoint(drawing.PointF(loc.X, loc.Y)).WorkingArea
        x = max(int(area.Left), min(loc.X, int(area.Right) - size.Width))
        y = max(int(area.Top), min(loc.Y, int(area.Bottom) - size.Height))
        form.Location = drawing.Point(x, y)
    except Exception:
        pass


def _cell(control, scale_width=False):
    cell = forms.TableCell()
    cell.Control = control
    cell.ScaleWidth = scale_width
    return cell


def _single_cell_row(control):
    row = forms.TableRow()
    row.Cells.Add(_cell(control, True))
    return row


def _build_form(st, kinds, count):
    form = forms.Form()
    # "Options (n)"
    form.Title = u"\u0395\u03c0\u03b9\u03bb\u03bf\u03b3\u03ad\u03c2 ({0})".format(count)
    form.Resizable = False
    form.Minimizable = False
    form.Maximizable = False
    form.ShowInTaskbar = False
    form.Topmost = True
    form.Padding = drawing.Padding(6)

    def on_click(macro):
        def handler(sender, e):
            st["queued"] = macro
            _close_form(st)
        return handler

    # Only plain constructors + properties are used below: IronPython can
    # pick the wrong Eto overload (or fail) when passing None / params arrays.
    outer = forms.TableLayout()
    outer.Spacing = drawing.Size(4, 4)

    for kind, title, items in MENU:
        if kind != "common" and kind not in kinds:
            continue
        header = forms.Label()
        header.Text = title
        header.Font = drawing.Font(drawing.SystemFont.Bold)
        outer.Rows.Add(_single_cell_row(header))

        table = forms.TableLayout()
        table.Spacing = drawing.Size(3, 3)
        for start in range(0, len(items), COLUMNS):
            row = forms.TableRow()
            chunk = items[start:start + COLUMNS]
            for label, macro in chunk:
                btn = forms.Button()
                btn.Text = label
                btn.ToolTip = macro
                btn.Click += on_click(macro)
                row.Cells.Add(_cell(btn, True))
            for _ in range(COLUMNS - len(chunk)):
                row.Cells.Add(_cell(forms.Label(), True))
            table.Rows.Add(row)
        outer.Rows.Add(_single_cell_row(table))

    off = forms.LinkButton()
    # "Turn menu off"
    off.Text = u"\u0391\u03c0\u03b5\u03bd\u03b5\u03c1\u03b3\u03bf\u03c0\u03bf\u03af\u03b7\u03c3\u03b7 \u03bc\u03b5\u03bd\u03bf\u03cd"
    off.Click += lambda s, e: _disable(st)
    outer.Rows.Add(_single_cell_row(off))

    form.Content = outer

    def on_key(sender, e):
        if e.Key == forms.Keys.Escape:
            _close_form(st)
    form.KeyDown += on_key

    def on_closed(sender, e):
        if st["form"] is form:
            st["form"] = None
    form.Closed += on_closed

    return form


def _show_menu(st):
    _close_form(st)
    doc = Rhino.RhinoDoc.ActiveDoc
    if doc is None:
        _debug("no active document")
        return
    objs = list(doc.Objects.GetSelectedObjects(False, False))
    if not objs:
        _debug("nothing selected, menu closed")
        return
    kinds = set(_kind_of(o) for o in objs)
    _debug("building menu for {0} object(s): {1}".format(
        len(objs), ", ".join(sorted(k for k in kinds if k)) or "other"))

    form = _build_form(st, kinds, len(objs))
    try:
        form.Owner = Rhino.UI.RhinoEtoApp.MainWindow
    except Exception as ex:
        _debug("could not set owner window: {0}".format(ex))
    pos = forms.Mouse.Position
    form.Location = drawing.Point(int(pos.X) + 16, int(pos.Y) + 16)
    form.Show()
    _clamp_to_screen(form)
    st["form"] = form
    _debug("menu shown at {0},{1}".format(form.Location.X, form.Location.Y))
    try:
        # Give keyboard focus back to Rhino so typing commands still works.
        Rhino.RhinoApp.SetFocusToMainWindow()
    except Exception:
        pass


# ------------------------------ events ------------------------------------

def _make_handlers(st):
    def guard(fn):
        def wrapped(sender, e):
            try:
                fn(e)
            except Exception:
                import traceback
                _log("error:\n" + traceback.format_exc())
        return wrapped

    def on_select(e):
        allowed = _selection_allowed(st) and _modifier_ok()
        _debug("selection event (command: {0}) -> {1}".format(
            st["cmd_stack"][-1] if st["cmd_stack"] else "none",
            "menu" if allowed else "ignored"))
        if allowed:
            st["pending"] = True

    def on_deselect(e):
        # Refresh (or close) an open menu when the selection shrinks.
        if st["form"] is not None and _selection_allowed(st):
            st["pending"] = True

    def on_begin_command(e):
        name = e.CommandEnglishName or ""
        st["cmd_stack"].append(name)
        if not any(name.startswith(p) for p in ALLOWED_COMMAND_PREFIXES):
            _close_form(st)

    def on_end_command(e):
        if st["cmd_stack"]:
            st["cmd_stack"].pop()

    def on_idle(e):
        if Rhino.Commands.Command.InCommand():
            return
        # No command is running: drop anything left over from unmatched
        # Begin/EndCommand events so the menu can never get stuck.
        del st["cmd_stack"][:]
        macro = st["queued"]
        if macro:
            st["queued"] = None
            st["pending"] = False
            _debug("running " + macro)
            Rhino.RhinoApp.RunScript(macro, True)
            return
        if st["pending"]:
            st["pending"] = False
            _show_menu(st)

    return {
        "select": guard(on_select),
        "deselect": guard(on_deselect),
        "begin": guard(on_begin_command),
        "end": guard(on_end_command),
        "idle": guard(on_idle),
    }


def _enable():
    st = {"form": None, "pending": False, "queued": None, "cmd_stack": [],
          "version": VERSION}
    h = _make_handlers(st)
    st["handlers"] = h
    Rhino.RhinoDoc.SelectObjects += h["select"]
    Rhino.RhinoDoc.DeselectObjects += h["deselect"]
    Rhino.RhinoDoc.DeselectAllObjects += h["deselect"]
    Rhino.Commands.Command.BeginCommand += h["begin"]
    Rhino.Commands.Command.EndCommand += h["end"]
    Rhino.RhinoApp.Idle += h["idle"]
    sc.sticky[STICKY_KEY] = st


def _disable(st, quiet=False):
    h = st["handlers"]
    Rhino.RhinoDoc.SelectObjects -= h["select"]
    Rhino.RhinoDoc.DeselectObjects -= h["deselect"]
    Rhino.RhinoDoc.DeselectAllObjects -= h["deselect"]
    Rhino.Commands.Command.BeginCommand -= h["begin"]
    Rhino.Commands.Command.EndCommand -= h["end"]
    Rhino.RhinoApp.Idle -= h["idle"]
    _close_form(st)
    if sc.sticky.get(STICKY_KEY) is st:
        del sc.sticky[STICKY_KEY]
    if not quiet:
        _log("OFF")


def main():
    st = sc.sticky.get(STICKY_KEY)
    if st is not None and st.get("version") == VERSION:
        _disable(st)
        return
    if st is not None:
        _disable(st, quiet=True)
        _log("replaced an older running version")
    _enable()
    _log("ON (version {0}, debug {1}) - select objects to open the menu, "
         "run again to turn off".format(VERSION, "on" if DEBUG else "off"))


# Called unconditionally: RunPythonScript does not always run the file with
# __name__ == "__main__", which silently skipped main() before.
try:
    main()
except Exception:
    import traceback
    _log("error:\n" + traceback.format_exc())
    Rhino.UI.Dialogs.ShowMessage(traceback.format_exc(), "SelectionMenu error")
