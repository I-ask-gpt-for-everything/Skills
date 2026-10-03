# -*- coding: utf-8 -*-
"""
SelectionMenu.py  -  Rhino 7 (Windows / Mac), IronPython 2.7 + Eto

Ανοίγει ένα μικρό παράθυρο με εντολές (ExtrudeSrf, Scale2D, ...) δίπλα στον
κέρσορα κάθε φορά που επιλέγεις αντικείμενα. Οι επιλογές αλλάζουν ανάλογα με
τον τύπο της επιλογής (επιφάνεια, πολυεπιφάνεια, καμπύλη, mesh, SubD).

Η εντολή λειτουργεί ως διακόπτης: την τρέχεις μία φορά -> ON, ξανά -> OFF.

    _-RunPythonScript "C:\\RhinoScripts\\SelectionMenu.py"
"""
import Rhino
import scriptcontext as sc
import Eto.Forms as forms
import Eto.Drawing as drawing
from Rhino.Geometry import Brep, Extrusion, Curve, Mesh

try:
    from Rhino.Geometry import SubD
except ImportError:
    SubD = None


# =============================== ΡΥΘΜΙΣΕΙΣ ===============================

# Πόσα κουμπιά ανά γραμμή.
COLUMNS = 3

# Αν θες το παράθυρο να βγαίνει ΜΟΝΟ όταν κρατάς πατημένο ένα πλήκτρο
# την ώρα της επιλογής: None (πάντα), "shift", "ctrl" ή "alt".
REQUIRE_MODIFIER = None

# Εντολές επιλογής (SelAll, SelCrv, SelLast, Invert, ...) που επιτρέπεται
# να ανοίξουν το μενού. Όλες οι άλλες εντολές το αγνοούν, ώστε να μη
# βγαίνει το παράθυρο ενώ επιλέγεις αντικείμενα μέσα σε μια εντολή.
ALLOWED_COMMAND_PREFIXES = ("Sel", "Invert")

# Το μενού. Κάθε ενότητα: (τύπος, τίτλος, [(κείμενο κουμπιού, macro), ...])
# Τύποι: "surface", "polysurface", "curve", "mesh", "subd", "common".
# Η ενότητα "common" εμφανίζεται πάντα. Το macro είναι ό,τι θα έγραφες στη
# γραμμή εντολών (με "_" μπροστά ώστε να δουλεύει σε κάθε γλώσσα του Rhino).
MENU = [
    ("surface", u"Επιφάνεια", [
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
    ("polysurface", u"Πολυεπιφάνεια / Στερεό", [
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
    ("curve", u"Καμπύλη", [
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
    ("common", u"Γενικά", [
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

# ==========================================================================

STICKY_KEY = "SelectionMenu.state"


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


def _build_form(st, kinds, count):
    form = forms.Form()
    form.Title = u"Επιλογές ({0})".format(count)
    form.Resizable = False
    form.Minimizable = False
    form.Maximizable = False
    form.ShowInTaskbar = False
    form.Padding = drawing.Padding(6)

    def on_click(macro):
        def handler(sender, e):
            st["queued"] = macro
            _close_form(st)
        return handler

    layout = forms.DynamicLayout()
    layout.Spacing = drawing.Size(4, 4)

    for kind, title, items in MENU:
        if kind != "common" and kind not in kinds:
            continue
        header = forms.Label()
        header.Text = title
        header.Font = drawing.SystemFonts.Bold()
        layout.AddRow(header)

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
                row.Cells.Add(forms.TableCell(btn, True))
            for _ in range(COLUMNS - len(chunk)):
                row.Cells.Add(forms.TableCell(None, True))
            table.Rows.Add(row)
        layout.AddRow(table)

    off = forms.LinkButton()
    off.Text = u"Απενεργοποίηση μενού"
    off.Click += lambda s, e: _disable(st)
    layout.AddRow(off)

    form.Content = layout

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
        return
    objs = list(doc.Objects.GetSelectedObjects(False, False))
    if not objs:
        return
    kinds = set(_kind_of(o) for o in objs)

    form = _build_form(st, kinds, len(objs))
    form.Owner = Rhino.UI.RhinoEtoApp.MainWindow
    try:
        # Keep keyboard focus in Rhino so typing commands still works.
        form.ShowActivated = False
    except Exception:
        pass
    pos = forms.Mouse.Position
    form.Location = drawing.Point(int(pos.X) + 16, int(pos.Y) + 16)
    form.Show()
    _clamp_to_screen(form)
    st["form"] = form


# ------------------------------ events ------------------------------------

def _make_handlers(st):
    def guard(fn):
        def wrapped(sender, e):
            try:
                fn(e)
            except Exception as ex:
                print("SelectionMenu error: {0}".format(ex))
        return wrapped

    def on_select(e):
        if _selection_allowed(st) and _modifier_ok():
            st["pending"] = True

    def on_deselect(e):
        # Refresh (or close) an open menu when the selection shrinks.
        if st["form"] is not None and _selection_allowed(st):
            st["pending"] = True

    def on_begin_command(e):
        name = e.CommandEnglishName
        st["cmd_stack"].append(name)
        if not any(name.startswith(p) for p in ALLOWED_COMMAND_PREFIXES):
            _close_form(st)

    def on_end_command(e):
        if st["cmd_stack"]:
            st["cmd_stack"].pop()

    def on_idle(e):
        if st["cmd_stack"] or Rhino.Commands.Command.InCommand():
            return
        macro = st["queued"]
        if macro:
            st["queued"] = None
            st["pending"] = False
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
    st = {"form": None, "pending": False, "queued": None, "cmd_stack": []}
    h = _make_handlers(st)
    st["handlers"] = h
    Rhino.RhinoDoc.SelectObjects += h["select"]
    Rhino.RhinoDoc.DeselectObjects += h["deselect"]
    Rhino.RhinoDoc.DeselectAllObjects += h["deselect"]
    Rhino.Commands.Command.BeginCommand += h["begin"]
    Rhino.Commands.Command.EndCommand += h["end"]
    Rhino.RhinoApp.Idle += h["idle"]
    sc.sticky[STICKY_KEY] = st


def _disable(st):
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
    print("SelectionMenu: OFF")


def main():
    st = sc.sticky.get(STICKY_KEY)
    if st is not None:
        _disable(st)
    else:
        _enable()
        print("SelectionMenu: ON - select objects to open the menu "
              "(run again to turn off)")


if __name__ == "__main__":
    main()
